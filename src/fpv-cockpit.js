import * as THREE from 'three';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const angleDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

function hexToGlslVec3(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    .map((v) => (v / 255).toFixed(3))
    .join(', ');
}

/**
 * Exact motorcycle cockpit atlas definitions from game.js (`qo`).
 */
export const BIKE_COCKPITS = {
  'supra-fit': {
    file: 'kokpit-supra-fit.webp', w: 1280, h: 960, H: 1152, atas: 0.1165, lengan: 0.5991,
    poros: [0.5005, 0.5423], batas: [0.6323, 0.98],
    kaca: [[0.0996, 0.2174, 0.0718, 0.0905], [0.9009, 0.221, 0.0713, 0.0908]],
    jalan: [[0.6625, 0.9167, 0.1125, 0.0833], [0.8875, 0.9167, 0.1125, 0.0833]],
    gang: [[0.0563, 0.9583, 0.0563, 0.0417], [0.1688, 0.9583, 0.0563, 0.0417]],
    jarum: [{ di: 0, a: [-125, 125], m: 140, w: '#ff4a2c', l: [0.74, 0.05], p: [0.5007, 0.4667, 0.0608, 0.0738] }],
  },
  spacy: {
    file: 'kokpit-spacy.webp', w: 1280, h: 960, H: 1152, atas: 0.0983, lengan: 0.6415,
    poros: [0.5, 0.526], batas: [0.616, 0.98],
    kaca: [[0.1223, 0.1852, 0.0867, 0.0765], [0.8794, 0.1849, 0.0859, 0.0762]],
    jalan: [[0.6625, 0.9167, 0.1125, 0.0833], [0.8875, 0.9167, 0.1125, 0.0833]],
    gang: [[0.0563, 0.9583, 0.0563, 0.0417], [0.1688, 0.9583, 0.0563, 0.0417]],
    jarum: [{ di: 0, a: [-125, 125], m: 140, w: '#ff4a2c', l: [0.74, 0.05], p: [0.5, 0.4303, 0.0774, 0.0967] }],
  },
  beat: {
    file: 'kokpit-beat.webp', w: 1280, h: 960, H: 1152, atas: 0.1217, lengan: 0.5607,
    poros: [0.5015, 0.5143], batas: [0.6043, 0.98],
    kaca: [[0.1016, 0.1963, 0.0845, 0.0641], [0.8977, 0.2012, 0.0847, 0.0632]],
    jalan: [[0.6625, 0.9167, 0.1125, 0.0833], [0.8875, 0.9167, 0.1125, 0.0833]],
    gang: [[0.0563, 0.9583, 0.0563, 0.0417], [0.1688, 0.9583, 0.0563, 0.0417]],
    jarum: [{ di: 0, a: [-125, 125], m: 140, w: '#ff3b30', l: [0.74, 0.05], p: [0.502, 0.4106, 0.0547, 0.0692] }],
  },
  scoopy: {
    file: 'kokpit-scoopy.webp', w: 1280, h: 960, H: 1152, atas: 0.0983, lengan: 0.6271,
    poros: [0.5005, 0.5078], batas: [0.5978, 0.98],
    kaca: [[0.1064, 0.1973, 0.0708, 0.0898], [0.8984, 0.2025, 0.0698, 0.0905]],
    jalan: [[0.6625, 0.9167, 0.1125, 0.0833], [0.8875, 0.9167, 0.1125, 0.0833]],
    gang: [[0.0563, 0.9583, 0.0563, 0.0417], [0.1688, 0.9583, 0.0563, 0.0417]],
    jarum: [{ di: 0, a: [-125, 125], m: 140, w: '#ff7a33', l: [0.74, 0.05], p: [0.5006, 0.4194, 0.0671, 0.085] }],
  },
  vespa: {
    file: 'kokpit-vespa.webp', w: 1280, h: 960, H: 1152, atas: 0.0938, lengan: 0.6011,
    poros: [0.5, 0.5306], batas: [0.6206, 0.98],
    kaca: [[0.0889, 0.1943, 0.0654, 0.085], [0.9092, 0.1901, 0.0659, 0.0866]],
    jalan: [[0.6625, 0.9167, 0.1125, 0.0833], [0.8875, 0.9167, 0.1125, 0.0833]],
    gang: [[0.0563, 0.9583, 0.0563, 0.0417], [0.1688, 0.9583, 0.0563, 0.0417]],
    jarum: [{ di: 0, a: [-125, 125], m: 140, w: '#ffb03a', l: [0.74, 0.05], p: [0.5001, 0.4333, 0.0566, 0.0724] }],
  },
  rxking: {
    file: 'kokpit-rxking.webp', w: 1280, h: 960, H: 1152, atas: 0.1432, lengan: 0.6428,
    poros: [0.5, 0.5475], batas: [0.6375, 0.98],
    kaca: [[0.082, 0.2402, 0.0669, 0.0853], [0.9177, 0.2396, 0.0662, 0.0853]],
    jalan: [[0.6625, 0.9167, 0.1125, 0.0833], [0.8875, 0.9167, 0.1125, 0.0833]],
    gang: [[0.0563, 0.9583, 0.0563, 0.0417], [0.1688, 0.9583, 0.0563, 0.0417]],
    jarum: [
      { di: 0, a: [-125, 125], m: 180, w: '#ff4a2c', l: [0.76, 0.055], p: [0.4375, 0.3663, 0.0408, 0.0531] },
      { di: 1, i: 'putar', a: [-125, 125], w: '#ff4a2c', l: [0.76, 0.055], p: [0.5637, 0.3663, 0.0408, 0.0531] },
    ],
    gigi: [0.26, 0.42, 0.6, 0.8, 1.08],
  },
  ninja: {
    file: 'kokpit-ninja.webp', w: 1280, h: 960, H: 1152, atas: 0.123, lengan: 0.6629,
    poros: [0.4985, 0.5501], batas: [0.6401, 0.98],
    kaca: [[0.1177, 0.1956, 0.0791, 0.0628], [0.8818, 0.1973, 0.0786, 0.0632]],
    jalan: [[0.6625, 0.9167, 0.1125, 0.0833], [0.8875, 0.9167, 0.1125, 0.0833]],
    gang: [[0.0563, 0.9583, 0.0563, 0.0417], [0.1688, 0.9583, 0.0563, 0.0417]],
    jarum: [
      { di: 0, a: [-125, 125], m: 200, w: '#ff4a2c', l: [0.76, 0.055], p: [0.4376, 0.3499, 0.0431, 0.0581] },
      { di: 1, i: 'putar', a: [-125, 125], w: '#ff4a2c', l: [0.76, 0.055], p: [0.5599, 0.3499, 0.0428, 0.0579] },
    ],
    gigi: [0.24, 0.38, 0.53, 0.7, 0.88, 1.1],
  },
  nmax: {
    file: 'kokpit-nmax.webp', w: 1280, h: 960, H: 1152, lajur: [0, 0.83333, 0.04688, 0.08333], atas: 0.0599, lengan: 0.5835,
    poros: [0.5005, 0.4648], batas: [0.5548, 0.98],
    kaca: [[0.1118, 0.1911, 0.0801, 0.0648], [0.8972, 0.1927, 0.0803, 0.0645]],
    jalan: [[0.6625, 0.9167, 0.1125, 0.0833], [0.8875, 0.9167, 0.1125, 0.0833]],
    gang: [[0.0563, 0.9583, 0.0563, 0.0417], [0.1688, 0.9583, 0.0563, 0.0417]],
    angka: { p: [0.4889, 0.2559, 0.0396, 0.0236], w: '#eaf3ff' },
  },
  klx: {
    file: 'kokpit-klx.webp', w: 1280, h: 960, H: 1152, lajur: [0, 0.83333, 0.04688, 0.08333], atas: 0.1654, lengan: 0.5542,
    poros: [0.4985, 0.5443], batas: [0.6343, 0.98],
    kaca: [[0.0999, 0.2402, 0.0657, 0.0638], [0.8992, 0.2402, 0.0657, 0.0638]],
    jalan: [[0.6625, 0.9167, 0.1125, 0.0833], [0.8875, 0.9167, 0.1125, 0.0833]],
    gang: [[0.0563, 0.9583, 0.0563, 0.0417], [0.1688, 0.9583, 0.0563, 0.0417]],
    angka: { p: [0.4946, 0.3963, 0.0252, 0.0176], w: '#161b18' },
    batang: [0.4964, 0.3724, 0.0419, 0.0039],
    gigi: [0.25, 0.42, 0.6, 0.8, 1.08],
  },
  ducati: {
    file: 'kokpit-ducati.webp', w: 1280, h: 960, H: 1152, lajur: [0, 0.83333, 0.04688, 0.08333], atas: 0.1536, lengan: 0.7014,
    poros: [0.4995, 0.5449], batas: [0.6349, 0.98],
    kaca: [[0.1082, 0.2516, 0.0725, 0.0557], [0.8928, 0.2516, 0.0725, 0.0557]],
    jalan: [[0.6625, 0.9167, 0.1125, 0.0833], [0.8875, 0.9167, 0.1125, 0.0833]],
    gang: [[0.0563, 0.9583, 0.0563, 0.0417], [0.1688, 0.9583, 0.0563, 0.0417]],
    angka: { p: [0.5049, 0.3914, 0.0409, 0.0301], w: '#ffffff' },
    batang: [0.5006, 0.3416, 0.0664, 0.0095],
    gigi: [0.3, 0.46, 0.62, 0.78, 0.94, 1.12],
  },
};

