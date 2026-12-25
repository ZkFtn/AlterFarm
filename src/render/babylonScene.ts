import { contacts } from './contact';
import { destination } from './destination';
import { layoutMode, type LayoutStatus } from './layoutMode';
import type { Paint } from '../world/placement';
import { FarmKit } from './kit';

import { herd } from './herd';
import { openPlan } from './plan';
import { atDoor } from '../world/placement';
import { Field } from './field';
import type { GameState } from '../core';
import { stops, type Stop } from '../systems/farm';
import { Atelier } from './atelier';
import { createSeededRng } from '../core';
import { farmer } from './farmer';

import {
  ArcRotateCamera,
  Color3,
  Color4,
  DirectionalLight,
  Engine,
  HemisphericLight,
  Scene,
  StandardMaterial,
  SceneInstrumentation,
  ShadowGenerator,
  Vector3,
} from '@babylonjs/core';
import type { GraphicsProfileId, RealityId } from '../core/types';
import type { RealityRegistry } from '../systems/realityRegistry';
import { AssetManager } from './assetManager';
import { collectEngineInfo, type EngineInfoSnapshot } from './engineInfo';
import {
  FrameTimeWindow,
  getGraphicsProfile,
  type RenderMetricsSnapshot,
} from './optimization';
import { RealityRenderer } from './realityRenderer';

export interface SceneCallbacks {
  onMetricsUpdate?: (metrics: RenderMetricsSnapshot) => void;
  onEngineReady?: (info: EngineInfoSnapshot) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

const DEFAULT_CAMERA_ALPHA = -Math.PI * 0.385;
const DEFAULT_CAMERA_BETA = Math.PI * 0.312;
const DEFAULT_CAMERA_RADIUS = 25;

export class AlterfarmVerificationScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly registry: RealityRegistry;
  private readonly engine: Engine;
  private readonly scene: Scene;
  private readonly camera: ArcRotateCamera;
  private readonly keyLight: DirectionalLight;
  private readonly hemiLight: HemisphericLight;
  private readonly rimLight: DirectionalLight;
  private readonly shadowGenerator: ShadowGenerator;
  private readonly instrumentation: SceneInstrumentation;
  private readonly frameWindow = new FrameTimeWindow(120);
  private readonly callbacks: SceneCallbacks;

  public readonly assetManager: AssetManager;
  public readonly realityRenderer: RealityRenderer;

  private profileId: GraphicsProfileId = 'medium';
  private reducedMotion = false;
  private lastMetricsEmitTime = 0;
  private resizeObserver: ResizeObserver | null = null;
  private contextLostHandler: (e: Event) => void;
  private contextRestoredHandler: () => void;
  private disposed = false;
  public yard?: GameState;
  public onPlot?: () => void;
  private navigation: ReturnType<typeof destination>;

