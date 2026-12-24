import { Engine } from '@babylonjs/core';

export interface EngineInfoSnapshot {
  babylonVersion: string;
  engineType: string;
  webGLVersion: string;
  gpuRenderer: string;
  hardwareScalingLevel: number;
  canvasWidth: number;
  canvasHeight: number;
}

export function collectEngineInfo(engine: Engine): EngineInfoSnapshot {
  const gl = (engine as unknown as { _gl?: WebGLRenderingContext | WebGL2RenderingContext })._gl;
  let gpuRenderer = 'WebGL';
  if (gl) {
    try {
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      if (debugInfo) {
        const unmasked = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
        if (typeof unmasked === 'string' && unmasked.trim().length > 0) {
          gpuRenderer = unmasked;
        }
      }
    } catch {
      // Extension blocked by browser privacy policy — keep safe label.
    }
  }

  return {
    babylonVersion: Engine.Version,
    engineType: engine.description || 'WebGL',
    webGLVersion: engine.webGLVersion ? `WebGL ${engine.webGLVersion}` : 'WebGL',
    gpuRenderer,
    hardwareScalingLevel: engine.getHardwareScalingLevel(),
    canvasWidth: engine.getRenderWidth(),
    canvasHeight: engine.getRenderHeight(),
  };
}
