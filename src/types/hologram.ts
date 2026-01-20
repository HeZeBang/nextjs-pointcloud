import * as THREE from 'three';

// Animation states
export type AnimationState = 'IDLE' | 'SWITCHING' | 'FILLING';

// UI status types
export type UIStatus = 'SWITCHING' | 'RECONSTRUCTING' | 'SOLIDIFYING' | 'STABLE';

// Hologram state enum for shaders
export enum HologramState {
  Idle = 0,
  Exit = 1,
  Enter = 2,
  Filling = 3,
}

// Bounds interface
export interface Bounds {
  minY: number;
  maxY: number;
}

// Geometry set interface
export interface GeometrySet {
  cloudGeo: THREE.BufferGeometry;
  beamGeo: THREE.BufferGeometry;
  volumeGeo: THREE.BufferGeometry;
  meshColor: THREE.Color;
  bounds: Bounds;
}

// Shader uniforms interface
export interface HologramUniforms {
  [uniform: string]: THREE.IUniform<any>;
  uTime: THREE.IUniform<number>;
  uScanY: THREE.IUniform<number>;
  uFillY: THREE.IUniform<number>;
  uState: THREE.IUniform<number>;
  uBaseColor: THREE.IUniform<THREE.Color>;
  uOpacity: THREE.IUniform<number>;
}

// Hologram instance interface
export interface HologramInstance {
  group: THREE.Group;
  uniforms: HologramUniforms;
  cloud: THREE.Points;
  beams: THREE.LineSegments;
  volume: THREE.Points;
  currentBounds: Bounds;
  updateGeometry: (set: GeometrySet) => void;
}

// Animation config
export interface AnimationConfig {
  baseSpeed: number;
  maxSpeed: number;
  durationExit: number;
  durationEnter: number;
  durationFill: number;
  overlapTriggerRatio: number;
}

export const DEFAULT_ANIMATION_CONFIG: AnimationConfig = {
  baseSpeed: 0.01,
  maxSpeed: 0.15,
  durationExit: 1.8,
  durationEnter: 1.0,
  durationFill: 1.0,
  overlapTriggerRatio: 0.4,
};