  constructor(
    canvas: HTMLCanvasElement,
    registry: RealityRegistry,
    state: GameState,
    callbacks: SceneCallbacks = {},
  ) {
    this.canvas = canvas;
    this.registry = registry;
    this.callbacks = callbacks;

    this.engine = new Engine(canvas, state.settings.graphicsProfile !== 'low', {
      preserveDrawingBuffer: false,
      stencil: true,
      adaptToDeviceRatio: true,
    });
    this.engine.enableOfflineSupport = false;

    this.scene = new Scene(this.engine);
    this.scene.fogMode = Scene.FOGMODE_EXP2;

    // Bounded elevated third-person / diorama camera (Section 06)
    this.camera = new ArcRotateCamera(
      'mainCamera',
      DEFAULT_CAMERA_ALPHA,
      DEFAULT_CAMERA_BETA,
      DEFAULT_CAMERA_RADIUS,
      new Vector3(0, 1.2, 0),
      this.scene,
    );
    this.camera.attachControl(canvas, true);
    this.camera.lowerRadiusLimit = 8;
    this.camera.upperRadiusLimit = 42;
    this.camera.lowerBetaLimit = 0.35;
    this.camera.upperBetaLimit = Math.PI * 0.4;
    this.camera.inputs.removeByType('ArcRotateCameraKeyboardMoveInput');
    this.camera.wheelDeltaPercentage = 0.075;
    this.camera.minZ = 0.2;

    this.camera.panningSensibility = 0;

    // Cozy 3-point lighting setup
    this.hemiLight = new HemisphericLight(
      'light.hemi',
      new Vector3(0, 1, 0),
      this.scene,
    );
    this.keyLight = new DirectionalLight(
      'light.key',
      new Vector3(-0.95, -1.0, 0.24),
      this.scene,
    );
    this.keyLight.position = new Vector3(32, 34, -8);
    this.rimLight = new DirectionalLight(
      'light.rim',
      new Vector3(0.65, -0.45, 0.7),
      this.scene,
    );

    this.shadowGenerator = new ShadowGenerator(1024, this.keyLight);
    this.keyLight.orthoLeft = -28;
    this.keyLight.orthoRight = 28;
    this.keyLight.orthoBottom = -28;
    this.keyLight.orthoTop = 28;
    this.keyLight.autoUpdateExtends = false;
    this.shadowGenerator.usePercentageCloserFiltering = true;
    this.shadowGenerator.bias = 0.0006;
    this.shadowGenerator.normalBias = 0.035;
    this.shadowGenerator.setDarkness(0.16);
    this.keyLight.shadowMinZ = 1;
    this.keyLight.shadowMaxZ = 95;
    this.shadowGenerator.filteringQuality = ShadowGenerator.QUALITY_LOW;

    this.instrumentation = new SceneInstrumentation(this.scene);
    this.instrumentation.captureFrameTime = true;

    this.assetManager = new AssetManager(this.scene);
    this.realityRenderer = new RealityRenderer(
      this.scene,
      this.registry,
      this.shadowGenerator,
    );

    this.applyAtmosphere('normal');
    this.applyGraphicsProfile('medium');

    // WebGL context safety handlers
    this.contextLostHandler = (event: Event) => {
      event.preventDefault();
      this.callbacks.onContextLost?.();
    };
    this.contextRestoredHandler = () => {
      this.callbacks.onContextRestored?.();
    };
    canvas.addEventListener('webglcontextlost', this.contextLostHandler);
    canvas.addEventListener(
      'webglcontextrestored',
      this.contextRestoredHandler,
    );

    // ResizeObserver for crisp full-viewport canvas
    this.resizeObserver = new ResizeObserver(() => {
      if (!this.disposed) {
        this.engine.resize();
      }
    });
    this.resizeObserver.observe(canvas);

    this.callbacks.onEngineReady?.(collectEngineInfo(this.engine));

    const player = state.player.position;
    const kit = new FarmKit(
      this.scene,
      this.assetManager,
      this.shadowGenerator,
    );
    void kit.load(this.realityRenderer).catch((e) => {
      if (!this.disposed) console.warn('Kit indisponible', e);
    });
    const shade = contacts(this.scene);
    const field = new Field(this.scene, kit);
    const animals = herd(this.scene, this.shadowGenerator, this.assetManager);
    this.navigation = destination(
      this.scene,
      this.camera,
      canvas,
      state,
      () => !!(this.inMenu || this.plan || this.layout || state.clock.paused),
      () => this.onPlot?.(),
    );
    const animate = farmer(
      this.scene,
      this.shadowGenerator,
      state,
      this.navigation.advance,
    );
    const swarm = new Atelier();
    const rng = createSeededRng(107);
    for (let i = 0; i < 160; i++) {
      swarm.gem(
        '#fff392',
        rng.range(-21, 17),
        rng.range(0.45, 5),
        rng.range(-9, 18),
        0.09,
        0.14,
        0.09,
      );
    }
    const lights = swarm.bake(this.scene, 'fireflies');
    const glow = new StandardMaterial('firefly', this.scene);
    glow.disableLighting = true;
    glow.emissiveColor = new Color3(1, 1, 0.64);
    lights.material = glow;
    let time = 0;
    this.engine.runRenderLoop(() => {
      if (this.disposed) return;
      const dtSec = Math.min(0.1, this.engine.getDeltaTime() / 1000);
      this.frameWindow.push(this.engine.getDeltaTime());

      lights.setEnabled(this.profileId !== 'low' && !this.reducedMotion);
      time += dtSec;
      lights.position.set(
        Math.sin(time * 0.59),
        Math.sin(time) * 0.32,
        Math.cos(time * 0.7),
      );
      animate(
        state.clock.paused || this.inMenu ? 0 : dtSec,
        this.camera.alpha,
        this.reducedMotion,
      );
      animals(
        this.yard ?? state,
        time,
        state.clock.paused || this.reducedMotion,
      );
      shade(this.yard ?? state);
      kit.sync((this.yard ?? state).fixtures);
      field.sync(state);
      if (!this.plan && !this.layout)
        this.camera.target.set(
          player.x - 3 * Math.cos(this.camera.alpha),
          this.viewHeight,
          player.z - 3 * Math.sin(this.camera.alpha),
        );
      this.scene.render();

      const now = performance.now();
      if (now - this.lastMetricsEmitTime >= 350) {
        this.lastMetricsEmitTime = now;
        this.emitMetrics();
      }
    });
  }