/**
 * Exact heavy vehicle cabin atlas definitions from game.js (`Ho`).
 */
export const HEAVY_CABINS = {
  box: {
    file: 'naik-kabin-box.webp', w: 1881, h: 2087,
    lapis: [
      { xy: [-1.3, -1.0799, 1.3, 1.08], uv: [0, 0, 0.81659, 0.6114] },
      { xy: [-1.0619, -1.0799, 1.0608, -0.1692], uv: [0, 0.61332, 1, 1] },
    ],
    poros: [-0.0002, -0.2533, -0.3634],
    sumbu: [0, 0.4046, 0.9145],
    jari: [0.2118, 0.4066],
    putar: 0.62,
    jam: [[0.38551, 0.41699, 0.02328, 0.02182], [0.43649, 0.41699, 0.02002, 0.0188]],
    skala: 140,
  },
  dozer: {
    file: 'naik-kabin-dozer.webp', w: 1536, h: 1863,
    lapis: [
      { xy: [-1.3, -1.0799, 1.3, 1.08], uv: [0, 0, 1, 0.68492] },
      { xy: [-0.6703, -1.0799, 0.6703, -0.422], uv: [0, 0.68706, 0.77344, 1] },
    ],
    poros: [0, -0.5642, -0.4924],
    sumbu: [0, -0.1219, 0.9925],
    jari: [0.42, 0.8],
    putar: 0.1,
    jam: [[0.38039, 0.62834, 0.05648, 0.05721], [0.61961, 0.62834, 0.05648, 0.05721]],
    skala: 30,
  },
  excavator: {
    file: 'naik-kabin-excavator.webp', w: 1536, h: 1863,
    lapis: [
      { xy: [-1.3, -1.0799, 1.3, 1.08], uv: [0, 0, 1, 0.68492] },
      { xy: [-0.6556, -1.0799, 0.6556, -0.422], uv: [0, 0.68706, 0.75651, 1] },
    ],
    poros: [0, -0.5642, -0.4924],
    sumbu: [0, -0.1219, 0.9925],
    jari: [0.42, 0.8],
    putar: 0.1,
    jam: [[0.41098, 0.60751, 0.04204, 0.04225], [0.58902, 0.60751, 0.04204, 0.04225]],
    skala: 30,
  },
};

