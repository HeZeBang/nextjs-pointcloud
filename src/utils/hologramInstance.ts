import * as THREE from 'three';
import {
  GeometrySet,
  HologramInstance,
  HologramUniforms,
} from '@/types/hologram';
import {
  cloudVertexShader,
  cloudFragmentShader,
  beamVertexShader,
  beamFragmentShader,
  volumeVertexShader,
  volumeFragmentShader,
} from '@/shaders';

/**
 * Creates a hologram instance with all necessary meshes and materials
 */
export function createHologramInstance(geometrySet: GeometrySet): HologramInstance {
  const uniforms: HologramUniforms = {
    uTime: { value: 0 },
    uScanY: { value: -20 },
    uFillY: { value: -20 },
    uState: { value: 0 },
    uBaseColor: { value: new THREE.Color(0x0088ff) },
    uOpacity: { value: 0.65 },
  };

  const matOptions = {
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  };

  // Cloud material
  const cloudMat = new THREE.ShaderMaterial({
    ...matOptions,
    vertexShader: cloudVertexShader,
    fragmentShader: cloudFragmentShader,
  });

  // Beam material
  const beamMat = new THREE.ShaderMaterial({
    ...matOptions,
    vertexShader: beamVertexShader,
    fragmentShader: beamFragmentShader,
  });

  // Volume material
  const volumeMat = new THREE.ShaderMaterial({
    ...matOptions,
    vertexShader: volumeVertexShader,
    fragmentShader: volumeFragmentShader,
  });

  // Create meshes
  const cloud = new THREE.Points(geometrySet.cloudGeo, cloudMat);
  const beams = new THREE.LineSegments(geometrySet.beamGeo, beamMat);
  const volume = new THREE.Points(geometrySet.volumeGeo, volumeMat);

  // Create group
  const group = new THREE.Group();
  group.add(volume);
  group.add(cloud);
  group.add(beams);

  return {
    group,
    uniforms,
    cloud,
    beams,
    volume,
    currentBounds: geometrySet.bounds,
    updateGeometry(set: GeometrySet) {
      this.cloud.geometry = set.cloudGeo;
      this.beams.geometry = set.beamGeo;
      this.volume.geometry = set.volumeGeo;
      this.uniforms.uBaseColor.value = set.meshColor;
      this.currentBounds = set.bounds;
    },
  };
}