  private emitMetrics(): void {
    const profile = getGraphicsProfile(this.profileId);
    const drawCalls = this.instrumentation.drawCallsCounter.current;
    const activeMeshes = this.scene.getActiveMeshes().length;
    const activeIndices = this.scene.getActiveIndices();
    const activeTriangles = Math.round(activeIndices / 3);
    const totalVertices = this.scene.getTotalVertices();
    const avgMs = this.frameWindow.getAverage();
    const fps = avgMs > 0 ? Math.min(240, Math.round(1000 / avgMs)) : 0;

    const perfMemory = (
      performance as unknown as { memory?: { usedJSHeapSize: number } }
    ).memory;
    const estimatedJsHeapMb = perfMemory
      ? Number((perfMemory.usedJSHeapSize / (1024 * 1024)).toFixed(1))
      : null;

    this.callbacks.onMetricsUpdate?.({
      fps,
      frameTimeMs: Number(avgMs.toFixed(1)),
      frameTimeP50Ms: Number(this.frameWindow.getPercentile(50).toFixed(1)),
      frameTimeP95Ms: Number(this.frameWindow.getPercentile(95).toFixed(1)),
      drawCalls,
      activeTriangles,
      activeMeshes,
      totalVertices,
      estimatedJsHeapMb,
      profile: this.profileId,
      withinDrawCallBudget: drawCalls <= profile.maxDrawCalls,
      withinTriangleBudget: activeTriangles <= profile.maxVisibleTriangles,
    });
  }

  public applyAtmosphere(realityId: RealityId): void {
    const def = this.registry.get(realityId);
    const skyColor = Color3.FromHexString(def.palette.skyHorizon);
    const fogColor = Color3.FromHexString(def.palette.fog);

    this.scene.clearColor = new Color4(skyColor.r, skyColor.g, skyColor.b, 1);
    this.scene.fogColor = fogColor;
    this.scene.fogDensity = def.lighting.fogDensity * 1.75;

    this.hemiLight.diffuse = Color3.FromHexString(def.lighting.hemiSkyColor);
    this.hemiLight.groundColor = Color3.FromHexString(
      def.lighting.hemiGroundColor,
    );
    this.hemiLight.intensity = def.lighting.hemiIntensity;

    this.keyLight.diffuse = Color3.FromHexString(def.lighting.keyColor);
    this.keyLight.intensity = def.lighting.keyIntensity * 0.78;

    this.rimLight.diffuse = Color3.FromHexString(def.lighting.rimColor);
    this.rimLight.intensity = def.lighting.rimIntensity;

    this.scene.imageProcessingConfiguration.contrast = def.postFx.contrast;
    this.scene.imageProcessingConfiguration.exposure = def.postFx.exposure;
  }

  public setReality(realityId: RealityId): void {
    this.applyAtmosphere(realityId);
    this.realityRenderer.applyReality(realityId);
  }