export const HEAVY_EYE_OFFSET = {
  box: [0.434, 1.58, -0.86],
  dozer: [0, 2.292, 0.614],
  excavator: [-0.65, 2.17, -0.3],
};

function loadFpvTexture(file) {
  const loader = new THREE.TextureLoader();
  const tex = loader.load(`aset/${file}`, () => {
    tex.userData.ready = true;
  });
  // Crucial: game.js UV coordinates have v=0 at TOP of image
  tex.flipY = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.userData.ready = false;
  return tex;
}

const BIKE_VERT = /* glsl */ `
precision highp float;
in vec3 position;
uniform vec4 uTempat, uGerak, uPoros;
uniform vec3 uSisi;
out vec2 vU;

vec2 putar(vec2 p, float a) {
  float c = cos(a), s = sin(a);
  return vec2(p.x * c + p.y * s, p.y * c - p.x * s);
}

void main() {
  vec2 p = vec2(position.x - uPoros.x, (uPoros.y - position.y) * uSisi.x);
  vU = vec2(position.x, position.y * uSisi.y);
  p.x += sign(position.x - 0.5)
    * (1.0 - smoothstep(0.0, 0.09, min(position.x, 1.0 - position.x)))
    * smoothstep(uSisi.z - 0.03, uSisi.z + 0.1, position.y) * 0.2;
  float a = uGerak.x * (1.0 - smoothstep(uPoros.z, uPoros.w, position.y));
  p = putar(p, a);
  p *= 1.0 + p.x * sin(a) * 0.55;
  p = putar(p + vec2(0.0, 0.75), uGerak.y) - vec2(0.0, 0.75) + uGerak.zw;
  gl_Position = vec4(uTempat.xy + p * uTempat.zw, 0.0, 1.0);
}
`;

