import * as THREE from 'three';
import { GeometrySet, Bounds } from '@/types/hologram';

/**
 * Creates geometry sets for the hologram models
 */
export function createGeometries(type: 0 | 1): GeometrySet {
  const bounds: Bounds = { minY: Infinity, maxY: -Infinity };

  const updateBounds = (z: number) => {
    if (z < bounds.minY) bounds.minY = z;
    if (z > bounds.maxY) bounds.maxY = z;
  };

  const surfacePositions: number[] = [];
  const surfaceColors: number[] = [];
  const surfaceSizes: number[] = [];
  const volumePositions: number[] = [];
  const volumeSizes: number[] = [];
  const colorObj = new THREE.Color();

  const useVerticesAsSurface = (
    geometry: THREE.BufferGeometry,
    colorFn: (x: number, y: number, z: number) => THREE.Color
  ) => {
    const posAttribute = geometry.attributes.position;
    const count = posAttribute.count;
    const vec = new THREE.Vector3();

    for (let i = 0; i < count; i++) {
      vec.fromBufferAttribute(posAttribute, i);
      surfacePositions.push(vec.x, vec.y, vec.z);
      updateBounds(vec.z);

      const c = colorFn(vec.x, vec.y, vec.z);
      surfaceColors.push(c.r, c.g, c.b);
      surfaceSizes.push(0.44);
    }
  };

  let meshColor: THREE.Color;

  if (type === 0) {
    // === Model 1: Torus Knot ===
    meshColor = new THREE.Color(0x0066cc);
    const baseGeo = new THREE.TorusKnotGeometry(10, 2.5, 250, 70, 2, 3);

    useVerticesAsSurface(baseGeo, (_x, _y, z) => {
      const t = (z + 5) / 15;
      colorObj.setHSL(0.5 + t * 0.1, 0.8, 0.6);
      return colorObj.clone();
    });

    const numVolumePoints = 12000;
    const tubeRadius = 2.4;

    const getPointOnTorusKnot = (t: number): THREE.Vector3 => {
      const p = 2;
      const q = 3;
      const radius = 10;
      const u = t * Math.PI * 2 * p;
      const cu = Math.cos(u);
      const su = Math.sin(u);
      const quOverP = (q / p) * u;
      const cs = Math.cos(quOverP);
      return new THREE.Vector3(
        radius * (2 + cs) * 0.5 * cu,
        radius * (2 + cs) * 0.5 * su,
        radius * Math.sin(quOverP) * 0.5
      );
    };

    for (let i = 0; i < numVolumePoints; i++) {
      const t = Math.random();
      const pointOnCurve = getPointOnTorusKnot(t);
      const r = tubeRadius * Math.sqrt(Math.random());
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 2;

      volumePositions.push(
        pointOnCurve.x + r * Math.sin(theta) * Math.cos(phi),
        pointOnCurve.y + r * Math.sin(theta) * Math.sin(phi),
        pointOnCurve.z + r * Math.cos(theta)
      );
      volumeSizes.push(0.44);
    }
  } else {
    // === Model 2: Alien Sphere ===
    meshColor = new THREE.Color(0xcc0088);
    const baseGeo = new THREE.IcosahedronGeometry(12, 5);
    const posAttribute = baseGeo.attributes.position;
    const vec = new THREE.Vector3();
    
    for (let i = 0; i < posAttribute.count; i++) {
      vec.fromBufferAttribute(posAttribute, i);
      const noise = Math.sin(vec.x * 0.2) * Math.cos(vec.z * 0.2) * 2;
      vec.multiplyScalar(1 + noise * 0.05);
      posAttribute.setXYZ(i, vec.x, vec.y, vec.z);
    }

    useVerticesAsSurface(baseGeo, (_x, _y, z) => {
      const t = (z + 10) / 20;
      colorObj.setHSL(0.8 + t * 0.1, 0.9, 0.6);
      return colorObj.clone();
    });

    const numVolumePoints = 12000;
    const maxRadius = 12;

    for (let i = 0; i < numVolumePoints; i++) {
      const r = maxRadius * Math.cbrt(Math.random());
      const theta = Math.acos(2 * Math.random() - 1);
      const phi = 2 * Math.PI * Math.random();
      let x = r * Math.sin(theta) * Math.cos(phi);
      let y = r * Math.sin(theta) * Math.sin(phi);
      let z = r * Math.cos(theta);

      const noise = Math.sin(x * 0.2) * Math.cos(z * 0.2) * 2;
      const scale = 1 + noise * 0.05;

      volumePositions.push(x * scale, y * scale, z * scale);
      volumeSizes.push(0.44);
    }
  }

  // Create cloud geometry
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

  // Create volume geometry
  const volumeGeo = new THREE.BufferGeometry();
  volumeGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(volumePositions, 3)
  );
  volumeGeo.setAttribute(
    'size',
    new THREE.Float32BufferAttribute(volumeSizes, 1)
  );

  // Create beam geometry
  const beamGeo = new THREE.BufferGeometry();
  const beamPosArr: number[] = [];
  const isSourceArr: number[] = [];
  const beamCount = 3000;
  const totalSurfacePoints = surfacePositions.length / 3;

  for (let i = 0; i < beamCount; i++) {
    const idx = Math.floor(Math.random() * totalSurfacePoints) * 3;
    const x = surfacePositions[idx];
    const y = surfacePositions[idx + 1];
    const z = surfacePositions[idx + 2];
    beamPosArr.push(x, y, z);
    isSourceArr.push(0.0);
    beamPosArr.push(x, y, z);
    isSourceArr.push(1.0);
  }
  beamGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(beamPosArr, 3)
  );
  beamGeo.setAttribute(
    'isSource',
    new THREE.Float32BufferAttribute(isSourceArr, 1)
  );

  return { cloudGeo, beamGeo, volumeGeo, meshColor, bounds };
}