  public applyGraphicsProfile(profileId: GraphicsProfileId): void {
    this.profileId = profileId;
    const cfg = getGraphicsProfile(profileId);
    this.engine.setHardwareScalingLevel(cfg.hardwareScalingLevel);
    this.keyLight.shadowEnabled = cfg.shadowsEnabled;
    this.scene.shadowsEnabled = cfg.shadowsEnabled;
    this.shadowGenerator.getShadowMap()!.refreshRate = cfg.shadowsEnabled
      ? 1
      : 0;
    this.scene.imageProcessingConfiguration.isEnabled = cfg.postFxEnabled;
    this.frameWindow.clear();
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  layout?: ReturnType<typeof layoutMode>;
  startLayout(
    state: GameState,
    colors: Paint,
    report: (s: LayoutStatus) => void,
  ) {
    this.layout = layoutMode(
      this.scene,
      this.camera,
      this.canvas,
      state,
      (s) => {
        this.yard = s;
        this.realityRenderer.arrange(s.buildings, colors);
      },
      report,
    );
  }
  stopLayout() {
    this.layout?.close();
    this.layout = undefined;
    this.yard = undefined;
  }
  public plan?: ReturnType<typeof openPlan>;
  startPlan(choose: Parameters<typeof openPlan>[4]) {
    this.plan = openPlan(
      this.scene,
      this.camera,
      this.canvas,
      this.realityRenderer,
      choose,
    );
  }
  stopPlan() {
    this.plan?.close();
    this.plan = undefined;
  }
  private viewHeight = 1.85;
  public inMenu = false;
  public setBrush(active: boolean, seed: import('../core').CropId) {
    this.navigation.setBrush(active, seed);
    if (active) this.camera.radius = Math.max(19, this.camera.radius);
  }

  public visit(stop: Stop | 'pasture', state: GameState) {
    this.navigation.cancel();
    if (stop === 'pasture') {
      this.resetCamera();
      Object.assign(state.player.position, { x: 8, z: -7.8 });
      this.camera.alpha = Math.PI * 0.91;
      this.camera.radius = 19;
      this.camera.beta = 0.76;
      this.viewHeight = 1.55;
      return;
    }
    const { x, z } = stop === 'field' ? stops.field : atDoor(state, stop);
    Object.assign(state.player.position, { x, z });
    this.resetCamera();
    this.camera.alpha =
      stop === 'market'
        ? Math.PI * 0.62
        : stop === 'barn'
          ? -Math.PI * 0.61
          : Math.PI * 0.56;
    this.viewHeight = stop === 'field' ? 0.52 : stop === 'market' ? 1.25 : 2.1;
    if (stop !== 'field')
      this.camera.alpha -=
        (state.buildings.find((b) => b.logicalId === 'building.' + stop)!.turn *
          Math.PI) /
        2;
    this.camera.beta = stop === 'field' ? 0.69 : 1.17;
    this.camera.radius = stop === 'market' ? 14 : stop === 'barn' ? 21 : 13;
    this.camera.inertialAlphaOffset =
      this.camera.inertialBetaOffset =
      this.camera.inertialRadiusOffset =
        0;
  }

  public resetCamera(): void {
    this.viewHeight = 1.85;
    this.camera.alpha = DEFAULT_CAMERA_ALPHA;
    this.camera.beta = DEFAULT_CAMERA_BETA;
    this.camera.radius = DEFAULT_CAMERA_RADIUS;
    this.camera.target = new Vector3(0, 1.2, 0);
  }

  public getEngineInfo(): EngineInfoSnapshot {
    return collectEngineInfo(this.engine);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.stopLayout();
    this.stopPlan();
    this.disposed = true;
    this.resizeObserver?.disconnect();
    this.canvas.removeEventListener(
      'webglcontextlost',
      this.contextLostHandler,
    );
    this.canvas.removeEventListener(
      'webglcontextrestored',
      this.contextRestoredHandler,
    );
    this.instrumentation.dispose();
    this.realityRenderer.dispose();
    this.assetManager.disposeAll();
    this.scene.dispose();
    this.engine.dispose();
  }
}
