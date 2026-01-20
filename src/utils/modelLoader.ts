import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { GeometrySet, Bounds } from '@/types/hologram';

/**
 * Generates particle configurations from a Mesh
 */
function generateParticlesFromMesh(mesh: THREE.Mesh, color: THREE.Color | number, filled: boolean = false): GeometrySet {
  const surfacePositions: number[] = [];
  const surfaceColors: number[] = [];
  const surfaceSizes: number[] = [];
  const volumePositions: number[] = [];
  const volumeSizes: number[] = [];
  const colorObj = new THREE.Color(color);

  // 1. Compute Bounds
  if (!mesh.geometry.boundingBox) {
    mesh.geometry.computeBoundingBox();
  }
  const box = mesh.geometry.boundingBox!;
  const bounds: Bounds = { minY: box.min.z, maxY: box.max.z };

  // 2. Surface Sampling
  const sampler = new MeshSurfaceSampler(mesh)
    .setWeightAttribute(null) // Uniform sampling
    .build();

  const tempPos = new THREE.Vector3();
  const tempNormal = new THREE.Vector3();

  if (filled) {
    const totalCount = 10000;
    
    for (let i = 0; i < totalCount; i++) {
        sampler.sample(tempPos, tempNormal);
        
        // Update bounds
        if (tempPos.z < bounds.minY) bounds.minY = tempPos.z;
        if (tempPos.z > bounds.maxY) bounds.maxY = tempPos.z;

        if (i % 2 !== 0) {
            // Odd -> Surface
            surfacePositions.push(tempPos.x, tempPos.y, tempPos.z);
            
            const t = (tempPos.z - bounds.minY) / (bounds.maxY - bounds.minY || 1);
            const c = colorObj.clone();
            c.offsetHSL(0, 0, t * 0.2 - 0.1);
            surfaceColors.push(c.r, c.g, c.b);
            surfaceSizes.push(0.44);
        } else {
             // Even -> Volume (Pseudo fill)
             volumePositions.push(tempPos.x, tempPos.y, tempPos.z);
             volumeSizes.push(0.44);
        }
    }
  } else {
    const surfaceCount = 10000;
  
    for (let i = 0; i < surfaceCount; i++) {
      sampler.sample(tempPos, tempNormal);
  
      // Update bounds
      if (tempPos.z < bounds.minY) bounds.minY = tempPos.z;
      if (tempPos.z > bounds.maxY) bounds.maxY = tempPos.z;
  
      surfacePositions.push(tempPos.x, tempPos.y, tempPos.z);
  
      // Color generation based on height
      const t = (tempPos.z - bounds.minY) / (bounds.maxY - bounds.minY || 1);
      const c = colorObj.clone();
      c.offsetHSL(0, 0, t * 0.2 - 0.1);
      surfaceColors.push(c.r, c.g, c.b);
  
      surfaceSizes.push(0.44);
    }
  
    // 3. Volume Sampling (simulated via normal inset)
    const volumeCount = 25000;
    const sizeZ = bounds.maxY - bounds.minY;
    const thickness = sizeZ * 0.2;
  
    for (let i = 0; i < volumeCount; i++) {
      sampler.sample(tempPos, tempNormal);
  
      // Move inwards
      const inset = Math.random() * thickness;
      tempPos.addScaledVector(tempNormal, -inset);
  
      volumePositions.push(tempPos.x, tempPos.y, tempPos.z);
      volumeSizes.push(0.44);
    }
  }

  // 4. Beams Sampling
  const beamGeo = new THREE.BufferGeometry();
  const beamPosArr: number[] = [];
  const isSourceArr: number[] = [];
  const beamCount = 3000;
  const currentSurfaceCount = surfacePositions.length / 3;

  for (let i = 0; i < beamCount; i++) {
    if (currentSurfaceCount === 0) break;
    const idx = Math.floor(Math.random() * currentSurfaceCount);
    const x = surfacePositions[idx * 3];
    const y = surfacePositions[idx * 3 + 1];
    const z = surfacePositions[idx * 3 + 2];

    beamPosArr.push(x, y, z);
    isSourceArr.push(0.0);
    beamPosArr.push(x, y, z);
    isSourceArr.push(1.0);
  }

  // Build Geometries
  const cloudGeo = new THREE.BufferGeometry();
  cloudGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(surfacePositions, 3)
  );
  cloudGeo.setAttribute(
    'customColor',
    new THREE.Float32BufferAttribute(surfaceColors, 3)
  );
  cloudGeo.setAttribute(
    'size',
    new THREE.Float32BufferAttribute(surfaceSizes, 1)
  );

  const volumeGeo = new THREE.BufferGeometry();
  volumeGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(volumePositions, 3)
  );
  volumeGeo.setAttribute(
    'size',
    new THREE.Float32BufferAttribute(volumeSizes, 1)
  );

  beamGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(beamPosArr, 3)
  );
  beamGeo.setAttribute(
    'isSource',
    new THREE.Float32BufferAttribute(isSourceArr, 1)
  );

  return { cloudGeo, beamGeo, volumeGeo, meshColor: colorObj, bounds };
}