const BIKE_FRAG_BASE = /* glsl */ `
precision highp float;
uniform sampler2D uT;
uniform vec4 uCahaya, uPantul, uKaca0, uKaca1, uJalan0, uJalan1;
in vec2 vU;
out vec4 fragColor;

vec3 olah(vec3 c) {
  return mix(c, c * c * (3.0 - 2.0 * c), 0.18);
}

vec3 spion(vec3 d, vec4 k, vec4 j) {
  vec2 q = (vU - k.xy) / k.zw;
  if (max(abs(q.x), abs(q.y)) > 1.08) return d;
  float x = max(d.r, d.b);
  float m = clamp((d.g - x) * 1.1, 0.0, 1.0);
  d.g = min(d.g, x);
  vec2 r = j.zw * uPantul.z;
  vec3 refl = textureGrad(
    uT,
    j.xy + clamp(q * uPantul.z + uPantul.xy, -0.98, 0.98) * j.zw,
    dFdx(vU) / k.zw * r,
    dFdy(vU) / k.zw * r
  ).rgb;
  return d + m * refl * (0.94 - 0.34 * smoothstep(0.55, 1.1, length(q)));
}

vec3 jarum(vec3 c, vec2 q, vec4 n, vec3 w, float g) {
  float x = max(max(fwidth(q.x), fwidth(q.y)), 1e-4);
  float a = dot(q, vec2(n.x, -n.y));
  float s = dot(q, vec2(n.y, n.x));
  float l = mix(n.w, n.w * 0.32, clamp(a / n.z, 0.0, 1.0));
  float r = length(q);
  c *= 0.5 + 0.5 * smoothstep(0.0, 0.09, max(abs(s - 0.03) - l, max(-a - 0.18, a - n.z)));
  c = mix(w * g, c, smoothstep(-x, x, max(abs(s) - l, max(-a - 0.18, a - n.z))));
  return mix(mix(vec3(0.16), vec3(0.03), smoothstep(0.04, 0.13, r)) * g, c, smoothstep(-x, x, r - 0.125));
}
`;

const CABIN_VERT = /* glsl */ `
precision highp float;
uniform mat4 projectionMatrix;
in vec3 position;
in vec2 uv;
in float aL;
uniform vec4 uGerak;
uniform vec3 uPoros, uSumbu, uLetak;
uniform vec2 uJari;
out vec2 vU;

void main() {
  vec3 q = vec3(position.xy, -1.0);
  vU = uv;
  if (aL > 0.5) {
    vec3 n = uSumbu;
    vec3 d = q * dot(uPoros, n) / dot(q, n) - uPoros;
    float a = uGerak.x * (1.0 - smoothstep(uJari.x, uJari.y, length(d)));
    float c = cos(a), s = sin(a);
    q = uPoros + d * c + cross(n, d) * s + n * dot(n, d) * (1.0 - c);
    q *= 1.0 / max(-q.z, 0.05);
  }
  q.xy *= uLetak.z;
  float c = cos(uGerak.w), s = sin(uGerak.w);
  q.xy = vec2(q.x * c - q.y * s, q.x * s + q.y * c) + uGerak.yz * -q.z + uLetak.xy;
  gl_Position = projectionMatrix * vec4(q, 1.0);
}
`;

const CABIN_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uT;
uniform vec2 uCahaya;
uniform vec4 uJam0, uJam1;
uniform vec2 uArah0, uArah1;
in vec2 vU;
out vec4 fragColor;

vec3 olah(vec3 c) {
  return mix(c, c * c * (3.0 - 2.0 * c), 0.18);
}

