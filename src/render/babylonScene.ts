import {
  ArcRotateCamera,
  Color3,
  Color4,
  DirectionalLight,
  Engine,
  HemisphericLight,
  Scene,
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

const DEFAULT_CAMERA_ALPHA = -Math.PI * 0.62;
const DEFAULT_CAMERA_BETA = Math.PI * 0.31;
const DEFAULT_CAMERA_RADIUS = 44;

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

  constructor(
    canvas: HTMLCanvasElement,
    registry: RealityRegistry,
    callbacks: SceneCallbacks = {},
  ) {
    this.canvas = canvas;
    this.registry = registry;
    this.callbacks = callbacks;

    this.engine = new Engine(canvas, true, {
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
    this.camera.lowerRadiusLimit = 14;
    this.camera.upperRadiusLimit = 72;
    this.camera.lowerBetaLimit = 0.35;
    this.camera.upperBetaLimit = Math.PI * 0.46;
    this.camera.wheelPrecision = 18;
    this.camera.panningSensibility = 0;

    // Cozy 3-point lighting setup
    this.hemiLight = new HemisphericLight('light.hemi', new Vector3(0, 1, 0), this.scene);
    this.keyLight = new DirectionalLight('light.key', new Vector3(-0.6, -1.0, -0.55), this.scene);
    this.keyLight.position = new Vector3(24, 34, 22);
    this.rimLight = new DirectionalLight('light.rim', new Vector3(0.65, -0.45, 0.7), this.scene);

    this.shadowGenerator = new ShadowGenerator(1024, this.keyLight);
    this.shadowGenerator.useBlurExponentialShadowMap = true;
    this.shadowGenerator.blurKernel = 12;

    this.instrumentation = new SceneInstrumentation(this.scene);
    this.instrumentation.captureFrameTime = true;

    this.assetManager = new AssetManager(this.scene);
    this.realityRenderer = new RealityRenderer(this.scene, this.registry, this.shadowGenerator);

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
    canvas.addEventListener('webglcontextrestored', this.contextRestoredHandler);

    // ResizeObserver for crisp full-viewport canvas
    this.resizeObserver = new ResizeObserver(() => {
      if (!this.disposed) {
        this.engine.resize();
      }
    });
    this.resizeObserver.observe(canvas);

    this.callbacks.onEngineReady?.(collectEngineInfo(this.engine));

    this.engine.runRenderLoop(() => {
      if (this.disposed) return;
      const dtSec = Math.min(0.1, this.engine.getDeltaTime() / 1000);
      this.frameWindow.push(this.engine.getDeltaTime());
      this.realityRenderer.updateAnimations(dtSec, this.reducedMotion);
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

    const perfMemory = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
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
    this.scene.fogDensity = def.lighting.fogDensity;

    this.hemiLight.diffuse = Color3.FromHexString(def.lighting.hemiSkyColor);
    this.hemiLight.groundColor = Color3.FromHexString(def.lighting.hemiGroundColor);
    this.hemiLight.intensity = def.lighting.hemiIntensity;

    this.keyLight.diffuse = Color3.FromHexString(def.lighting.keyColor);
    this.keyLight.intensity = def.lighting.keyIntensity;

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
    this.shadowGenerator.getShadowMap()!.refreshRate = cfg.shadowsEnabled ? 1 : 0;
    this.scene.imageProcessingConfiguration.isEnabled = cfg.postFxEnabled;
    this.frameWindow.clear();
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  public resetCamera(): void {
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
    this.disposed = true;
    this.resizeObserver?.disconnect();
    this.canvas.removeEventListener('webglcontextlost', this.contextLostHandler);
    this.canvas.removeEventListener('webglcontextrestored', this.contextRestoredHandler);
    this.instrumentation.dispose();
    this.realityRenderer.dispose();
    this.assetManager.disposeAll();
    this.scene.dispose();
    this.engine.dispose();
  }
}
