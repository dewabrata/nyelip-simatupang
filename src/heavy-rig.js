import * as THREE from 'three';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

// Exact skeleton & bone definitions from game.js (`e2`)
const HEAVY_DEFS = {
  box: {
    bentuk: 'box',
    jari: 0.301,
    tulang: [
      { n: 'akar', i: -1, p: [0, 0, 0] },
      { n: 'badan', i: 0, p: [0, 0.301, 0] },
      { n: 'roda_dpn_ki', i: 0, p: [-0.7, 0.301, -0.949] },
      { n: 'roda_dpn_ka', i: 0, p: [0.7, 0.301, -0.949] },
      { n: 'roda_blk', i: 0, p: [0, 0.301, 1.259] }
    ],
    piston: [],
    pose: {}
  },
  dozer: {
    bentuk: 'dozer',
    l: 2.46,
    rantai: { jarak: 0.1742, jari: 0.312 },
    tulang: [
      { n: 'badan', i: -1, p: [0, 0, 0] },
      { n: 'rantai_ki', i: 0, p: [0, 0, 0] },
      { n: 'rantai_ka', i: 0, p: [0, 0, 0] },
      { n: 'pisau', i: 0, p: [0, 0.514, 0.933] },
      { n: 'laras_ki', i: 0, p: [0.425, 1.739, -1.364] },
      { n: 'batang_ki', i: 3, p: [0.335, 0.376, -1.56] },
      { n: 'laras_ka', i: 0, p: [-0.425, 1.739, -1.363] },
      { n: 'batang_ka', i: 3, p: [-0.334, 0.376, -1.56] },
      { n: 'garu', i: 0, p: [0, 1.115, 1.446] },
      { n: 'gigi', i: 0, p: [0, 0.991, 0.966] },
      { n: 'operator', i: 0, p: [0, 1.552, 0.714] }
    ],
    piston: [
      { laras: 4, batang: 5, a: [0, 0.425, 1.739, -1.364], b: [3, 0.335, 0.376, -1.56] },
      { laras: 6, batang: 7, a: [0, -0.425, 1.739, -1.363], b: [3, -0.334, 0.376, -1.56] }
    ],
    pose: {}
  },
  excavator: {
    bentuk: 'excavator',
    l: 2.45,
    rantai: { jarak: 0.2114, jari: 0.459 },
    tulang: [
      { n: 'badan', i: -1, p: [0, 0, 0] },
      { n: 'rantai_ki', i: 0, p: [0, 0, 0] },
      { n: 'rantai_ka', i: 0, p: [0, 0, 0] },
      { n: 'rumah', i: 0, p: [0, 1, 0] },
      { n: 'boom', i: 3, p: [0, 1.43, -0.396] },
      { n: 'stik', i: 4, p: [0, 3.426, -4.239] },
      { n: 'ember', i: 5, p: [0, 1.143, -4.065] },
      { n: 'laras_boom_ki', i: 3, p: [-0.225, 1.126, -0.648] },
      { n: 'batang_boom_ki', i: 4, p: [-0.225, 2.89, -1.37] },
      { n: 'laras_boom_ka', i: 3, p: [0.29, 1.126, -0.648] },
      { n: 'batang_boom_ka', i: 4, p: [0.29, 2.89, -1.37] },
      { n: 'laras_stik', i: 4, p: [0.024, 3.361, -2.091] },
      { n: 'batang_stik', i: 5, p: [0.024, 4.196, -4.726] },
      { n: 'laras_ember', i: 5, p: [0.024, 3.004, -4.813] },
      { n: 'batang_ember', i: 6, p: [0.024, 0.978, -4.322] },
      { n: 'operator', i: 3, p: [-0.65, 1.475, -0.18] }
    ],
    piston: [
      { laras: 7, batang: 8, a: [3, -0.225, 1.126, -0.648], b: [4, -0.225, 2.89, -1.37] },
      { laras: 9, batang: 10, a: [3, 0.29, 1.126, -0.648], b: [4, 0.29, 2.89, -1.37] },
      { laras: 11, batang: 12, a: [4, 0.024, 3.361, -2.091], b: [5, 0.024, 4.196, -4.726] },
      { laras: 13, batang: 14, a: [5, 0.024, 3.004, -4.813], b: [6, 0.024, 0.978, -4.322] }
    ],
    pose: { boom: 0.3, stik: -0.63, ember: -0.12 }
  }
};