vec3 jarum(vec3 c, vec4 k, vec2 d) {
  vec2 q = (vU - k.xy) / k.zw;
  float r = length(q);
  float x = max(max(fwidth(q.x), fwidth(q.y)), 1e-4);
  if (r > 1.0 || k.z <= 0.0) return c;
  float a = dot(q, d);
  float s = dot(q, vec2(-d.y, d.x));
  c *= 0.62 + 0.38 * smoothstep(0.0, 0.07, max(abs(s - 0.03) - 0.02, max(-a - 0.16, a - 0.76)));
  c = mix(c, vec3(1.0, 0.40, 0.16), smoothstep(x, -x, max(abs(s) - mix(0.044, 0.016, clamp(a / 0.78, 0.0, 1.0)), max(-a - 0.16, a - 0.78))));
  return mix(c, vec3(0.15, 0.155, 0.17), smoothstep(x, -x, r - 0.105));
}

void main() {
  vec4 t = texture(uT, vU);
  if (t.a < 0.004) discard;
  vec3 c = olah(t.rgb) * uCahaya.x;
  c = jarum(jarum(c, uJam0, uArah0), uJam1, uArah1);
  fragColor = vec4(c, t.a * uCahaya.y);
}
`;

function computeBikeLayout(d, vw, vh) {
  const lebar = Math.min(vw * (vw > vh ? 0.97 : 1.07), vh * 1.42);
  const tinggi = (lebar * d.h) / d.w;
  const penuh = lebar > vw * 0.98;
  const bawah = penuh
    ? clamp(d.atas + (0.375 * vh) / tinggi, 0.5, 0.93)
    : Math.min(d.lengan, d.atas + (0.52 * vh) / tinggi);
  return { lebar, tinggi, bawah, penuh };
}

class MotorcycleCockpit {
  constructor(vehicleId) {
    const d = BIKE_COCKPITS[vehicleId] || BIKE_COCKPITS['supra-fit'];
    this.d = d;
    this.id = vehicleId;
    this.tex = loadFpvTexture(d.file);
    this.st = 0;
    this.vs = 0;
    this.gs = 0;
    this.muncul = 0;
    this.jarak = 0;
    this.kmj = -1;
    this.putaran = 0;
    this.gigi = 0;
    this.gangMode = 0;

    const ratioY = d.h / d.H;
    const toUvRect = (arr) => new THREE.Vector4(arr[0], arr[1] * ratioY, arr[2], arr[3] * ratioY);

    const uniforms = (this.u = {
      uT: { value: this.tex },
      uTempat: { value: new THREE.Vector4() },
      uGerak: { value: new THREE.Vector4() },
      uPoros: { value: new THREE.Vector4(...d.poros, ...d.batas) },
      uSisi: { value: new THREE.Vector3(d.h / d.w, ratioY, d.lengan) },
      uCahaya: { value: new THREE.Vector4(1, 1, 0, 0) },
      uPantul: { value: new THREE.Vector4(0, 0, 0.7, 0) },
    });

    [0, 1].forEach((idx) => {
      const k = d.kaca[idx];
      uniforms['uKaca' + idx] = { value: new THREE.Vector4(k[0], k[1] * ratioY, k[2], k[3] * ratioY) };
      uniforms['uJalan' + idx] = { value: new THREE.Vector4(...d.jalan[idx]) };
    });

    const parts = [];
    (d.jarum || []).forEach((j, idx) => {
      parts.push({
        uniform: `uniform vec4 uJam${idx}, uJarum${idx};`,
        body: `{ vec2 q = (vU - uJam${idx}.xy) / uJam${idx}.zw; if (dot(q, q) < 1.0) c = jarum(c, q, uJarum${idx}, vec3(${hexToGlslVec3(j.w)}), max(uCahaya.x, 0.62)); }`,
      });
      uniforms['uJam' + idx] = { value: toUvRect(j.p) };
      uniforms['uJarum' + idx] = { value: new THREE.Vector4(0, 1, j.l[0], j.l[1]) };
    });

    if (d.angka) {
      parts.push({
        uniform: 'uniform vec4 uAngka, uLajur; uniform vec3 uDigit;',
        body: `{ vec2 q = (vU - uAngka.xy) / uAngka.zw * 0.5 + 0.5; if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) { float k = q.x * 3.0; float n = k < 1.0 ? uDigit.x : k < 2.0 ? uDigit.y : uDigit.z; if (n > -0.5) { vec2 s = vec2(uLajur.z * 3.0, uLajur.w) / uAngka.zw * 0.5; c = mix(c, vec3(${hexToGlslVec3(d.angka.w)}), textureGrad(uT, uLajur.xy + vec2(n + clamp(fract(k), 0.02, 0.98), clamp(q.y, 0.02, 0.98)) * uLajur.zw, dFdx(vU) * s, dFdy(vU) * s).r); } } }`,
      });
      uniforms.uAngka = { value: toUvRect(d.angka.p) };
      uniforms.uDigit = { value: new THREE.Vector3(-1, -1, 0) };
      uniforms.uLajur = { value: new THREE.Vector4(...d.lajur) };
    }

    if (d.batang) {
      parts.push({
        uniform: 'uniform vec4 uBatang; uniform float uPutaran;',
        body: `{ vec2 q = (vU - uBatang.xy) / uBatang.zw; if (abs(q.x) < 1.0 && abs(q.y) < 1.0) c *= mix(1.0, 0.16, smoothstep(0.0, 0.02, q.x * 0.5 + 0.5 - uPutaran)); }`,
      });
      uniforms.uBatang = { value: toUvRect(d.batang) };
      uniforms.uPutaran = { value: 0 };
    }

    const cols = 24;
    const rows = 18;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array((cols + 1) * (rows + 1) * 3);
    const indices = [];
    let ptr = 0;
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        pos[ptr++] = c / cols;
        pos[ptr++] = r / rows;
        pos[ptr++] = 0;
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = r * (cols + 1) + c;
        const b = a + cols + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(indices);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);

    const frag = `${BIKE_FRAG_BASE}
