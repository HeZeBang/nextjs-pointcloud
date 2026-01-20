// Point Cloud Vertex Shader
export const cloudVertexShader = `
  attribute float size;
  attribute vec3 customColor;
  
  uniform float uScanY;
  uniform int uState;

  varying vec3 vColor;
  varying float vY;

  void main() {
    vColor = customColor;
    vY = position.z; 

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    
    // Enhanced effect: scan line pulse magnification
    float pointScale = 1.0;
    float scanWidth = 10.0; 

    if (uState == 2 && vY < uScanY) {
      float dist = uScanY - vY;
      if (dist < scanWidth) {
        float intensity = 1.0 - (dist / scanWidth);
        pointScale = 1.0 + intensity * 2.0; 
      }
    }

    gl_PointSize = (size * pointScale) * (300.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

// Point Cloud Fragment Shader
export const cloudFragmentShader = `
  uniform float uTime;
  uniform float uScanY;
  uniform int uState; // 0:Idle, 1:Exit, 2:Enter, 3:Filling
  
  varying vec3 vColor;
  varying float vY;

  void main() {
    vec2 coord = gl_PointCoord - vec2(0.5);
    if(length(coord) > 0.5) discard;

    vec3 finalColor = vColor;
    float alpha = 0.8;
    vec3 effectColor = vec3(1.0, 0.9, 0.0); 
    float scanWidth = 10.0; 

    if (uState == 1) { // Exit
      if (vY < uScanY) {
        float dist = uScanY - vY;
        if (dist < scanWidth) {
          float t = dist / scanWidth;
          // Mix to yellow when exiting, linearly reduce alpha to 0
          finalColor = mix(effectColor, effectColor * 0.5, t);
          alpha = 1.0 - t;
        } else {
          discard;
        }
      }
    } 
    else if (uState == 2) { // Enter
      if (vY > uScanY) {
        discard;
      } else {
        float dist = uScanY - vY;
        if (dist < scanWidth) {
          float t = dist / scanWidth;
          float glow = smoothstep(0.0, 1.0, t);
          finalColor = mix(effectColor * 1.5, vColor, glow);
        } else {
          finalColor = vColor;
        }
      }
    }
    
    gl_FragColor = vec4(finalColor, alpha);
  }
`;