/**
 * Loads a GLB model and converts it to point cloud geometry
 */
export function loadModelAsGeometry(
  url: string,
  colorHex: number | THREE.Color,
  filled: boolean = false
): Promise<GeometrySet> {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    
    loader.load(
      url,
      (gltf) => {
        const model = gltf.scene;

        // Traverse to find a suitable mesh
        let targetMesh: THREE.Mesh | null = null;
        let maxVolume = 0;

        model.traverse((child) => {
            if (child instanceof THREE.Mesh) {
                // Heuristic: pick the largest mesh by bounding box volume? or just the first one?
                // Let's pick the first one with decent number of vertices
               if(!targetMesh) targetMesh = child;
            }
        });

        if (!targetMesh) {
          reject(new Error('No mesh found in GLB'));
          return;
        }

        // Apply world transforms to geometry if needed, or clone geometry
        const mesh = targetMesh as THREE.Mesh;
        
        // Ensure geometry data is available
        if(!mesh.geometry.attributes.position) {
             reject(new Error('Mesh has no position attribute'));
             return;
        }

        try {
            // We usually need to clean up rotation/scale if the model is raw
            // But let's assume raw sampling is okay or apply some scale.
            // Fitting to a specific size (e.g. 20 units) helps consistency.
            
            mesh.geometry.computeBoundingBox();
            const box = mesh.geometry.boundingBox!;
            const size = new THREE.Vector3();
            box.getSize(size);
            const maxDim = Math.max(size.x, size.y, size.z);
            
            // Normalize scale to around 20-30 units
            const targetSize = 20;
            const scaleFactor = targetSize / maxDim;
            mesh.geometry.scale(scaleFactor, scaleFactor, scaleFactor);
            
            // Center it?
            mesh.geometry.center();
            
            // Rotate? Many models are Y-up, our scene is arguably Z-up or Y-up?
            // Existing geometryGenerator uses Z as height for color.
            // If GLB is Y-up standard, we might get it "laying down" if we treat Z as up. 
            // In geometryGenerator: "z" is used for upbounds.
            // CreateGeometries code: `updateBounds(vec.z)`.
            // So Z is the vertical axis in our point cloud shader logic.
            // GLTF is Y-up. So we likely need to rotate X by 90 degrees.
            // UPDATE: User requested to skip rotation for external models (assuming they are Z-up or don't need adjustment)
            // mesh.geometry.rotateX(Math.PI / 2);

            const result = generateParticlesFromMesh(mesh, colorHex, filled);
            resolve(result);
        } catch (e) {
            reject(e);
        }
      },
      undefined,
      (error) => {
        reject(error);
      }
    );
  });
}
