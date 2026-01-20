// Volumetric Point Cloud Vertex Shader
export const volumeVertexShader = `
  attribute float size;
  varying vec3 vColor;
  varying float vY;

  void main() {
    vY = position.z; 
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = (size * 0.9) * (300.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

// Volumetric Point Cloud Fragment Shader
export const volumeFragmentShader = `
  uniform float uFillY;      
  uniform int uState;        
  uniform vec3 uBaseColor;   
  uniform float uOpacity;    
  uniform float uScanY;
  
  varying float vY;

  void main() {
    vec2 coord = gl_PointCoord - vec2(0.5);
    if(length(coord) > 0.5) discard;

    if (uState == 2) discard; 
    
    float cutoff = uFillY;
    float edgeWidth = 6.0; 
    
    // Filling (3)
    if (uState == 3 && vY > cutoff) discard; 
    
    // Exiting (1) - Add fade out logic
    float currentAlpha = uOpacity;
    vec3 finalColor = uBaseColor;
    
    if (uState == 1) {
      // Use uScanY to control fade out
      if (vY < uScanY) {
        float dist = uScanY - vY;
        float fadeWidth = 10.0;
        if (dist < fadeWidth) {
          float t = dist / fadeWidth;
          currentAlpha *= (1.0 - t);
        } else {
          discard;
        }
      }
    }

    // Edge Highlight for Filling state
    float edgeIntensity = 0.0;
    if (uState == 3) {
      float distToEdge = cutoff - vY;
      if (distToEdge < edgeWidth && distToEdge > 0.0) {
        edgeIntensity = 1.0 - (distToEdge / edgeWidth);
      }
    }

    finalColor = mix(finalColor, vec3(1.0), 0.2);
    finalColor += vec3(0.8, 0.4, 1.0) * edgeIntensity * 3.0; 

    currentAlpha += edgeIntensity * 0.5; 

    gl_FragColor = vec4(finalColor, currentAlpha);
  }
`;