const MAX_BONES = 16;

const HEAVY_VERT = /* glsl */ `
precision highp float;
uniform mat4 projectionMatrix;
uniform mat4 viewMatrix;
uniform mat4 modelMatrix;
in vec3 position;
in vec2 uv;
in vec4 aG;
uniform mat4 uTulang[${MAX_BONES}];
uniform float uFase[${MAX_BONES}];
uniform float uMata0;
out vec2 vU;
out float vD;

void main() {
  int w = int(aG.w + 0.5);
  int b = w & 31;
  vec4 q = viewMatrix * modelMatrix * uTulang[b] * vec4(position * 0.001 + aG.xyz * (0.0001 * uFase[b]), 1.0);
  vU = uv;
  vD = length(q.xyz);
  gl_Position = projectionMatrix * q;
  if (uMata0 > 0.5 && w > 31) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
}
`;

const HEAVY_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uT;
uniform vec2 uCahaya;
uniform vec3 uFogColor;
in vec2 vU;
in float vD;
out vec4 fragColor;

void main() {
  vec4 t = texture(uT, vU);
  vec3 c = t.rgb * uCahaya.x;
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.18);
  float fog = 1.0 - exp(-0.0022 * 0.0022 * vD * vD);
  c = mix(c, uFogColor, clamp(fog, 0.0, 0.85));
  fragColor = vec4(c, 1.0);
}
`;

const binGeoCache = new Map();

function loadRiggedBinGeometry(binPath) {
  if (binGeoCache.has(binPath)) return binGeoCache.get(binPath);
  const promise = fetch(binPath)
    .then((r) => r.arrayBuffer())
    .then((buf) => {
      const hdr = new Uint32Array(buf, 0, 5);
      if (hdr[0] !== 1263092046 || hdr[1] !== 2) throw new Error('Invalid .bin mesh: ' + binPath);
      const [, , vertCount, idxCount, morphCount] = hdr;
      let off = 20;
      const rawPos = new Int16Array(buf, off, vertCount * 3);
      off += vertCount * 6;
      const rawUv = new Uint16Array(buf, off, vertCount * 2);
      off += vertCount * 4;
      const rawMorph = new Int16Array(buf, off, morphCount * 3);
      off += morphCount * 6;
      const rawBone = new Uint8Array(buf, off, vertCount);
      off += vertCount;
      const rawInterior = new Uint8Array(buf, off, vertCount);
      off += vertCount;
      const rawIdx = new Uint16Array(buf, off, idxCount);

      const pos = new Float32Array(vertCount * 3);
      const aG = new Float32Array(vertCount * 4);
      const uv = new Float32Array(vertCount * 2);

      for (let i = 0; i < vertCount; i++) {
        pos[i * 3] = rawPos[i * 3];
        pos[i * 3 + 1] = rawPos[i * 3 + 1];
        pos[i * 3 + 2] = rawPos[i * 3 + 2];
        if (i < morphCount) {
          aG[i * 4] = rawMorph[i * 3];
          aG[i * 4 + 1] = rawMorph[i * 3 + 1];
          aG[i * 4 + 2] = rawMorph[i * 3 + 2];
        }
        aG[i * 4 + 3] = rawBone[i] + 32 * rawInterior[i];
        uv[i * 2] = rawUv[i * 2] / 65535;
        uv[i * 2 + 1] = rawUv[i * 2 + 1] / 65535;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('aG', new THREE.BufferAttribute(aG, 4));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(new THREE.BufferAttribute(rawIdx.slice(), 1));
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
      return geo;
    });
  binGeoCache.set(binPath, promise);
  return promise;
}

const tmpMat = new THREE.Matrix4();
const tmpInv = new THREE.Matrix4();
const tmpV1 = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
const tmpV3 = new THREE.Vector3();
const tmpQuat = new THREE.Quaternion();
const loader = new THREE.TextureLoader();

export function createHeavyRigGroup(bikeDef) {
  const jenis = bikeDef.heavy || 'box';
  const def = HEAVY_DEFS[jenis] || HEAVY_DEFS.box;
  const group = new THREE.Group();

  const tex = loader.load(bikeDef.binTex);
  tex.flipY = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;

  const matrices = Array.from({ length: MAX_BONES }, () => new THREE.Matrix4());
  const fase = new Float32Array(MAX_BONES);
  const rots = def.tulang.map(() => [0, 0, 0]);
  const pivots = def.tulang.map((t) => new THREE.Vector3(...t.p));
  const pistons = def.piston.map((p) => ({
    ...p,
    a0: new THREE.Vector3(p.a[1], p.a[2], p.a[3]),
    b0: new THREE.Vector3(p.b[1], p.b[2], p.b[3])
  }));

  const uniforms = {
    uT: { value: tex },
    uTulang: { value: matrices },
    uFase: { value: fase },
    uMata0: { value: 0 },
    uCahaya: { value: new THREE.Vector2(1.05, 1) },
    uFogColor: { value: new THREE.Color('#bba5a3') }
  };

  const mat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: HEAVY_VERT,
    fragmentShader: HEAVY_FRAG,
    uniforms,
    side: THREE.DoubleSide
  });

  const holder = new THREE.Group();
  group.add(holder);

  const state = {
    putar: 0,
    lift: 0,
    vLift: 0,
    angguk: 0,
    vAngguk: 0,
    guling: 0,
    prevV: 0,
    aH: 0
  };

  loadRiggedBinGeometry(bikeDef.binPath)
    .then((geo) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      holder.add(mesh);
    })
    .catch(() => {});

  const updateRig = (dt, info) => {
    const dtC = Math.min(dt, 0.05);
    const spd = info.speed || 0;
    const tSec = info.time || 0;
    const radWheel = def.jari || (def.rantai ? def.rantai.jari : 0.35);
    state.putar = (state.putar + (spd * dtC) / radWheel) % 6.2831853;

    const rawAcc = dtC > 0 ? clamp((spd - state.prevV) / dtC, -9, 6) : 0;
    state.prevV = spd;
    state.aH += (rawAcc - state.aH) * Math.min(1, dtC * 8);

    const moveFactor = smoothstep(0.2, 6, Math.abs(spd));
    const vibAmp = jenis === 'box' ? 0.0012 * moveFactor : 0.0022 + 0.0035 * moveFactor;
    state.vAngguk += ((state.aH * 0.0075 - (info.shake || 0) * 0.02 - state.angguk) * 90 - state.vAngguk * 9) * dtC;
    state.angguk += state.vAngguk * dtC;
    state.guling += ((info.lean || 0) - state.guling) * Math.min(1, dtC * 6);
    const vib = Math.sin(tSec * 41) * vibAmp + Math.sin(tSec * 27 + 1) * vibAmp * 0.7;

    for (const r of rots) r[0] = r[1] = r[2] = 0;

    if (jenis === 'box') {
      rots[1][0] = state.angguk + vib;
      rots[1][2] = state.guling * 1.5 + Math.sin(tSec * 19) * vibAmp * 1.2;
      const steerRad = clamp((info.steer || 0) * 0.42, -0.5, 0.5);
      rots[2][0] = rots[3][0] = rots[4][0] = -state.putar;
      rots[2][1] = rots[3][1] = -steerRad;
    } else {
      const pitch = def.rantai.jarak;
      const halfTrack = def.l * 0.38;
      const yawRate = (info.steer || 0) * 0.9;
      fase[1] = (((fase[1] + ((spd + yawRate * halfTrack) * dtC) / pitch) % 1) + 1) % 1;
      fase[2] = (((fase[2] + ((spd - yawRate * halfTrack) * dtC) / pitch) % 1) + 1) % 1;
      rots[0][0] = state.angguk * 0.6 + vib;
      rots[0][2] = state.guling * 0.5 + Math.sin(tSec * 23) * vibAmp;

      if (jenis === 'dozer') {
        const targetLift = 0.05 + 0.025 * Math.sin(tSec * 1.7) + 0.12 * clamp(info.pushLoad || 0, 0, 1) + (info.shake || 0) * 0.05;
        state.vLift += ((targetLift - state.lift) * 120 - state.vLift * 15) * dtC;
        state.lift += state.vLift * dtC;
        rots[3][0] = state.lift;
        rots[8][0] = Math.sin(tSec * 21) * vibAmp * 3;
        rots[9][0] = -state.putar;
        rots[10][2] = -state.guling * 2 + Math.sin(tSec * 11) * vibAmp * 3;
        rots[10][0] = -state.angguk * 1.4;
      } else {
        // Excavator: exact resting pose + live 1.15s swing animation when Space/H pressed!
        const pose = def.pose;
        const swT = info.swingTime != null ? info.swingTime : 9;
        const swSide = info.swingSide || 1;
        const liftCurve = smoothstep(0, 0.2, swT) * (1 - smoothstep(0.55, 1.12, swT));
        const yawCurve =
          swT < 0.2
            ? -0.5 * smoothstep(0, 0.2, swT)
            : swT < 0.52
              ? lerp(-0.5, 0.9, smoothstep(0.2, 0.52, swT))
              : 0.9 * (1 - smoothstep(0.52, 1.15, swT));
        rots[3][1] = -(swSide * yawCurve + 0.035 * Math.sin(tSec * 0.8));
        rots[4][0] = pose.boom - 0.4 * liftCurve + 0.012 * Math.sin(tSec * 2.1);
        rots[5][0] = pose.stik + 0.72 * liftCurve + 0.02 * Math.sin(tSec * 1.6);
        rots[6][0] = pose.ember - 0.25 * liftCurve;
        rots[15][0] = -state.angguk * 1.4;
      }
    }

    // Compose hierarchical bone transforms
    def.tulang.forEach((bone, idx) => {
      const piv = pivots[idx];
      const r = rots[idx];
      const M = matrices[idx];
      M.makeTranslation(piv.x, piv.y, piv.z);
      if (r[1]) M.multiply(tmpMat.makeRotationY(r[1]));
      if (r[2]) M.multiply(tmpMat.makeRotationZ(r[2]));
      if (r[0]) M.multiply(tmpMat.makeRotationX(r[0]));
      M.multiply(tmpMat.makeTranslation(-piv.x, -piv.y, -piv.z));
      if (bone.i >= 0) M.premultiply(matrices[bone.i]);
    });

    // Solve hydraulic pistons IK (dozer blade + excavator boom/stick/bucket cylinders!)
    for (const pis of pistons) {
      const Mparent = matrices[pis.a[0]];
      tmpInv.copy(Mparent).invert();
      tmpV1.copy(pis.b0).applyMatrix4(matrices[pis.b[0]]).applyMatrix4(tmpInv);
      tmpV2.copy(pis.b0).sub(pis.a0).normalize();
      tmpV3.copy(tmpV1).sub(pis.a0).normalize();
      tmpQuat.setFromUnitVectors(tmpV2, tmpV3);
      tmpMat.makeRotationFromQuaternion(tmpQuat);
      matrices[pis.laras]
        .makeTranslation(pis.a0.x, pis.a0.y, pis.a0.z)
        .multiply(tmpMat)
        .multiply(tmpInv.makeTranslation(-pis.a0.x, -pis.a0.y, -pis.a0.z))
        .premultiply(Mparent);
      matrices[pis.batang]
        .makeTranslation(tmpV1.x, tmpV1.y, tmpV1.z)
        .multiply(tmpMat)
        .multiply(tmpInv.makeTranslation(-pis.b0.x, -pis.b0.y, -pis.b0.z))
        .premultiply(Mparent);
    }

    uniforms.uMata0.value = info.isFpv ? 1 : 0;
    uniforms.uCahaya.value.x = info.light ?? 1.05;
    if (info.fogColor) uniforms.uFogColor.value.set(info.fogColor);
  };

  // Apply initial pose immediately so excavator isn't in T-pose on frame 0
  updateRig(0.016, { speed: 0, time: 0, isFpv: false });

  group.userData.riderGroup = holder;
  group.userData.updateRig = updateRig;
  group.userData.isHeavyRig = true;
  group.userData.heavyType = jenis;
  group.userData.setPose = () => {};
  return group;
}
