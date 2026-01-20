// Holographic Beam Vertex Shader
export const beamVertexShader = `
  attribute float isSource; 
  uniform float uScanY;
  varying float vIsSource;
  varying float vZ;

  void main() {
    vIsSource = isSource;
    vZ = position.z; 
    vec4 mvPosition;

    if (isSource > 0.5) {
      vec4 worldSourcePos = vec4(0.0, 0.0, 80.0, 1.0);
      mvPosition = viewMatrix * worldSourcePos;
    } else {
      mvPosition = modelViewMatrix * vec4(position, 1.0);
    }
    gl_Position = projectionMatrix * mvPosition;
  }
`;

// Holographic Beam Fragment Shader
export const beamFragmentShader = `
  uniform float uScanY;
  uniform int uState; 
  varying float vIsSource;
  varying float vZ;

  void main() {
    if (uState != 2) discard;

    float scanWidth = 10.0; 
    float dist = uScanY - vZ;

    if (vZ > uScanY || dist > scanWidth) discard;

    float alpha = (1.0 - vIsSource) * 0.3; 
    float beamIntensity = 1.0 - (dist / scanWidth);
    alpha *= beamIntensity;

    gl_FragColor = vec4(1.0, 0.9, 0.2, alpha);
  }
`;