${parts.map((p) => p.uniform).join('\n')}
void main() {
  vec4 t = texture(uT, vU);
  if (t.a < 0.004) discard;
  vec3 c = olah(spion(spion(t.rgb, uKaca0, uJalan0), uKaca1, uJalan1)) * vec3(0.93, 0.89, 0.9) * uCahaya.x;
  ${parts.map((p) => p.body).join('\n  ')}
  fragColor = vec4(c, t.a * uCahaya.y);
}
`;

    const mat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: BIKE_VERT,
      fragmentShader: frag,
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
    this.mesh.visible = false;
  }

  updateRpm(dt, speedMs, maxSpeedMs, throttle) {
    const g = this.d.gigi;
    const norm = clamp(Math.abs(speedMs) / Math.max(maxSpeedMs, 5), 0, 1.05);
    let r = 0.13;
    if (g) {
      if (norm / g[this.gigi] > 0.92 && this.gigi < g.length - 1) this.gigi++;
      else if (this.gigi > 0 && norm / g[this.gigi - 1] < 0.66) this.gigi--;
      r = Math.max(0.12, norm / g[this.gigi], this.gigi ? 0 : 0.14 + 0.3 * throttle);
    } else {
      r = Math.max(0.12, norm * 0.8 + throttle * 0.16);
    }
    this.putaran += (Math.min(r, 1) * 0.86 - this.putaran) * Math.min(1, dt * (r > this.putaran ? 9 : 6));
  }

  update(dt, state, vw, vh, timeSec) {
    const d = this.d;
    const u = this.u;
    const ready = this.tex.userData.ready;
    this.muncul = ready ? (dt > 0 ? Math.min(1, this.muncul + dt / 0.18) : 1) : 0;

    const spd = Math.max(0, state.speedMs);
    const dtC = Math.min(dt, 0.034);
    const kmhNow = Math.abs(state.speedMs) * 3.6;
    if (this.kmj < 0) {
      this.kmj = kmhNow;
      for (let i = 0; i < 8; i++) this.updateRpm(0.2, state.speedMs, state.maxSpeedMs, state.throttle);
    }
    this.updateRpm(dt, state.speedMs, state.maxSpeedMs, state.throttle);
    this.kmj += (kmhNow - this.kmj) * Math.min(1, dt * 9);

    const targetSteer = clamp(state.steer * 0.22 + (state.latVel / Math.max(spd, 3.2)) * 0.25, -0.23, 0.23);
    this.vs += ((targetSteer - this.st) * 130 - this.vs * 17) * dtC;
    this.st += this.vs * dtC;

    this.mesh.visible = ready && state.visible;
    if (!this.mesh.visible) return;

    const lay = computeBikeLayout(d, vw || 1, vh || 1);
    const M = (2 * lay.lebar) / (vw || 1);
    const V = (2 * lay.lebar) / (vh || 1);
    const crashFall = state.crashTilt || 0;
    const shake = (state.shake || 0) * 0.006;

    u.uTempat.value.set(
      (d.poros[0] - 0.5) * M,
      -1 + ((lay.bawah - d.poros[1]) * d.h) / d.w * V,
      M,
      V
    );
    u.uGerak.value.set(
      this.st * (lay.penuh ? 1 : 0.7),
      clamp(state.lean * 0.2, -0.11, 0.11) - crashFall * 0.55,
      Math.sin(timeSec * 51) * shake,
      clamp(state.bob || 0, -0.045, 0.045) + Math.sin(timeSec * 67) * shake - crashFall * 0.45
    );
    u.uCahaya.value.set(state.light || 1.0, this.muncul, 0, 0);

    const gangMode = state.inBranch ? 2 : 0;
    if (gangMode !== this.gangMode) {
      this.gangMode = gangMode;
      [0, 1].forEach((idx) => {
        const src = gangMode > idx ? d.gang : d.jalan;
        u['uJalan' + idx].value.set(...src[idx]);
      });
    }

    this.jarak += (smoothstep(0.5, 9, spd) - this.jarak) * Math.min(1, dt * 0.9);
    u.uPantul.value.set(
      clamp(-this.st * 1.1, -0.24, 0.24) + 0.03 * Math.sin(timeSec * 0.31),
      Math.sin(timeSec * 59) * shake * 2.4 + 0.012 * Math.sin(timeSec * 13) * smoothstep(1, 9, spd),
      0.5 + 0.2 * this.jarak + 0.03 * Math.sin(timeSec * 0.23),
      0
    );

    (d.jarum || []).forEach((j, idx) => {
      const frac = clamp(j.i === 'putar' ? this.putaran : this.kmj / j.m, 0, 1.03);
      const rad =
        (lerp(j.a[0], j.a[1], frac) * Math.PI) / 180 +
        (j.i === 'putar' ? Math.sin(timeSec * 31) * 0.008 : 0);
      const v = u['uJarum' + idx].value;
      v.x = Math.sin(rad);
      v.y = Math.cos(rad);
    });

    if (d.angka) {
      const val = Math.min(199, Math.round(this.kmj));
      u.uDigit.value.set(val > 99 ? 1 : -1, val > 9 ? Math.floor(val / 10) % 10 : -1, val % 10);
    }
    if (d.batang) {
      u.uPutaran.value = this.putaran;
    }
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.tex.dispose();
  }
}

class HeavyCabin {
  constructor(bentuk) {
    const d = HEAVY_CABINS[bentuk] || HEAVY_CABINS.box;
    this.d = d;
    this.bentuk = bentuk;
    this.tex = loadFpvTexture(d.file);
    this.muncul = 0;
    this.st = 0;
    this.vs = 0;
    this.kmj = -1;
    this.rpm = 0.13;

    const cols = 12;
    const rows = 8;
    const F3 = [1.3, 1.08];
    const positions = [];
    const uvs = [];
    const layers = [];
    const indices = [];

    d.lapis.forEach((layer, layerIdx) => {
      const [x0, y0, x1, y1] = layer.xy;
      const [u0, v0, u1, v1] = layer.uv;
      const base = positions.length / 3;
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          let vx = lerp(x0, x1, c / cols);
          let vy = lerp(y1, y0, r / rows);
          if (c === 0 && x0 < -F3[0] + 0.02) vx -= 0.4;
          if (c === cols && x1 > F3[0] - 0.02) vx += 0.4;
          if (r === 0 && y1 > F3[1] - 0.02) vy += 0.4;
          if (r === rows && y0 < 0.02 - F3[1]) vy -= 0.4;
          positions.push(vx, vy, 0);
          uvs.push(lerp(u0, u1, c / cols), lerp(v0, v1, r / rows));
          layers.push(layerIdx);
        }
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const a = base + r * (cols + 1) + c;
          const b = a + cols + 1;
          indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
    geo.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(layers), 1));
    geo.setIndex(indices);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);

    const uniforms = (this.u = {
      uT: { value: this.tex },
      uGerak: { value: new THREE.Vector4(0, 0, 0, 0) },
      uLetak: { value: new THREE.Vector3(0, 0, 1) },
      uPoros: { value: new THREE.Vector3(...d.poros) },
      uSumbu: { value: new THREE.Vector3(...d.sumbu) },
      uJari: { value: new THREE.Vector2(d.jari[0], d.jari[1]) },
      uCahaya: { value: new THREE.Vector2(1, 1) },
    });

    [0, 1].forEach((idx) => {
      const jam = (d.jam && d.jam[idx]) || [0, 0, 0, 0];
      uniforms['uJam' + idx] = { value: new THREE.Vector4(...jam) };
      uniforms['uArah' + idx] = { value: new THREE.Vector2(1, 0) };
    });

    const mat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: CABIN_VERT,
      fragmentShader: CABIN_FRAG,
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
    this.mesh.visible = false;
  }

  update(dt, state, vw, vh, fovDeg, timeSec) {
    const d = this.d;
    const u = this.u;
    const ready = this.tex.userData.ready;
    this.muncul = ready ? (dt > 0 ? Math.min(1, this.muncul + dt / 0.18) : 1) : 0;

    const dtC = Math.min(dt, 0.034);
    const spd = Math.abs(state.speedMs);
    const targetSteer = clamp(state.steer * 0.72 + (state.latVel / Math.max(spd, 2.6)) * 0.45, -1, 1);
    this.vs += ((targetSteer - this.st) * 95 - this.vs * 16) * dtC;
    this.st += this.vs * dtC;

    this.mesh.visible = ready && state.visible;
    if (!this.mesh.visible) return;

    const tanHalf = Math.tan(((fovDeg || 57) * Math.PI) / 360);
    const g = (tanHalf * (vw || 1)) / (vh || 1);
    const isBox = this.bentuk === 'box';
    const vib =
      (isBox ? 0.0006 + 0.0012 * smoothstep(0, 6, spd) : 0.0016 + 0.0032 * smoothstep(0, 5, spd)) +
      (state.shake || 0) * 0.008;

    u.uGerak.value.set(
      -this.st * d.putar,
      Math.sin(timeSec * 23) * vib,
      Math.sin(timeSec * 41) * vib + Math.sin(timeSec * 27 + 1) * vib * 0.7,
      clamp((state.lean || 0) * 0.3, -0.05, 0.05)
    );
    u.uLetak.value.z = Math.max(1, g / 1.45);

    const kmhNow = spd * 3.6;
    this.kmj = this.kmj < 0 ? kmhNow : this.kmj + (kmhNow - this.kmj) * Math.min(1, dt * 9);
    const targetRpm = isBox
      ? 0.13 + 0.5 * ((spd / 3.7) % 1) * smoothstep(0.3, 2, spd) + 0.12 * (state.throttle || 0)
      : 0.46 + 0.05 * Math.sin(timeSec * 0.21) + 0.12 * (state.throttle || 0);
    this.rpm += (targetRpm - this.rpm) * Math.min(1, dt * 6);

    [Math.min(1, this.kmj / d.skala), Math.min(1, this.rpm)].forEach((val, idx) => {
      const rad = ((-225 + 270 * val) * Math.PI) / 180 + Math.sin(timeSec * (31 + 8 * idx)) * vib * 6;
      u['uArah' + idx].value.set(Math.cos(rad), Math.sin(rad));
    });
    u.uCahaya.value.set(0.35 + 0.65 * (state.light || 1.0), this.muncul);
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.tex.dispose();
  }
}

export class FpvCockpitManager {
  constructor(scene) {
    this.scene = scene;
    this.currentKey = null;
    this.active = null;
    this.cache = new Map();
  }

  setVehicle(vehicle) {
    const key = vehicle.isHeavy ? `heavy:${vehicle.heavyType || 'box'}` : `bike:${vehicle.id}`;
    if (key === this.currentKey) return;
    if (this.active) {
      this.active.mesh.visible = false;
    }
    let inst = this.cache.get(key);
    if (!inst) {
      inst = vehicle.isHeavy
        ? new HeavyCabin(vehicle.heavyType || 'box')
        : new MotorcycleCockpit(vehicle.id);
      this.scene.add(inst.mesh);
      this.cache.set(key, inst);
    }
    this.active = inst;
    this.currentKey = key;
  }

  update(dt, state, vw, vh, fovDeg, timeSec) {
    if (!this.active) return;
    if (!state.visible) {
      this.active.mesh.visible = false;
      return;
    }
    if (this.active instanceof HeavyCabin) {
      this.active.update(dt, state, vw, vh, fovDeg, timeSec);
    } else {
      this.active.update(dt, state, vw, vh, timeSec);
    }
  }

  hideAll() {
    for (const inst of this.cache.values()) {
      inst.mesh.visible = false;
    }
  }
}
