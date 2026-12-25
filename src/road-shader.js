import * as THREE from 'three';

// Ported glossy Jakarta asphalt GLSL shader inspired by ml() in game.js:
// - Dual-scale rotated aspal.webp (eliminates visible tiling)
// - Procedural darker wheel tracks (roda) & center-lane oil sheen (oli)
// - Warm Jakarta dusk Fresnel specular glossiness (bening & tidak datar!)
// - Automatic 5m concrete expansion-joint slabs (beton.webp) on flyovers
// - Crisp fwidth()-antialiased solid shoulder lines & dashed lane dividers

export function createGlossyAsphaltMaterial(asphaltTex, concreteTex, fogColorHex = '#c69f90') {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAsphalt: { value: asphaltTex },
      uConcrete: { value: concreteTex },
      uFogColor: { value: new THREE.Color(fogColorHex) },
      uFogDensity: { value: 0.0023 },
      uSunDir: { value: new THREE.Vector3(-0.55, 0.42, -0.72).normalize() }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vElev;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vElev = wp.y;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uAsphalt;
      uniform sampler2D uConcrete;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uSunDir;

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vElev;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        // vUv.x = 0..1 across road width, vUv.y = s * 0.11 (so meters along s = vUv.y / 0.11)
        float uAcross = vUv.x;
        float sMeters = vUv.y / 0.11;
        vec2 q = vec2(uAcross * 10.0, sMeters);

        // Dual-scale rotated asphalt sampling (eliminates flat repeating grid)
        vec3 a1 = texture2D(uAsphalt, q / 2.6).rgb;
        vec3 a2 = texture2D(uAsphalt, vec2(q.y, -q.x) / 7.3).rgb;
        vec3 col = mix(a1, a2 * 1.04, 0.36);

        // Multi-scale surface wear & damp patch variation
        float nMacro = noise2D(q / 14.0);
        float nMicro = noise2D(q / 3.2);
        float dampPatch = smoothstep(0.46, 0.78, nMacro * 0.75 + nMicro * 0.25);

        // Concrete slab texture + 5m expansion joints on elevated flyovers
        float flyBlend = smoothstep(0.6, 2.2, vElev);
        if (flyBlend > 0.01) {
          vec3 conc = texture2D(uConcrete, q / 3.2).rgb * 0.92;
          float joint = abs(fract(sMeters / 5.0) - 0.5) * 5.0;
          float jointLine = smoothstep(2.42, 2.49, joint);
          conc *= (1.0 - 0.45 * jointLine);
          col = mix(col, conc, flyBlend * 0.75);
        }

        // Darker smooth tire tracks (roda) & subtle center-lane oil streak (oli) across 3 lanes
        float laneCoord = fract(uAcross * 3.0);
        float tireDist = (abs(laneCoord - 0.5) - 0.24) * 8.5;
        float roda = exp(-tireDist * tireDist);
        float oilDist = (laneCoord - 0.5) * 8.5;
        float oli = exp(-oilDist * oilDist);
        col *= (1.0 - 0.14 * roda - 0.09 * oli);

        // Warm Jakarta dusk Fresnel specular sheen (gives the glossy, non-flat wet-asphalt look!)
        vec3 viewVec = cameraPosition - vWorldPos;
        float dist = length(viewVec);
        vec3 V = viewVec / max(dist, 0.001);
        vec3 N = normalize(vec3((nMicro - 0.5) * 0.09, 1.0, (nMacro - 0.5) * 0.09));
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 3.6);
        vec3 halfVec = normalize(uSunDir + V);
        float spec = pow(max(dot(N, halfVec), 0.0), 28.0);

        float gloss = (0.28 + 0.45 * roda + 0.52 * dampPatch) * (1.0 - flyBlend * 0.5);
        vec3 skyTint = vec3(0.96, 0.72, 0.58);
        col += skyTint * (fresnel * 0.34 * gloss + spec * 0.38 * gloss);

        // Crisp painted road markings (solid white shoulders + dashed 3-lane dividers)
        float edgeL = smoothstep(0.024, 0.016, uAcross);
        float edgeR = smoothstep(0.976, 0.984, uAcross);
        float dashOn = step(0.42, fract(sMeters / 6.5));
        float lane1 = smoothstep(0.011, 0.005, abs(uAcross - 0.333)) * dashOn;
        float lane2 = smoothstep(0.011, 0.005, abs(uAcross - 0.667)) * dashOn;
        float mark = clamp(edgeL + edgeR + lane1 + lane2, 0.0, 1.0);
        col = mix(col, vec3(0.94, 0.95, 0.96), mark * 0.88);

        // Exponential squared atmospheric fog matching scene.fog
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}