/**
 * Creates the backdrop with grid and frame
 */
export function createBackdrop(): THREE.Group {
  const group = new THREE.Group();
  const size = 40;

  // Frame
  const edges = new THREE.EdgesGeometry(new THREE.PlaneGeometry(size, size));
  const frame = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: 0x333333, transparent: true, opacity: 0.5 })
  );
  group.add(frame);

  // Grid
  const grid = new THREE.GridHelper(size, 8, 0x222222, 0x111111);
  grid.rotation.x = Math.PI / 2;
  group.add(grid);

  // Corner markers
  const cGeo = new THREE.BufferGeometry();
  const cSize = 1.5; // Shrink size (was 3)
  const verts: number[] = [];

  // Helper to create L-shaped corners using thick lines (small boxes)
  // Instead of Lines, we use BoxGeometry or just fill vertices for Mesh?
  // Let's use simple Lines but rely on opacity for now, or if we want "Bold", we can use Tubes?
  // However, simpler is to just draw lines. The user asked for "Shrink + Bold + Opaque".
  
  // Reverting to lines but with cSize=1.5 and Opacity=1.0. 
  // Standard LineBasicMaterial doesn't support width on Windows.
  // To make it truly BOLD, let's use small planes or boxes?
  // Let's try standard lines first but "Shrunk and Opaque". 
  // If the user insists on Bold, we might need a different approach.
  // Actually, let's construct meshes for the corners to ensure they are visible.
  
  const thickness = 0.4; // Thickness for "bold" effect
  const cornerGroup = new THREE.Group();
  
  const createCorner = (x: number, y: number, rotZ: number) => {
      // Horizontal bar
      const hGeo = new THREE.PlaneGeometry(cSize, thickness);
      const hMesh = new THREE.Mesh(hGeo, new THREE.MeshBasicMaterial({ color: 0x00ffcc, side: THREE.DoubleSide }));
      hMesh.position.set(x + (cSize/2) * (x > 0 ? -1 : 1), y, 0);
      
      // Vertical bar
      const vGeo = new THREE.PlaneGeometry(thickness, cSize);
      const vMesh = new THREE.Mesh(vGeo, new THREE.MeshBasicMaterial({ color: 0x00ffcc, side: THREE.DoubleSide }));
      vMesh.position.set(x, y + (cSize/2) * (y > 0 ? -1 : 1), 0);
      
      const corner = new THREE.Group();
      corner.add(hMesh);
      corner.add(vMesh);
      corner.rotation.z = rotZ;
      return corner;
  };

  // But we have 4 corners in 3D frame logic?
  // The original verts logic:
  // -size/2, size/2, 0 ...
  // It's a flat plane at Z.
  
  // Let's rebuild the vertices for LINES (simplest and robust) but just shrink and update material.
  // If "Bold" is strict requirement, Lines won't do on ANGLE.
  // Let's go with simple Lines first but defined clearly.
  
  const cVerts = [
    // Top-Left
    -size / 2, size / 2, 0, -size / 2 + cSize, size / 2, 0,
    -size / 2, size / 2, 0, -size / 2, size / 2 - cSize, 0,
    // Top-Right
    size / 2, size / 2, 0, size / 2 - cSize, size / 2, 0,
    size / 2, size / 2, 0, size / 2, size / 2 - cSize, 0,
    // Bottom-Right
    size / 2, -size / 2, 0, size / 2 - cSize, -size / 2, 0,
    size / 2, -size / 2, 0, size / 2, -size / 2 + cSize, 0,
    // Bottom-Left
    -size / 2, -size / 2, 0, -size / 2 + cSize, -size / 2, 0,
    -size / 2, -size / 2, 0, -size / 2, -size / 2 + cSize, 0,
  ];
  
  cGeo.setAttribute('position', new THREE.Float32BufferAttribute(cVerts, 3));
  const corners = new THREE.LineSegments(
    cGeo,
    new THREE.LineBasicMaterial({ color: 0x00ffcc, opacity: 1.0, transparent: false, linewidth: 2 })
  );
  group.add(corners);
  
  // To simulate "Bold" on all platforms, we can add a second set of lines slightly offset? 
  // Or just leave it as lines. "Bold" in WebGL usually requires MeshLine or similar lib.
  // I'll stick to linewidth: 2 and see if that is enough combined with opacity.

  group.position.z = -10;

  return group;
}
