import * as THREE from 'three';
import { RoadSpline } from './road.js';
import { createRoadSignTexture, createLedBannerTexture } from './textures.js';
import { createGlossyAsphaltMaterial } from './road-shader.js';
import { CAR_MESHES } from './car-meshes-data.js';
import { PLAYER_ATLASES, PEDESTRIAN_KAGET } from './full-garage-data.js';
import { createHeavyRigGroup } from './heavy-rig.js';
import { getRightExits, rightExitCenterX, RIGHT_EXIT_HALF_W } from './traffic-engine.js';

// All 10 flora & tree sprites from pohon.webp (extracted from game.js) for rich non-repetitive greenery
const TREE_SPRITES = [
  { name: 'trembesi', x: 4, y: 4, w: 996, h: 868, m: 10.5 },
  { name: 'mahoni', x: 1009, y: 4, w: 646, h: 710, m: 8.8 },
  { name: 'ketapang', x: 1009, y: 723, w: 714, h: 698, m: 8.2 },
  { name: 'glodokan', x: 1732, y: 4, w: 220, h: 695, m: 7.8 },
  { name: 'palem', x: 4, y: 881, w: 441, h: 681, m: 7.4 },
  { name: 'bambu', x: 454, y: 881, w: 411, h: 483, m: 5.2 },
  { name: 'pisang', x: 454, y: 1373, w: 405, h: 368, m: 3.3 }
];

const PARK_SHRUBS = [
  { name: 'pucuk_merah', x: 880, y: 1744, w: 682, h: 203, m: 1.35 },
  { name: 'bugenvil', x: 1613, y: 1430, w: 321, h: 272, m: 1.75 },
  { name: 'sulur', x: 880, y: 1430, w: 712, h: 305, m: 1.55 },
  { name: 'pisang', x: 454, y: 1373, w: 405, h: 368, m: 2.9 },
  { name: 'bambu', x: 454, y: 881, w: 411, h: 483, m: 4.5 }
];

function hash01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const PROP_SPRITES = [
  { name: 'pecel_lele', x: 4, y: 4, w: 803, h: 535, m: 2.9 },
  { name: 'nasi_goreng', x: 816, y: 529, w: 474, h: 477, m: 2.2 },
  { name: 'es_teh', x: 1333, y: 4, w: 529, h: 488, m: 2.2 },
  { name: 'starling', x: 825, y: 1015, w: 486, h: 380, m: 1.8 },
  { name: 'kios_pulsa', x: 358, y: 1015, w: 458, h: 484, m: 2.4 },
  { name: 'kelapa_muda', x: 1333, y: 501, w: 449, h: 521, m: 2.3 },
  { name: 'motor_parkir', x: 347, y: 1508, w: 435, h: 267, m: 1.2 },
  { name: 'pangkalan', x: 816, y: 4, w: 508, h: 516, m: 2.5 }
];

const LANDMARK_SPRITES = [
  { name: 'gereja', frac: 0.16, x: 4, y: 4, w: 879, h: 788, m: 15.0 },
  { name: 'halte', frac: 0.22, x: 892, y: 793, w: 980, h: 735, m: 3.6 },
  { name: 'spbu', frac: 0.45, x: 4, y: 801, w: 870, h: 558, m: 6.5 },
  { name: 'masjid', frac: 0.66, x: 892, y: 4, w: 886, h: 780, m: 17.0 },
  { name: 'halte2', frac: 0.78, x: 892, y: 793, w: 980, h: 735, m: 3.6 }
];

// Exact distant Jakarta skyline tower rects from menara.webp in game.js
const SKYLINE_TOWERS = [
  { name: 'apt_putih', x: 572, y: 6, w: 244, h: 612, m: 82 },
  { name: 'apartemen', x: 822, y: 6, w: 223, h: 608, m: 92 },
  { name: 'kaca_biru', x: 1051, y: 6, w: 261, h: 604, m: 86 },
  { name: 'kantor_putih', x: 1318, y: 6, w: 317, h: 590, m: 88 },
  { name: 'hotel_putih', x: 1641, y: 6, w: 243, h: 574, m: 90 },
  { name: 'grand', x: 1641, y: 586, w: 230, h: 546, m: 84 },
  { name: 'kantor_90an', x: 1318, y: 602, w: 289, h: 535, m: 78 }
];

// Exact oncoming motorcycle rects from npcdepan.webp (2048x1024) in game.js
const NPC_DEPAN_SPRITES = [
  { name: 'd_ojol', x: 821, y: 4, w: 252, h: 499, m: 1.71 },
  { name: 'd_hoodie', x: 4, y: 4, w: 264, h: 499, m: 1.71 },
  { name: 'd_hijab', x: 1082, y: 509, w: 228, h: 496, m: 1.70 },
  { name: 'd_sport', x: 277, y: 4, w: 263, h: 499, m: 1.71 },
  { name: 'd_nmax', x: 549, y: 4, w: 263, h: 499, m: 1.71 },
  { name: 'd_kurir', x: 1082, y: 4, w: 267, h: 496, m: 1.70 },
  { name: 'd_putih', x: 1358, y: 4, w: 266, h: 496, m: 1.70 },
  { name: 'd_batik', x: 1633, y: 4, w: 250, h: 496, m: 1.70 }
];

// Exact Indonesian roadside pole signs from rambu.webp (2048x2048) in game.js
const ROADSIDE_SIGNS = [
  { name: 'dilarang_parkir', x: 1436, y: 1477, w: 168, h: 168, m: 0.72 },
  { name: 'dilarang_stop', x: 1612, y: 1477, w: 168, h: 168, m: 0.72 },
  { name: 'batas_60', x: 1844, y: 1078, w: 168, h: 168, m: 0.72 },
  { name: 'halte_sign', x: 308, y: 1055, w: 168, h: 220, m: 0.9 },
  { name: 'zebra_sign', x: 1788, y: 1606, w: 168, h: 168, m: 0.72 },
  { name: 'hati_anak', x: 4, y: 1078, w: 204, h: 204, m: 0.85 },
  { name: 'dilarang_motor', x: 1260, y: 1477, w: 168, h: 168, m: 0.72 }
];
const SIGN_TOL_MASUK = { x: 4, y: 823, w: 296, h: 247, m: 2.2 };
const NPC_BIKE_SPRITES = [
  { name: 'boncengan', x: 484, y: 515, w: 286, h: 499, m: 1.71 },
  { name: 'sekeluarga', x: 1508, y: 4, w: 302, h: 499, m: 1.71 },
  { name: 'anak_sekolah', x: 1122, y: 512, w: 296, h: 499, m: 1.71 },
  { name: 'galon', x: 1427, y: 512, w: 291, h: 499, m: 1.71 },
  { name: 'hoodie', x: 1616, y: 1525, w: 279, h: 493, m: 1.69 },
  { name: 'flanel_biru', x: 1325, y: 1525, w: 282, h: 493, m: 1.69 },
  { name: 'menara_kardus', x: 1325, y: 1020, w: 293, h: 496, m: 1.70 },
  { name: 'kaos_putih', x: 1627, y: 1020, w: 281, h: 496, m: 1.70 },
  { name: 'ojol_cewek', x: 276, y: 1528, w: 248, h: 487, m: 1.67 },
  { name: 'hijab_krem', x: 4, y: 1525, w: 263, h: 487, m: 1.67 },
  { name: 'flanel_sport', x: 4, y: 518, w: 275, h: 499, m: 1.71 },
  { name: 'kurir_oranye', x: 779, y: 515, w: 277, h: 499, m: 1.71 },
  { name: 'balon', x: 820, y: 4, w: 293, h: 502, m: 1.72 }
];

// Curated facade sequence mirroring TB Simatupang starting at Lebak Bulus (long concrete wall -> showroom -> ruko -> office towers -> Citos)
const SIMATUPANG_FACADE_CYCLE = [
  { key: 'tembok_tol', h: 3.6, w: 22, d: 2.5 },
  { key: 'tembok_tol', h: 3.6, w: 22, d: 2.5 },
  { key: 'showroom', h: 8, w: 18, d: 10 },
  { key: 'ruko_a', h: 5.2, w: 16, d: 9 },
  { key: 'ruko_b', h: 5.2, w: 16, d: 9 },
  { key: 'mural', h: 3.6, w: 22, d: 3 },
  { key: 'lobi', h: 9, w: 20, d: 14, tower: 'kantor_a', towerH: 52 },
  { key: 'ruko_c', h: 4.8, w: 16, d: 9 },
  { key: 'sekolah', h: 6.0, w: 22, d: 11 },
  { key: 'seng', h: 3.4, w: 18, d: 2 },
  { key: 'lobi', h: 8.5, w: 20, d: 14, tower: 'kantor_b', towerH: 42 },
  { key: 'ruko_d', h: 5.0, w: 16, d: 9 },
  { key: 'citos', h: 10.5, w: 32, d: 18 },
  { key: 'lobi', h: 9.0, w: 20, d: 14, tower: 'apartemen', towerH: 56 },
  { key: 'tembok_batu', h: 3.4, w: 20, d: 3 },
  { key: 'kampung_a', h: 4.0, w: 14, d: 8 },
  { key: 'kampung_b', h: 4.0, w: 14, d: 8 }
];

// All 26 unique Indonesian sidewalk pedestrians & characters from orang.webp (extracted from game.js)
const PEDESTRIAN_SPRITES = [
  { name: 'hijab_kantor', x: 933, y: 976, w: 164, h: 452, m: 1.62 },
  { name: 'kaos_hitam', x: 1864, y: 4, w: 162, h: 480, m: 1.72 },
  { name: 'batik_peci', x: 1076, y: 4, w: 203, h: 480, m: 1.72 },
  { name: 'siswi', x: 255, y: 1427, w: 174, h: 438, m: 1.56 },
  { name: 'b_ransel', x: 1288, y: 4, w: 190, h: 480, m: 1.72 },
  { name: 'b_kerudung', x: 1772, y: 976, w: 159, h: 446, m: 1.60 },
  { name: 'b_pekerja', x: 1487, y: 4, w: 187, h: 480, m: 1.72 },
  { name: 'b_belanja', x: 1368, y: 976, w: 200, h: 446, m: 1.60 },
  { name: 'polisi', x: 483, y: 4, w: 201, h: 486, m: 1.73 },
  { name: 'ppsu', x: 260, y: 499, w: 236, h: 469, m: 1.68 },
  { name: 'pak_ogah', x: 1076, y: 493, w: 245, h: 474, m: 1.70 },
  { name: 'parkir', x: 876, y: 496, w: 167, h: 466, m: 1.67 },
  { name: 'asongan', x: 1806, y: 493, w: 220, h: 474, m: 1.70 },
  { name: 'manusia_silver', x: 693, y: 4, w: 174, h: 486, m: 1.73 },
  { name: 'satpam', x: 876, y: 4, w: 191, h: 483, m: 1.72 },
  { name: 'pekerja_bendera', x: 4, y: 4, w: 247, h: 502, m: 1.79 },
  { name: 'kakek', x: 1106, y: 1431, w: 261, h: 410, m: 1.48 },
  { name: 'ibu_sapu', x: 4, y: 1427, w: 242, h: 438, m: 1.58 },
  { name: 'bocah', x: 1672, y: 1431, w: 243, h: 385, m: 1.38 },
  { name: 'ibu_keranjang', x: 4, y: 515, w: 218, h: 458, m: 1.64 },
  { name: 'gitaris', x: 1376, y: 1431, w: 287, h: 390, m: 1.40 },
  { name: 'bakso', x: 505, y: 499, w: 263, h: 458, m: 1.64 },
  { name: 'hansip', x: 1683, y: 4, w: 172, h: 480, m: 1.72 },
  { name: 'nenek', x: 438, y: 1433, w: 315, h: 368, m: 1.32 },
  { name: 'ayam', x: 762, y: 1437, w: 331, h: 251, m: 0.45 },
  { name: 'kucing', x: 762, y: 1697, w: 250, h: 251, m: 0.45 }
];

// Park hedge & parked-bike rects for the grassy strip under the JORR toll on the right
const HEDGE_PUCUK_MERAH = { x: 880, y: 1744, w: 682, h: 203, m: 1.35 };
const HEDGE_BUGENVIL = { x: 1613, y: 1430, w: 321, h: 272, m: 1.75 };
const PARKED_MOTOR_PROP = { x: 347, y: 1508, w: 435, h: 267, m: 1.25 };

function applyAtlasUV(geometry, atlasW, atlasH, rect) {
  const u0 = rect.x / atlasW;
  const u1 = (rect.x + rect.w) / atlasW;
  const vTop = 1 - rect.y / atlasH;
  const vBot = 1 - (rect.y + rect.h) / atlasH;
  const uv = geometry.attributes.uv;
  uv.setXY(0, u0, vTop);
  uv.setXY(1, u1, vTop);
  uv.setXY(2, u0, vBot);
  uv.setXY(3, u1, vBot);
  uv.needsUpdate = true;
}

function createAtlasBillboard(tex, atlasW, atlasH, rect) {
  const geo = new THREE.PlaneGeometry(1, 1);
  applyAtlasUV(geo, atlasW, atlasH, rect);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.12,
    side: THREE.DoubleSide
  });
  const h = rect.m;
  const w = h * (rect.w / rect.h);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(w, h, 1);
  mesh.position.y = h * 0.5;
  return mesh;
}

function buildRibbonGeometry(spline, startS, endS, step, offsetFn, uvScaleU = 1, uvScaleV = 0.12) {
  const positions = [];
  const uvs = [];
  const indices = [];

  let row = 0;
  for (let s = startS; s <= endS + 0.01; s += step) {
    const sClamped = Math.min(s, endS);
    const { left, right, yOffset = 0 } = offsetFn(sClamped);
    const pL = spline.pointAt(sClamped, left);
    const pR = spline.pointAt(sClamped, right);

    positions.push(pL.x, pL.y + yOffset, pL.z);
    positions.push(pR.x, pR.y + yOffset, pR.z);

    const v = sClamped * uvScaleV;
    uvs.push(0, v, uvScaleU, v);

    if (row > 0) {
      const a = (row - 1) * 2;
      const b = a + 1;
      const c = row * 2;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
    row++;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Extrudes a solid vertical wall ribbon (e.g. elevated JORR girder side face or flyover parapet)
function buildVerticalWallRibbon(spline, startS, endS, step, lateralFn, yBottomFn, yTopFn, uvScaleV = 0.08) {
  const positions = [];
  const uvs = [];
  const indices = [];

  let row = 0;
  for (let s = startS; s <= endS + 0.01; s += step) {
    const sc = Math.min(s, endS);
    const lat = lateralFn(sc);
    const p = spline.pointAt(sc, lat);
    const yb = yBottomFn(sc, p.y);
    const yt = yTopFn(sc, p.y);

    positions.push(p.x, yb, p.z);
    positions.push(p.x, yt, p.z);

    const u = sc * uvScaleV;
    uvs.push(u, 0, u, 1);

    if (row > 0) {
      const a = (row - 1) * 2;
      const b = a + 1;
      const c = row * 2;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
    row++;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Builds a thick 3D solid concrete bridge parapet / jersey barrier (inner wall + thick top cap + outer wall)
function buildSolidBarrierGroup(spline, startS, endS, step, innerLatFn, thickness, yBottomFn, yTopFn, mat) {
  const grp = new THREE.Group();
  const outerLatFn = (s) => innerLatFn(s) + thickness;
  const innerWall = buildVerticalWallRibbon(spline, startS, endS, step, innerLatFn, yBottomFn, yTopFn, 0.14);
  const outerWall = buildVerticalWallRibbon(spline, startS, endS, step, outerLatFn, yBottomFn, yTopFn, 0.14);
  const topCap = buildRibbonGeometry(
    spline,
    startS,
    endS,
    step,
    (s) => {
      const a = innerLatFn(s);
      const b = outerLatFn(s);
      const pY = spline.elevationAt(s);
      return { left: Math.min(a, b), right: Math.max(a, b), yOffset: yTopFn(s, pY) - pY };
    },
    0.4,
    0.14
  );
  grp.add(
    new THREE.Mesh(innerWall, mat),
    new THREE.Mesh(outerWall, mat),
    new THREE.Mesh(topCap, mat)
  );
  return grp;
}

function isNearBranchOpening(s, branches, pad = 20) {
  for (const br of branches) {
    if (Math.abs(s - br.branchAtS) < pad || Math.abs(s - br.rejoinAtS) < pad) return true;
  }
  return false;
}

export function buildWorld(scene, spline, route, textures) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // Pre-build all 4 real 3D branch splines FIRST so main-road buildings/towers NEVER overlap any branch road!
  const branchSplines = new Map();
  for (const br of route.branches) {
    if (!br.waypoints || br.waypoints.length < 2) continue;
    const worldPoly = br.waypoints.map(([frac, lat]) => {
      const mp = spline.pointAt(route.finishS * frac, lat);
      return { x: mp.x, z: mp.z, bridge: 0, lanes: 1 };
    });
    const bSpline = new RoadSpline({
      id: br.id,
      name: br.leftTitle,
      polyline: worldPoly,
      elevation: [[0, 0], [1000, 0]],
      width: [[0, br.width], [1000, br.width]],
      sidewalk: [[0, 0], [1000, 0]]
    }, 2);
    const ox = worldPoly[0].x;
    const oz = worldPoly[0].z;
    for (let i = 0; i < bSpline.count; i++) {
      bSpline.px[i] += ox;
      bSpline.pz[i] += oz;
    }
    branchSplines.set(br.id, bSpline);
  }

  // Footprint-aware OBB clearance test against ALL branch splines (tests center + 4 corners + 4 edge midpoints!)
  function isFootprintNearAnyBranch(wx, wz, heading, halfLat, halfLong, margin = 2.6, ignoreBranchId = null) {
    const ch = Math.cos(heading);
    const sh = Math.sin(heading);
    const pts = [
      [0, 0],
      [-halfLat, -halfLong], [halfLat, -halfLong],
      [-halfLat, halfLong], [halfLat, halfLong],
      [-halfLat, 0], [halfLat, 0],
      [0, -halfLong], [0, halfLong]
    ];
    for (const [brId, bsp] of branchSplines.entries()) {
      if (brId === ignoreBranchId) continue;
      const brDef = route.branches.find((b) => b.id === brId);
      const pad = (brDef ? brDef.width * 0.5 : 2.8) + margin;
      const padSq = pad * pad;
      for (const [lx, lz] of pts) {
        const px = wx + ch * lx - sh * lz;
        const pz = wz + sh * lx + ch * lz;
        for (let i = 0; i < bsp.count; i++) {
          const dx = bsp.px[i] - px;
          const dz = bsp.pz[i] - pz;
          if (dx * dx + dz * dz < padSq) return true;
        }
      }
    }
    return false;
  }

  // Footprint-aware clearance test against the main road corridor so branch buildings NEVER intrude onto the main road!
  function isFootprintNearMainRoad(wx, wz, heading, halfLat, halfLong, extraPad = 2.6) {
    const ch = Math.cos(heading);
    const sh = Math.sin(heading);
    const pts = [
      [0, 0],
      [-halfLat, -halfLong], [halfLat, -halfLong],
      [-halfLat, halfLong], [halfLat, halfLong]
    ];
    for (const [lx, lz] of pts) {
      const px = wx + ch * lx - sh * lz;
      const pz = wz + sh * lx + ch * lz;
      for (let i = 0; i < spline.count; i += 2) {
        const s = i * spline.step;
        const rw = spline.widthAt(s);
        const cx = spline.px[i] + Math.cos(spline.heading[i]) * (rw * 0.5);
        const cz = spline.pz[i] + Math.sin(spline.heading[i]) * (rw * 0.5);
        const rad = rw * 0.5 + spline.sidewalkAt(s) + extraPad;
        const dx = cx - px;
        const dz = cz - pz;
        if (dx * dx + dz * dz < rad * rad) return true;
      }
    }
    return false;
  }

  function isNearAnyBranch(wx, wz, pad = 13) {
    return isFootprintNearAnyBranch(wx, wz, 0, Math.max(0, pad - 3), Math.max(0, pad - 3), 3.0);
  }

  // Per-city authentic sky texture and atmospheric dusk fog color from game.js!
  const fogHex = route.fogColor || '#bba5a3';
  scene.background = new THREE.Color(fogHex);
  scene.fog = new THREE.FogExp2(fogHex, 0.0023);

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(360, 24, 16),
    new THREE.MeshBasicMaterial({ map: textures.getSkyTexture(route.skyFile), side: THREE.BackSide, fog: false })
  );
  scene.add(skyDome);

  const hemi = new THREE.HemisphereLight('#fff2e6', '#8d8782', 1.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#ffd9b8', 1.65);
  sun.position.set(-70, 95, -45);
  scene.add(sun);

  // Main asphalt ribbon using ported glossy GLSL shader (dual-scale rotated aspal.webp, wheel tracks, oil sheen, dusk Fresnel, 5m flyover concrete joints, crisp lane markings!)
  const roadGeo = buildRibbonGeometry(
    spline,
    0,
    route.endS,
    2,
    (s) => ({ left: 0, right: spline.widthAt(s), yOffset: 0 }),
    1,
    0.11
  );
  const glossyRoadMat = createGlossyAsphaltMaterial(textures.asphalt, textures.concrete, fogHex);
  worldGroup.add(new THREE.Mesh(roadGeo, glossyRoadMat));

  // Standard asphalt material for branch detours
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    roughness: 0.72,
    metalness: 0.14
  });

  // Helper: smooth drop factor at branch entry/exit mouths (`bukaan`) so branches connect flush with main asphalt!
  function branchMouthOpen(s) {
    for (const br of route.branches) {
      if (Math.abs(s - br.branchAtS) < 12 || Math.abs(s - br.rejoinAtS) < 12) return true;
    }
    return false;
  }

  // Right-exit ramps (Pintu Tol & Simpang Kanan) shared 1:1 with TrafficEngine `b.lepas`!
  const rightExits = getRightExits(route);
  function isRightCurbOpen(s) {
    for (const rx of rightExits) {
      if (s >= rx.startS - 1 && s <= rx.exitS + 22) return true;
    }
    return false;
  }
  function isNearRightExit(s, lat, marginS = 4, marginLat = 2.4) {
    for (const rx of rightExits) {
      if (s >= rx.startS - marginS && s <= rx.endS + marginS) {
        if (lat == null) return true;
        const cx = rightExitCenterX(s, rx.exitS);
        if (Math.abs(lat - cx) < RIGHT_EXIT_HALF_W + marginLat) return true;
      }
    }
    return false;
  }

  // Left sidewalk ribbon (real paving.webp) + classic black-and-white curbs on BOTH sides (drops flush at branch mouths!)
  const sidewalkGeo = buildRibbonGeometry(
    spline,
    0,
    route.endS,
    2,
    (s) => {
      const sw = spline.sidewalkAt(s);
      const open = branchMouthOpen(s);
      return { left: -Math.max(sw, 0.2), right: -0.25, yOffset: sw > 0.2 ? (open ? 0.01 : 0.20) : -0.2 };
    },
    1.2,
    0.28
  );
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    roughness: 0.88
  });
  worldGroup.add(new THREE.Mesh(sidewalkGeo, sidewalkMat));

  const curbMat = new THREE.MeshStandardMaterial({ map: textures.curb, roughness: 0.85 });
  const leftCurbGeo = buildRibbonGeometry(
    spline,
    0,
    route.endS,
    2,
    (s) => ({ left: -0.28, right: 0.04, yOffset: spline.sidewalkAt(s) > 0.2 ? (branchMouthOpen(s) ? 0.01 : 0.20) : 0.04 }),
    1,
    0.35
  );
  const rightCurbGeo = buildRibbonGeometry(
    spline,
    0,
    route.endS,
    2,
    (s) => {
      const w = spline.widthAt(s);
      return { left: w - 0.04, right: w + 0.34, yOffset: isRightCurbOpen(s) ? -0.04 : 0.20 };
    },
    1,
    0.35
  );
  worldGroup.add(new THREE.Mesh(leftCurbGeo, curbMat));
  worldGroup.add(new THREE.Mesh(rightCurbGeo, curbMat));

  // Right-side sidewalk for two-sided city corridors (Bandung, Surabaya, Medan) — drops flush at right exits!
  if ((route.rightStructures || []).length === 0) {
    const rightSwGeo = buildRibbonGeometry(
      spline,
      0,
      route.endS,
      2,
      (s) => {
        const w = spline.widthAt(s);
        return { left: w + 0.3, right: w + 3.2, yOffset: isRightCurbOpen(s) ? -0.04 : 0.20 };
      },
      1.2,
      0.28
    );
    worldGroup.add(new THREE.Mesh(rightSwGeo, sidewalkMat));
  }

  // Paved 3D Right-Exit Asphalt Ramps + Curbs + Toll Entrance Portals matching TrafficEngine `b.lepas`!
  const exitAsphaltMat = roadMat.clone();
  exitAsphaltMat.side = THREE.DoubleSide;
  const tollPortalBlueMat = new THREE.MeshStandardMaterial({ color: '#14559c', roughness: 0.45, metalness: 0.2 });
  const tollPortalTrimMat = new THREE.MeshStandardMaterial({ color: '#f3f4f6', roughness: 0.5 });
  const exitPoleMat = new THREE.MeshStandardMaterial({ color: '#8a929e', metalness: 0.45, roughness: 0.55 });
  for (const rx of rightExits) {
    const rampGeo = buildRibbonGeometry(
      spline,
      Math.max(0, rx.startS - 2),
      Math.min(route.endS, rx.endS),
      2,
      (s) => {
        const cx = rightExitCenterX(s, rx.exitS);
        // Stay grounded at y=0.018 even when main road next to it starts climbing a flyover (e.g. Simatupang s=1779!)
        return { left: cx - RIGHT_EXIT_HALF_W, right: cx + RIGHT_EXIT_HALF_W, yOffset: -spline.elevationAt(s) + 0.018 };
      },
      1,
      0.16
    );
    worldGroup.add(new THREE.Mesh(rampGeo, exitAsphaltMat));

    const rampCurbL = buildRibbonGeometry(
      spline,
      Math.min(route.endS, rx.exitS + 8),
      Math.min(route.endS, rx.endS),
      2,
      (s) => {
        const cx = rightExitCenterX(s, rx.exitS);
        const edge = cx - RIGHT_EXIT_HALF_W;
        const gOff = -spline.elevationAt(s);
        return { left: edge - 0.3, right: edge + 0.02, yOffset: gOff + (edge > spline.widthAt(s) + 0.2 ? 0.14 : -0.08) };
      },
      1,
      0.35
    );
    const rampCurbR = buildRibbonGeometry(
      spline,
      Math.min(route.endS, rx.startS + 4),
      Math.min(route.endS, rx.endS),
      2,
      (s) => {
        const cx = rightExitCenterX(s, rx.exitS);
        const edge = cx + RIGHT_EXIT_HALF_W;
        const gOff = -spline.elevationAt(s);
        return { left: edge - 0.02, right: edge + 0.32, yOffset: gOff + (edge > spline.widthAt(s) + 0.2 ? 0.14 : -0.08) };
      },
      1,
      0.35
    );
    worldGroup.add(new THREE.Mesh(rampCurbL, curbMat), new THREE.Mesh(rampCurbR, curbMat));

    if (rx.kind === 'tol') {
      const gateS = Math.min(route.endS - 4, rx.exitS + 30);
      const gateX = rightExitCenterX(gateS, rx.exitS);
      const gp = spline.pointAt(gateS, gateX);
      const gateGrp = new THREE.Group();
      const colL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.8, 0.45), exitPoleMat);
      colL.position.set(-RIGHT_EXIT_HALF_W - 0.15, 2.4, 0);
      const colR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.8, 0.45), exitPoleMat);
      colR.position.set(RIGHT_EXIT_HALF_W + 0.15, 2.4, 0);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(RIGHT_EXIT_HALF_W * 2 + 1.4, 0.9, 3.2), tollPortalBlueMat);
      roof.position.set(0, 4.9, 0);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(RIGHT_EXIT_HALF_W * 2 + 1.5, 0.18, 3.26), tollPortalTrimMat);
      trim.position.set(0, 4.46, 0);
      gateGrp.add(colL, colR, roof, trim);
      gateGrp.position.set(gp.x, 0.02, gp.z);
      gateGrp.rotation.y = -gp.heading;
      worldGroup.add(gateGrp);
    }
  }

  // Ground apron with real rumput.webp
  const groundGeo = buildRibbonGeometry(
    spline,
    0,
    route.endS,
    8,
    (s) => ({ left: -90, right: spline.widthAt(s) + 90, yOffset: -spline.elevationAt(s) - 0.14 }),
    8,
    0.12
  );
  const groundMat = new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 1.0 });
  worldGroup.add(new THREE.Mesh(groundGeo, groundMat));

  // Open right-side green fence + lush continuous pucuk merah/bugenvil hedge wall + parked bike clusters + layered park trees (Simatupang under-JORR only!)
  const concreteMat = new THREE.MeshStandardMaterial({ map: textures.concrete, roughness: 0.85 });
  const girderMat = new THREE.MeshStandardMaterial({ map: textures.facades.girder, roughness: 0.85 });
  const fenceMat = new THREE.MeshBasicMaterial({ map: textures.fence, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide });

  if ((route.rightStructures || []).length > 0) {
    for (let s = 8, idx = 0; s < route.endS - 10; s += 14, idx++) {
      if (spline.elevationAt(s) > 0.5) continue;
      if (isRightCurbOpen(s - 6) || isRightCurbOpen(s) || isRightCurbOpen(s + 6)) continue;
      const w = spline.widthAt(s);
      const p = spline.pointAt(s, w + 1.2);
      const fMesh = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.35), fenceMat);
      fMesh.position.set(p.x, p.y + 0.72, p.z);
      fMesh.rotation.y = -p.heading + Math.PI / 2;
      worldGroup.add(fMesh);
    }

    // Dense, continuous bush & hedge row right behind the green fence (opened cleanly at right exits!)
    for (let s = 6, bi = 0; s < route.endS - 10; s += 4.5, bi++) {
      if (spline.elevationAt(s) > 0.5) continue;
      const w = spline.widthAt(s);
      const r1 = hash01(bi * 5.3 + 2);
      const r2 = hash01(bi * 9.7 + 7);
      const sPos = s + (r1 - 0.5) * 1.2;
      const latPos = w + 1.55 + r2 * 0.55;
      if (isNearRightExit(sPos, latPos, 4, 2.5)) continue;
      const shrub = r1 < 0.65 ? PARK_SHRUBS[0] : PARK_SHRUBS[1 + Math.floor(r2 * (PARK_SHRUBS.length - 1))];
      const hp = spline.pointAt(sPos, latPos);
      const hedge = createAtlasBillboard(textures.pohonAtlas, 2048, 2048, shrub);
      const sc = 0.88 + r1 * 0.34;
      hedge.scale.multiplyScalar(sc);
      hedge.position.set(hp.x, hp.y + (shrub.m * sc) * 0.5, hp.z);
      hedge.rotation.y = -hp.heading + Math.PI / 2 + (r2 - 0.5) * 0.22;
      worldGroup.add(hedge);
    }

    // Parked commuter motorcycle clusters + layered park shade trees behind the hedge (opened cleanly at right exits!)
    for (let s = 12, pi = 0; s < route.endS - 12; s += 11, pi++) {
      if (spline.elevationAt(s) > 0.5) continue;
      const w = spline.widthAt(s);
      const r1 = hash01(pi * 4.1 + 3);
      const r2 = hash01(pi * 8.9 + 11);
      const r3 = hash01(pi * 13.3 + 17);

      if (r1 > 0.28) {
        const clusterSize = r2 > 0.5 ? 2 : 1;
        for (let c = 0; c < clusterSize; c++) {
          const mS = s + c * 2.4 + r3 * 2.0;
          const mLat = w + 2.4 + c * 0.55 + r1 * 1.2;
          if (isNearRightExit(mS, mLat, 4, 2.5)) continue;
          const mp = spline.pointAt(mS, mLat);
          const parked = createAtlasBillboard(textures.pinggirAtlas, 2048, 2048, PARKED_MOTOR_PROP);
          const msc = 0.92 + hash01(pi * 17 + c) * 0.16;
          parked.scale.multiplyScalar(msc);
          parked.position.set(mp.x, mp.y + (PARKED_MOTOR_PROP.m * msc) * 0.5, mp.z);
          parked.rotation.y = -mp.heading + Math.PI / 2 + (r2 - 0.5) * 0.28;
          worldGroup.add(parked);
        }
      }

      if (r3 > 0.32) {
        const trS = s + r1 * 6;
        const trLat = w + 7.2 + r3 * 11.0;
        if (!isNearRightExit(trS, trLat, 5, 3.8)) {
          const treeSpec = TREE_SPRITES[Math.floor(r2 * TREE_SPRITES.length)];
          const trp = spline.pointAt(trS, trLat);
          const parkTree = createAtlasBillboard(textures.pohonAtlas, 2048, 2048, treeSpec);
          const sc = 0.85 + r1 * 0.42;
          parkTree.scale.multiplyScalar(sc);
          parkTree.position.set(trp.x, trp.y + (treeSpec.m * sc) * 0.5, trp.z);
          parkTree.rotation.y = -trp.heading + (r2 - 0.5) * 0.5;
          worldGroup.add(parkTree);
        }
      }
    }
  }

  // Elevated JORR toll bridge: solid vertical girder face (fasad-girder.webp), concrete soffit underside, and T-piers (beton.webp)
  const girderWallMat = new THREE.MeshStandardMaterial({ map: textures.facades.girder, roughness: 0.85, side: THREE.DoubleSide });
  const soffitMat = new THREE.MeshStandardMaterial({ map: textures.concrete, roughness: 0.9, side: THREE.DoubleSide });
  const pillarGeo = new THREE.BoxGeometry(2.2, 6.2, 2.2);
  const capGeo = new THREE.BoxGeometry(7.2, 1.0, 2.6);

  for (const [a, b, kind] of route.rightStructures) {
    if (kind !== 'elevated_toll') continue;

    // Solid vertical concrete girder wall facing the road (y = 6.2m to 8.7m)
    const girderWallGeo = buildVerticalWallRibbon(
      spline,
      a,
      b,
      4,
      (s) => spline.widthAt(s) + 1.0,
      () => 6.2,
      () => 8.7,
      0.06
    );
    worldGroup.add(new THREE.Mesh(girderWallGeo, girderWallMat));

    // Solid concrete underside soffit extending rightwards (y = 6.2m)
    const soffitGeo = buildRibbonGeometry(
      spline,
      a,
      b,
      6,
      (s) => {
        const w = spline.widthAt(s);
        return { left: w + 1.0, right: w + 18.5, yOffset: 6.2 - spline.elevationAt(s) };
      },
      2,
      0.1
    );
    worldGroup.add(new THREE.Mesh(soffitGeo, soffitMat));

    // Concrete T-piers planted cleanly from ground (y=0) right up into the soffit (y=6.2), skipping right-exit ramps!
    for (let s = a + 8; s < b; s += 20) {
      const pierLat = spline.widthAt(s) + 4.8;
      if (isNearRightExit(s, pierLat, 5, 3.6)) continue;
      const p = spline.pointAt(s, pierLat);
      const pier = new THREE.Group();
      const col = new THREE.Mesh(pillarGeo, concreteMat);
      col.position.y = 3.1;
      const cap = new THREE.Mesh(capGeo, concreteMat);
      cap.position.y = 5.75;
      pier.add(col, cap);
      pier.position.set(p.x, 0, p.z);
      pier.rotation.y = -p.heading;
      worldGroup.add(pier);
    }
  }

  // Thick 3D solid concrete jersey barriers + flyover underside soffit & central piers (ONLY for routes that actually have flyovers, e.g., Simatupang!)
  const flyoverRanges = route.flyoverRanges || [];
  const flyPierGeo = new THREE.BoxGeometry(1.8, 6.2, 2.2);
  for (const [fa, fb] of flyoverRanges) {
    const leftBarrier = buildSolidBarrierGroup(spline, fa, fb, 4, () => -0.15, -0.55, (_s, y) => y - 1.2, (_s, y) => y + 1.15, soffitMat);
    const rightBarrier = buildSolidBarrierGroup(spline, fa, fb, 4, (s) => spline.widthAt(s) + 0.15, 0.55, (_s, y) => y - 1.2, (_s, y) => y + 1.15, soffitMat);
    worldGroup.add(leftBarrier, rightBarrier);

    // Underside concrete soffit deck so riding under Kolong Flyover shows real overhead flyover structure!
    const flySoffitGeo = buildRibbonGeometry(
      spline,
      fa + 8,
      fb - 8,
      4,
      (s) => ({ left: -0.7, right: spline.widthAt(s) + 0.7, yOffset: -1.15 }),
      1,
      0.1
    );
    worldGroup.add(new THREE.Mesh(flySoffitGeo, soffitMat));

    // Central flyover bridge piers every 24m (shifted away from KRL railway crossing at s=1895 like game.js `lepasRel`!)
    for (let ps = fa + 24; ps < fb - 20; ps += 24) {
      let pierS = ps;
      if (Math.abs(pierS - 1895) < 9) pierS = 1884;
      const elev = spline.elevationAt(pierS);
      if (elev < 2.2) continue;
      const pp = spline.pointAt(pierS, spline.widthAt(pierS) * 0.5);
      const pier = new THREE.Mesh(flyPierGeo, concreteMat);
      pier.scale.y = elev / 6.2;
      pier.position.set(pp.x, elev * 0.5 - 0.6, pp.z);
      pier.rotation.y = -pp.heading;
      worldGroup.add(pier);
    }

    // Tall skyline towers placed far back (-58m left, +36m right) AND checked against every branch footprint so NO tower ever slices across Kolong!
    for (let s = fa + 12; s < fb - 8; s += 28) {
      const rw = spline.widthAt(s);
      const tSpecL = SKYLINE_TOWERS[Math.floor(hash01(s * 0.37) * SKYLINE_TOWERS.length)];
      const tWidthL = tSpecL.m * (tSpecL.w / tSpecL.h);
      const pL = spline.pointAt(s, -58);
      if (!isFootprintNearAnyBranch(pL.x, pL.z, pL.heading, tWidthL * 0.5, 4, 4)) {
        const towerL = createAtlasBillboard(textures.menaraAtlas, 2048, 2048, tSpecL);
        towerL.position.set(pL.x, tSpecL.m * 0.5 - 2, pL.z);
        towerL.rotation.y = -pL.heading;
        worldGroup.add(towerL);
      }

      const tSpecR = SKYLINE_TOWERS[Math.floor(hash01(s * 0.71 + 4) * SKYLINE_TOWERS.length)];
      const pR = spline.pointAt(s + 10, rw + 36);
      const towerR = createAtlasBillboard(textures.menaraAtlas, 2048, 2048, tSpecR);
      towerR.position.set(pR.x, tSpecR.m * 0.5 - 2, pR.z);
      towerR.rotation.y = -pR.heading;
      worldGroup.add(towerR);

      // Shade trees below flyover — strictly checked against branch splines so ZERO trees land in Kolong!
      const trL = TREE_SPRITES[Math.floor(hash01(s * 1.1) * 4)];
      const ptL = spline.pointAt(s + 6, -15.5);
      if (!isFootprintNearAnyBranch(ptL.x, ptL.z, ptL.heading, 4.5, 4.5, 3.5)) {
        const treeL = createAtlasBillboard(textures.pohonAtlas, 2048, 2048, trL);
        treeL.position.set(ptL.x, trL.m * 0.5, ptL.z);
        treeL.rotation.y = -ptL.heading;
        worldGroup.add(treeL);
      }

      const trR = TREE_SPRITES[Math.floor(hash01(s * 1.7 + 2) * 4)];
      if (!isNearRightExit(s + 14, rw + 10.5, 5, 3.8)) {
        const ptR = spline.pointAt(s + 14, rw + 10.5);
        const treeR = createAtlasBillboard(textures.pohonAtlas, 2048, 2048, trR);
        treeR.position.set(ptR.x, trR.m * 0.5, ptR.z);
        treeR.rotation.y = -ptR.heading;
        worldGroup.add(treeR);
      }
    }
  }

  // Build cached facade materials (including city-specific facades for Bandung/Surabaya/Medan!)
  const facadeMats = {};
  for (const [k, tex] of Object.entries(textures.facades)) {
    facadeMats[k] = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.08 });
  }
  const cityFacadeList = Array.isArray(route.facades) && route.facades.length > 0 ? route.facades : null;
  function getCityFacadeMat(fallbackKey, idx) {
    if (cityFacadeList) {
      const fName = cityFacadeList[idx % cityFacadeList.length];
      if (!facadeMats[fName]) {
        facadeMats[fName] = new THREE.MeshStandardMaterial({
          map: textures.getFacadeTexture(fName),
          roughness: 0.72,
          metalness: 0.08
        });
      }
      return facadeMats[fName];
    }
    return facadeMats[fallbackKey] || facadeMats.ruko_a;
  }
  const darkRoofMat = new THREE.MeshStandardMaterial({ color: '#272932', roughness: 0.9 });

  // For Bandung, Surabaya, and Medan (two-sided city corridors like Kesawan & Tunjungan), also place city buildings on the RIGHT side (opening cleanly for right exits)!
  if (route.id !== 'simatupang') {
    for (let s = 16, rIdx = 0; s < route.endS - 20; s += 20, rIdx++) {
      if (spline.elevationAt(s) > 0.5) continue;
      const rw = spline.widthAt(s);
      const rH = 5.5 + (rIdx % 3) * 2.2;
      const rD = 9.5;
      const rLat = rw + rD * 0.5 + 3.2;
      if (
        isNearRightExit(s - 9, rLat - 4.7, 3, 2.6) ||
        isNearRightExit(s, rLat, 3, 5.8) ||
        isNearRightExit(s + 9, rLat - 4.7, 3, 2.6)
      ) {
        continue;
      }
      const rp = spline.pointAt(s, rLat);
      const rFrontMat = getCityFacadeMat('ruko_b', rIdx + 5);
      // BoxGeometry material order: [+X, -X (facing road on right side!), +Y, -Y, +Z, -Z]
      const rMats = [darkRoofMat, rFrontMat, darkRoofMat, darkRoofMat, rFrontMat, rFrontMat];
      const rMesh = new THREE.Mesh(new THREE.BoxGeometry(rD, rH, 17.5), rMats);
      rMesh.position.set(rp.x, rH * 0.5 - 0.1, rp.z);
      rMesh.rotation.y = -rp.heading;
      worldGroup.add(rMesh);
    }
  }

  // Track interactive pedestrians for startled (_kaget) reaction when player rides close on sidewalk
  const pedestrians = [];

  // Left-side real TB Simatupang buildings, facades, trees (pohon.webp), and roadside stalls (pinggir.webp)
  let seqIdx = 0;
  for (let s = 14; s < route.endS - 20; s += 21) {
    const elev = spline.elevationAt(s);
    const sw = spline.sidewalkAt(s);
    const item = SIMATUPANG_FACADE_CYCLE[seqIdx % SIMATUPANG_FACADE_CYCLE.length];
    seqIdx++;

    // Keep an open physical road gap at every shortcut branch entrance & exit (buildings, trees, stalls, pedestrians!)
    if (isNearBranchOpening(s, route.branches, 26)) continue;

    // On flyover sections, place taller office/apartment buildings instead of short 3m walls that sit below the deck
    const bKey = elev > 1.0 && item.h < 8 ? 'kantor_a' : item.key;
    const bH = elev > 1.0 && item.h < 12 ? 28 + (seqIdx % 3) * 10 : item.h;
    const bD = elev > 1.0 && item.d < 8 ? 12 : item.d;

    const p = spline.pointAt(s, -(sw + bD * 0.5 + 2.4));
    // Never place a main-road building or tower whose full 3D footprint overlaps any 3D shortcut branch road!
    if (isFootprintNearAnyBranch(p.x, p.z, p.heading, bD * 0.5, item.w * 0.5, 3.8)) continue;

    const frontMat = getCityFacadeMat(bKey, seqIdx);
    // BoxGeometry material order: [+X (facing road!), -X, +Y, -Y, +Z, -Z]
    const mats = [frontMat, darkRoofMat, darkRoofMat, darkRoofMat, frontMat, frontMat];
    const bMesh = new THREE.Mesh(new THREE.BoxGeometry(bD, bH, item.w), mats);
    bMesh.position.set(p.x, bH * 0.5 - 0.1, p.z);
    bMesh.rotation.y = -p.heading;
    worldGroup.add(bMesh);

    // High-rise office/apartment tower behind lobby (footprint-checked against every branch!)
    if (item.tower && facadeMats[item.tower]) {
      const tp = spline.pointAt(s, -(sw + item.d + 11));
      if (!isFootprintNearAnyBranch(tp.x, tp.z, tp.heading, 8.5, item.w * 0.5, 4.0)) {
        const tMat = facadeMats[item.tower];
        const tMats = [tMat, tMat, darkRoofMat, darkRoofMat, tMat, tMat];
        const tower = new THREE.Mesh(new THREE.BoxGeometry(16, item.towerH, item.w * 0.92), tMats);
        tower.position.set(tp.x, item.towerH * 0.5 - 0.1, tp.z);
        tower.rotation.y = -tp.heading;
        worldGroup.add(tower);
      }
    }

    // Real tropical trees from pohon.webp along non-flyover sidewalks (branch-checked!)
    if (elev < 0.5 && sw > 1.0 && seqIdx % 2 === 0) {
      const treeSpec = TREE_SPRITES[seqIdx % TREE_SPRITES.length];
      const tp = spline.pointAt(s + 9, -(sw + 0.6));
      if (!isFootprintNearAnyBranch(tp.x, tp.z, tp.heading, 3.0, 3.0, 2.5)) {
        const treeMesh = createAtlasBillboard(textures.pohonAtlas, 2048, 2048, treeSpec);
        treeMesh.position.x = tp.x;
        treeMesh.position.y += tp.y;
        treeMesh.position.z = tp.z;
        treeMesh.rotation.y = -tp.heading;
        worldGroup.add(treeMesh);
      }
    }

    // Real Indonesian roadside stalls & props from pinggir.webp + pedestrians from orang.webp
    if (elev < 0.5 && sw > 1.2 && seqIdx % 3 === 1) {
      const propSpec = PROP_SPRITES[seqIdx % PROP_SPRITES.length];
      const pp = spline.pointAt(s + 4, -(sw * 0.55));
      const propMesh = createAtlasBillboard(textures.pinggirAtlas, 2048, 2048, propSpec);
      propMesh.position.x = pp.x;
      propMesh.position.y += pp.y + 0.18;
      propMesh.position.z = pp.z;
      propMesh.rotation.y = -pp.heading;
      worldGroup.add(propMesh);
    }
    if (elev < 0.5 && sw > 1.3) {
      // Spread all 26 unique Indonesian pedestrians + wire _kaget startled pose when available!
      const pedSpec = PEDESTRIAN_SPRITES[(seqIdx * 5 + 3) % PEDESTRIAN_SPRITES.length];
      const latOffset = -sw * (0.35 + ((seqIdx * 7) % 4) * 0.12);
      const pedS = s + ((seqIdx * 3) % 10);
      const pp = spline.pointAt(pedS, latOffset);
      const pedMesh = createAtlasBillboard(textures.orangAtlas, 2048, 2048, pedSpec);
      pedMesh.position.x = pp.x;
      pedMesh.position.y += pp.y + 0.22;
      pedMesh.position.z = pp.z;
      pedMesh.rotation.y = -pp.heading;
      worldGroup.add(pedMesh);

      const kagetSpec = PEDESTRIAN_KAGET[pedSpec.name] || null;
      pedestrians.push({
        s: pedS,
        x: latOffset,
        baseY: pedMesh.position.y,
        mesh: pedMesh,
        normalSpec: pedSpec,
        kagetSpec,
        startled: false
      });
    }
  }

  // Landmark buildings from bangunan.webp (masjid, gereja, spbu, halte — strictly footprint-checked against branches!)
  for (const lm of LANDMARK_SPRITES) {
    const s = Math.round(route.finishS * lm.frac);
    if (isNearBranchOpening(s, route.branches, 26)) continue;
    const sw = spline.sidewalkAt(s);
    const lmW = lm.m * (lm.w / lm.h);
    const p = spline.pointAt(s, -(sw + 5.5));
    if (isFootprintNearAnyBranch(p.x, p.z, p.heading, lmW * 0.5, 4.0, 3.5)) continue;
    const mesh = createAtlasBillboard(textures.bangunanAtlas, 2048, 2048, lm);
    mesh.position.x = p.x;
    mesh.position.y += p.y;
    mesh.position.z = p.z;
    mesh.rotation.y = -p.heading;
    worldGroup.add(mesh);
  }

  // Distant skyline high-rise towers (menara.webp) placed far back and footprint-checked against all branches!
  for (let ti = 0; ti < 24; ti++) {
    const s = 90 + ti * 95;
    if (s >= route.endS - 40) break;
    const spec = SKYLINE_TOWERS[ti % SKYLINE_TOWERS.length];
    const tw = spec.m * (spec.w / spec.h);
    const side = ti % 3 === 0 ? spline.widthAt(s) + 52 : -(54 + (ti % 4) * 16);
    const p = spline.pointAt(s, side);
    if (isFootprintNearAnyBranch(p.x, p.z, p.heading, tw * 0.5, 4.0, 4.5)) continue;
    const tower = createAtlasBillboard(textures.menaraAtlas, 2048, 2048, spec);
    tower.position.x = p.x;
    tower.position.z = p.z;
    tower.rotation.y = -p.heading;
    worldGroup.add(tower);
  }

  // Roadside billboards (baliho-kapalapi.webp, baliho-a.webp, baliho-b.webp — strictly branch-checked!)
  const poleMat = new THREE.MeshStandardMaterial({ color: '#8a929e', metalness: 0.45, roughness: 0.55 });
  for (let bi = 0; bi < 8; bi++) {
    const s = 140 + bi * 260;
    if (s >= route.finishS - 80 || isNearBranchOpening(s, route.branches, 24)) continue;
    const sw = spline.sidewalkAt(s);
    const p = spline.pointAt(s, -(sw + 4.5));
    if (isFootprintNearAnyBranch(p.x, p.z, p.heading, 4.5, 3.0, 3.5)) continue;
    const bGroup = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 7.5, 8), poleMat);
    pole.position.y = 3.75;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 3.6, 0.22),
      new THREE.MeshBasicMaterial({ map: textures.billboards[bi % textures.billboards.length] })
    );
    board.position.set(0, 7.8, 0);
    bGroup.add(pole, board);
    bGroup.position.set(p.x, p.y, p.z);
    bGroup.rotation.y = -p.heading + 0.28;
    worldGroup.add(bGroup);
  }

  // Street lamps along right barrier (skipping right-exit ramp openings!)
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffe0a3' });
  for (let s = 26; s < route.endS; s += 38) {
    if (isRightCurbOpen(s)) continue;
    const w = spline.widthAt(s);
    const p = spline.pointAt(s, w + 0.6);
    const lampGroup = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.4, 6), poleMat);
    pole.position.y = 3.2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 0.1), poleMat);
    arm.position.set(-1.0, 6.3, 0);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.14, 0.26), bulbMat);
    bulb.position.set(-1.75, 6.2, 0);
    lampGroup.add(pole, arm, bulb);
    lampGroup.position.set(p.x, p.y, p.z);
    lampGroup.rotation.y = -p.heading;
    worldGroup.add(lampGroup);
  }

  // Overhead green Indonesian highway gantry signs at key landmarks
  for (const lm of route.landmarks) {
    if (lm.s <= 40 || lm.s >= route.finishS - 40) continue;
    const w = spline.widthAt(lm.s);
    const p = spline.pointAt(lm.s, w * 0.5);
    const signGroup = new THREE.Group();
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 6.4, 8), poleMat);
    postL.position.set(-w * 0.5 - 0.7, 3.2, 0);
    const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 6.4, 8), poleMat);
    postR.position.set(w * 0.5 + 0.7, 3.2, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 1.8, 0.28, 0.28), poleMat);
    beam.position.set(0, 6.2, 0);

    const signTex = createRoadSignTexture(lm.name.toUpperCase(), `KM ${(lm.km || 0).toFixed(1)}  •  ${(route.name || 'TB SIMATUPANG').toUpperCase()}`);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(w * 0.78, 7.2), 1.85, 0.16),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    board.position.set(0, 5.9, 0.2);

    signGroup.add(postL, postR, beam, board);
    signGroup.position.set(p.x, p.y, p.z);
    signGroup.rotation.y = -p.heading;
    worldGroup.add(signGroup);
  }

  // Traffic signal gantries (Red + Yellow + Green lamps, stop line, yellow box junction, zebra crossing)
  const signalVisuals = [];
  const zebraMat = new THREE.MeshBasicMaterial({ color: '#e5e7eb' });
  const stopLineMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
  const yellowBoxMat = new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.35, depthWrite: false });
  for (const sig of route.signals) {
    const w = spline.widthAt(sig.s);
    const p = spline.pointAt(sig.s, w * 0.5);
    const gantry = new THREE.Group();
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 6.2, 8), poleMat);
    postL.position.set(-w * 0.5 - 0.6, 3.1, 0);
    const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 6.2, 8), poleMat);
    postR.position.set(w * 0.5 + 0.6, 3.1, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, 0.32, 0.32), poleMat);
    beam.position.set(0, 5.9, 0);

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 0.85, 0.45),
      new THREE.MeshStandardMaterial({ color: '#14141a' })
    );
    box.position.set(0, 5.6, 0.25);

    const redMat = new THREE.MeshBasicMaterial({ color: '#3b0b0b' });
    const yellowMat = new THREE.MeshBasicMaterial({ color: '#3b3008' });
    const greenMat = new THREE.MeshBasicMaterial({ color: '#0b3b1e' });
    const redLamp = new THREE.Mesh(new THREE.CircleGeometry(0.27, 12), redMat);
    redLamp.position.set(-0.82, 5.6, 0.49);
    const yellowLamp = new THREE.Mesh(new THREE.CircleGeometry(0.27, 12), yellowMat);
    yellowLamp.position.set(0, 5.6, 0.49);
    const greenLamp = new THREE.Mesh(new THREE.CircleGeometry(0.27, 12), greenMat);
    greenLamp.position.set(0.82, 5.6, 0.49);

    // White stop line 0.5m before zebra
    const stopBar = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, 0.45), stopLineMat);
    stopBar.rotation.x = -Math.PI / 2;
    stopBar.position.set(0, 0.045, 0.15);
    gantry.add(stopBar);

    for (let zx = -w * 0.42; zx <= w * 0.42; zx += 1.05) {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 2.8), zebraMat);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(zx, 0.04, -1.7);
      gantry.add(bar);
    }

    // Yellow box junction beyond zebra
    const yBox = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.6, 12), yellowBoxMat);
    yBox.rotation.x = -Math.PI / 2;
    yBox.position.set(0, 0.03, -9.5);
    gantry.add(yBox);

    gantry.add(postL, postR, beam, box, redLamp, yellowLamp, greenLamp);
    gantry.position.set(p.x, p.y, p.z);
    gantry.rotation.y = -p.heading;
    worldGroup.add(gantry);

    signalVisuals.push({ sig, redMat, yellowMat, greenMat });
  }

  // City-specific Finish arch
  {
    const w = spline.widthAt(route.finishS);
    const p = spline.pointAt(route.finishS, w * 0.5);
    const finishGroup = new THREE.Group();
    const finishTex = createRoadSignTexture(`FINIS ${(route.sampai || 'PASAR REBO').toUpperCase()}`, 'SELAMAT SAMPAI TUJUAN!');
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(w + 1.5, 2.1, 0.35),
      new THREE.MeshBasicMaterial({ map: finishTex })
    );
    banner.position.set(0, 5.8, 0);
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.6, 0.45), poleMat);
    pL.position.set(-w * 0.5 - 0.8, 3.3, 0);
    const pR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.6, 0.45), poleMat);
    pR.position.set(w * 0.5 + 0.8, 3.3, 0);
    finishGroup.add(banner, pL, pR);
    finishGroup.position.set(p.x, p.y, p.z);
    finishGroup.rotation.y = -p.heading;
    worldGroup.add(finishGroup);
  }

  // Render REAL 3D Shortcut Branch Roads ("Cabang Jalan Tikus") + KRL Railway Crossing in Kolong Flyover!
  const gangMat = new THREE.MeshStandardMaterial({ map: textures.gangRoad, roughness: 0.88 });
  let railwayCrossing = null;

  for (const br of route.branches) {
    const bSpline = branchSplines.get(br.id);
    if (!bSpline) continue;

    // Render real 3D branch road ribbon flush with main asphalt (yOffset: 0.05) since sidewalk drops at bukaan!
    const bRoadGeo = buildRibbonGeometry(
      bSpline,
      0,
      bSpline.length,
      2,
      () => ({ left: -br.width * 0.5, right: br.width * 0.5, yOffset: 0.05 }),
      1,
      0.22
    );
    const bRoadMat = (br.surface === 'gang' ? gangMat : roadMat).clone();
    bRoadMat.side = THREE.DoubleSide;
    worldGroup.add(new THREE.Mesh(bRoadGeo, bRoadMat));

    // Add clear curbs on BOTH sides of the 3D branch road
    const bCurbL = buildRibbonGeometry(
      bSpline,
      0,
      bSpline.length,
      2,
      () => ({ left: -br.width * 0.5 - 0.35, right: -br.width * 0.5, yOffset: 0.08 }),
      1,
      0.35
    );
    const bCurbR = buildRibbonGeometry(
      bSpline,
      0,
      bSpline.length,
      2,
      () => ({ left: br.width * 0.5, right: br.width * 0.5 + 0.35, yOffset: 0.08 }),
      1,
      0.35
    );
    worldGroup.add(new THREE.Mesh(bCurbL, curbMat));
    worldGroup.add(new THREE.Mesh(bCurbR, curbMat));

    // Overhead green Indonesian fork direction gantry sign right BEFORE the branch entrance!
    const signS = Math.max(20, br.branchAtS - 18);
    const swMain = spline.widthAt(signS);
    const spSign = spline.pointAt(signS, swMain * 0.5);
    const forkGantry = new THREE.Group();
    const fpL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 6.4, 8), poleMat);
    fpL.position.set(-swMain * 0.5 - 0.7, 3.2, 0);
    const fpR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 6.4, 8), poleMat);
    fpR.position.set(swMain * 0.5 + 0.7, 3.2, 0);
    const fBeam = new THREE.Mesh(new THREE.BoxGeometry(swMain + 1.8, 0.28, 0.28), poleMat);
    fBeam.position.set(0, 6.2, 0);
    const forkTex = createRoadSignTexture(`← ${br.leftTitle.toUpperCase()}`, `↑ ${br.straightTitle.toUpperCase()}  •  TEKAN 1 BELOK KIRI`);
    const fBoard = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(swMain * 0.85, 7.8), 1.95, 0.18),
      new THREE.MeshBasicMaterial({ map: forkTex })
    );
    fBoard.position.set(0, 5.9, 0.2);
    forkGantry.add(fpL, fpR, fBeam, fBoard);
    forkGantry.position.set(spSign.x, spSign.y, spSign.z);
    forkGantry.rotation.y = -spSign.heading;
    worldGroup.add(forkGantry);

    // Populate BOTH sides of every 3D branch road with rich Jakarta detail (buildings, trees, warungs, kampung residents, lamps!)
    const branchLeftMats =
      br.surface === 'gang'
        ? [facadeMats.kampung_a, facadeMats.kampung_b, facadeMats.mural, facadeMats.ruko_d]
        : br.id === 'kolong'
          ? [facadeMats.mural_kolong, facadeMats.ruko_c, facadeMats.seng, facadeMats.ruko_a]
          : [facadeMats.ruko_b, facadeMats.sekolah, facadeMats.mural, facadeMats.ruko_a, facadeMats.tembok_batu];

    const branchRightMats =
      br.surface === 'gang'
        ? [facadeMats.kampung_b, facadeMats.kampung_a, facadeMats.ruko_c, facadeMats.seng]
        : [facadeMats.panel_tol, facadeMats.tembok_tol, facadeMats.citos, facadeMats.tembok_batu];

    const branchPeds = [
      PEDESTRIAN_SPRITES[16], // kakek
      PEDESTRIAN_SPRITES[17], // ibu_sapu
      PEDESTRIAN_SPRITES[18], // bocah
      PEDESTRIAN_SPRITES[19], // ibu_keranjang
      PEDESTRIAN_SPRITES[20], // gitaris
      PEDESTRIAN_SPRITES[21], // bakso
      PEDESTRIAN_SPRITES[22], // hansip
      PEDESTRIAN_SPRITES[23], // nenek
      PEDESTRIAN_SPRITES[24], // ayam
      PEDESTRIAN_SPRITES[25]  // kucing
    ];

    const branchTrees = [TREE_SPRITES[1], TREE_SPRITES[2], TREE_SPRITES[4], TREE_SPRITES[5], TREE_SPRITES[6]];
    const brGaya = br.gaya || (br.id === 'kolong' ? 'kolong' : br.surface === 'gang' ? 'gang' : 'jalan');
    const railCfg = (route.branchRailways && route.branchRailways[br.id]) || (br.id === 'kolong' ? { crossFrac: 0.51 } : null);
    const crossS = railCfg ? bSpline.length * (railCfg.crossFrac || 0.51) : -9999;

    // Helper: ensure branch building corners never cut into own curved road, any other branch, OR the main road!
    function isBranchBuildingClear(wx, wz, heading, halfLat, halfLong) {
      if (isFootprintNearMainRoad(wx, wz, heading, halfLat, halfLong, 2.5)) return false;
      if (isFootprintNearAnyBranch(wx, wz, heading, halfLat, halfLong, 1.4, null)) return false;
      return true;
    }

    for (let bs = 18, bi = 0; bs < bSpline.length - 18; bs += 13, bi++) {
      // Strictly keep a wide +-16m clear zone around any railway crossing!
      if (crossS > 0 && Math.abs(bs - crossS) < 16) continue;

      const r1 = hash01(bs * 1.7 + br.width * 13);
      const r2 = hash01(bs * 3.1 + br.width * 7);
      const hL = br.surface === 'gang' ? 4.2 + r1 * 1.4 : 5.2 + r1 * 3.2;

      // Sawah branches (katapang, kompos) have ZERO roadside buildings — open fields + trees only!
      if (brGaya !== 'sawah') {
        const matL = branchLeftMats[bi % branchLeftMats.length];
        const hMatsL = [matL, matL, darkRoofMat, darkRoofMat, matL, matL];
        const lp = bSpline.pointAt(bs, -(br.width * 0.5 + 5.2));
        if (isBranchBuildingClear(lp.x, lp.z, lp.heading, 3.3, 5.4)) {
          const houseL = new THREE.Mesh(new THREE.BoxGeometry(6.6, hL, 10.6), hMatsL);
          houseL.position.set(lp.x, hL * 0.5 - 0.1, lp.z);
          houseL.rotation.y = -lp.heading;
          worldGroup.add(houseL);
        }

        // Exact game.js rule: ZERO right-side buildings on `kolong`! Only open under-flyover view / taman!
        if (brGaya !== 'kolong' && bs > 30 && bs < bSpline.length - 30) {
          const matR = branchRightMats[bi % branchRightMats.length];
          const hR = br.surface === 'gang' ? 4.0 + r2 * 1.2 : 4.2 + r2 * 2.4;
          const hMatsR = [matR, matR, darkRoofMat, darkRoofMat, matR, matR];
          const rp = bSpline.pointAt(bs + 3, br.width * 0.5 + 5.2);
          if (isBranchBuildingClear(rp.x, rp.z, rp.heading, 3.1, 5.2)) {
            const houseR = new THREE.Mesh(new THREE.BoxGeometry(6.2, hR, 10.2), hMatsR);
            houseR.position.set(rp.x, hR * 0.5 - 0.1, rp.z);
            houseR.rotation.y = -rp.heading;
            worldGroup.add(houseR);
          }
        }
      }

      // Trees & tropical plants along branch edges (offset by true half-width so tree planes NEVER slice across branch asphalt!)
      if (bi % 2 === 0) {
        const tSpec = branchTrees[bi % branchTrees.length];
        const tHalfW = (tSpec.m * (tSpec.w / tSpec.h)) * 0.5;
        const sign = (brGaya === 'kolong' || bi % 4 === 0) ? -1 : 1;
        const tp = bSpline.pointAt(bs + 5, sign * (br.width * 0.5 + tHalfW + 0.8));
        if (!isFootprintNearMainRoad(tp.x, tp.z, tp.heading, tHalfW, 1.0, 1.5) && !isFootprintNearAnyBranch(tp.x, tp.z, tp.heading, tHalfW, 0.8, 0.4, null)) {
          const tMesh = createAtlasBillboard(textures.pohonAtlas, 2048, 2048, tSpec);
          tMesh.position.set(tp.x, tSpec.m * 0.5, tp.z);
          tMesh.rotation.y = -tp.heading;
          worldGroup.add(tMesh);
        }
      }

      // Kampung residents, cats, chickens, bakso carts & roadside warungs
      if (bi % 2 === 1) {
        const ped = branchPeds[bi % branchPeds.length];
        const pp = bSpline.pointAt(bs + 2, -(br.width * 0.5 + 0.8));
        const pedMesh = createAtlasBillboard(textures.orangAtlas, 2048, 2048, ped);
        pedMesh.position.set(pp.x, ped.m * 0.5 + 0.06, pp.z);
        pedMesh.rotation.y = -pp.heading;
        worldGroup.add(pedMesh);
      }
      if (brGaya !== 'kolong' && bi % 3 === 1 && bs > 24 && bs < bSpline.length - 24) {
        const prop = PROP_SPRITES[(bi + 2) % PROP_SPRITES.length];
        const pHalfW = (prop.m * (prop.w / prop.h)) * 0.5;
        const prp = bSpline.pointAt(bs + 6, br.width * 0.5 + pHalfW + 0.55);
        if (!isFootprintNearMainRoad(prp.x, prp.z, prp.heading, pHalfW, 0.8, 1.2) && !isFootprintNearAnyBranch(prp.x, prp.z, prp.heading, pHalfW, 0.6, 0.3, null)) {
          const prMesh = createAtlasBillboard(textures.pinggirAtlas, 2048, 2048, prop);
          prMesh.position.set(prp.x, prop.m * 0.5 + 0.06, prp.z);
          prMesh.rotation.y = -prp.heading;
          worldGroup.add(prMesh);
        }
      }

      // Street lamps along the branch road
      if (bi % 3 === 0) {
        const lmp = bSpline.pointAt(bs, -(br.width * 0.5 + 0.6));
        const lg = new THREE.Group();
        const lpPole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5.2, 6), poleMat);
        lpPole.position.y = 2.6;
        const lpBulb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.24), bulbMat);
        lpBulb.position.set(0.6, 5.1, 0);
        lg.add(lpPole, lpBulb);
        lg.position.set(lmp.x, 0, lmp.z);
        lg.rotation.y = -lmp.heading;
        worldGroup.add(lg);
      }
    }

    // Authentic KRL Commuter Line Double-Track Railway Crossing + Complete Palang Gate (8m before tracks!) + 5-Coach KRL Train!
    if (railCfg) {
      const palangS = crossS - 8.0;
      const farStopS = crossS + 8.0;
      const cp = bSpline.pointAt(crossS, 0);
      const crossGroup = new THREE.Group();
      crossGroup.position.set(cp.x, 0.06, cp.z);
      crossGroup.rotation.y = -cp.heading;

      // 9.2m wide gravel ballast bed across the crossing
      const ballastMat = new THREE.MeshStandardMaterial({ color: '#5b5650', roughness: 0.98 });
      const ballast = new THREE.Mesh(new THREE.PlaneGeometry(130, 9.2), ballastMat);
      ballast.rotation.x = -Math.PI / 2;
      ballast.position.y = -0.02;
      crossGroup.add(ballast);

      // 4 steel rails (double track at z = -3.2, -2.1, +2.1, +3.2) + ties off-road
      const railMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.7, roughness: 0.35 });
      const tieMat = new THREE.MeshStandardMaterial({ color: '#473e38', roughness: 0.95 });
      for (const rz of [-3.2, -2.1, 2.1, 3.2]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(126, 0.09, 0.12), railMat);
        rail.position.set(0, 0.04, rz);
        crossGroup.add(rail);
      }
      for (let tx = -56; tx <= 56; tx += 1.0) {
        if (Math.abs(tx) < br.width * 0.5 + 0.4) continue;
        for (const tz of [-2.65, 2.65]) {
          const tie = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 2.1), tieMat);
          tie.position.set(tx, 0.01, tz);
          crossGroup.add(tie);
        }
      }
      // Overhead KRL catenary poles
      for (let cx = -45; cx <= 45; cx += 30) {
        if (Math.abs(cx) < br.width * 0.5 + 2) continue;
        const cPole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 7.2, 6), poleMat);
        cPole.position.set(cx, 3.6, -5.4);
        crossGroup.add(cPole);
      }

      // White stop line painted 8m BEFORE tracks (at palangS!)
      const pStop = bSpline.pointAt(palangS, 0);
      const palangGroup = new THREE.Group();
      palangGroup.position.set(pStop.x, 0.06, pStop.z);
      palangGroup.rotation.y = -pStop.heading;

      const railStopBar = new THREE.Mesh(
        new THREE.PlaneGeometry(br.width - 0.3, 0.42),
        new THREE.MeshBasicMaterial({ color: '#f8fafc' })
      );
      railStopBar.rotation.x = -Math.PI / 2;
      railStopBar.position.set(0, 0.03, 0.35);
      palangGroup.add(railStopBar);

      // Authentic Indonesian JPL palang assembly on left road edge: yellow pedestal + mast + dual red lamps + X cross + 10-stripe boom!
      const gx = -br.width * 0.5 - 0.45;
      const pedBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 1.24, 0.42),
        new THREE.MeshStandardMaterial({ color: '#b48a28', roughness: 0.7 })
      );
      pedBox.position.set(gx, 0.62, 0);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.4, 8), poleMat);
      mast.position.set(gx, 1.7, -0.05);
      const lampHousing = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.4, 0.24),
        new THREE.MeshStandardMaterial({ color: '#111116' })
      );
      lampHousing.position.set(gx, 2.6, 0.08);
      const lampLMat = new THREE.MeshBasicMaterial({ color: '#3b0909' });
      const lampRMat = new THREE.MeshBasicMaterial({ color: '#3b0909' });
      const lampL = new THREE.Mesh(new THREE.CircleGeometry(0.14, 10), lampLMat);
      lampL.position.set(gx - 0.24, 2.6, 0.21);
      const lampR = new THREE.Mesh(new THREE.CircleGeometry(0.14, 10), lampRMat);
      lampR.position.set(gx + 0.24, 2.6, 0.21);

      // St. Andrew's X cross sign at y=3.22m
      const xMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
      const xRedMat = new THREE.MeshBasicMaterial({ color: '#dc2626' });
      for (const ang of [0.55, -0.55]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.05), xMat);
        arm.position.set(gx, 3.22, 0.08);
        arm.rotation.z = ang;
        const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.145, 0.06), xRedMat);
        tipL.position.set(-0.36, 0, 0);
        const tipR = tipL.clone();
        tipR.position.set(0.36, 0, 0);
        arm.add(tipL, tipR);
        palangGroup.add(arm);
      }

      // 10-segment red-and-white striped boom arm + dark grey counterweight
      const gatePivot = new THREE.Group();
      gatePivot.position.set(gx + 0.12, 1.05, 0.15);
      const boomLen = br.width + 0.55;
      const segCount = 10;
      const segW = boomLen / segCount;
      const redStripeMat = new THREE.MeshBasicMaterial({ color: '#b91c1c' });
      const whiteStripeMat = new THREE.MeshBasicMaterial({ color: '#ecebe6' });
      for (let si = 0; si < segCount; si++) {
        const seg = new THREE.Mesh(
          new THREE.BoxGeometry(segW, 0.14, 0.10),
          si % 2 === 0 ? redStripeMat : whiteStripeMat
        );
        seg.position.set((si + 0.5) * segW, 0, 0);
        gatePivot.add(seg);
      }
      const counterWeight = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.22, 0.18),
        new THREE.MeshStandardMaterial({ color: '#27272a' })
      );
      counterWeight.position.set(-0.28, 0, 0);
      gatePivot.add(counterWeight);
      gatePivot.rotation.z = 1.35; // raised open initially

      palangGroup.add(pedBox, mast, lampHousing, lampL, lampR, gatePivot);
      worldGroup.add(palangGroup);

      // Authentic 5-coach KRL Commuter Line train with EXACT applyAtlasUV for krl ({x:4, y:4, w:1401, h:379} on 2048x1024 kereta.webp!)
      const trainGroup = new THREE.Group();
      const krlH = 5.418;
      const krlW = krlH * (1401 / 379); // 20.03m per coach!
      const coachGeo = new THREE.PlaneGeometry(krlW, krlH);
      applyAtlasUV(coachGeo, 2048, 1024, { x: 4, y: 4, w: 1401, h: 379 });
      const trainMat = new THREE.MeshBasicMaterial({
        map: textures.keretaTex,
        transparent: true,
        alphaTest: 0.12,
        side: THREE.DoubleSide
      });
      for (let carIdx = 0; carIdx < 5; carIdx++) {
        const coach = new THREE.Mesh(coachGeo, trainMat);
        coach.position.set(-carIdx * (krlW * 0.985), krlH * 0.5 + 0.04, -2.65);
        trainGroup.add(coach);
      }
      trainGroup.position.set(-118, 0, 0);
      trainGroup.visible = false;
      crossGroup.add(trainGroup);

      worldGroup.add(crossGroup);
      railwayCrossing = {
        branchId: br.id,
        crossS,
        palangS,
        farStopS,
        gatePivot,
        lampLMat,
        lampRMat,
        trainGroup,
        triggered: false,
        t: 0,
        turun: 0,
        trainActive: false,
        trainX: -118,
        bellTimer: 0,
        passPlayed: false,
        stopToastShown: false
      };
    }
  }

  // Overhead START LEBAK BULUS red cloth banner + Kali Ciliwung river water + Potholes + Speed Bumps + Excavations + Utility Power Cables!
  {
    const w0 = spline.widthAt(26);
    const p0 = spline.pointAt(26, w0 * 0.5);
    const bannerCanvas = document.createElement('canvas');
    bannerCanvas.width = 512;
    bannerCanvas.height = 128;
    const bctx = bannerCanvas.getContext('2d');
    bctx.fillStyle = '#b91c1c';
    bctx.fillRect(0, 0, 512, 128);
    // Checkered racing edges
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 2; c++) {
        bctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#111111';
        bctx.fillRect(c * 24, r * 32, 24, 32);
        bctx.fillRect(512 - 48 + c * 24, r * 32, 24, 32);
      }
    }
    bctx.fillStyle = '#ffffff';
    bctx.font = '900 44px "Segoe UI", sans-serif';
    bctx.textAlign = 'center';
    bctx.fillText(`START ${(route.dari || 'LEBAK BULUS').toUpperCase()}`, 256, 66);
    bctx.font = '600 20px "Segoe UI", sans-serif';
    bctx.fillStyle = '#fde68a';
    bctx.fillText('disponsori kesabaran warga', 256, 102);
    const bTex = new THREE.CanvasTexture(bannerCanvas);
    bTex.colorSpace = THREE.SRGBColorSpace;
    const startBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(w0 + 1.4, 2.2),
      new THREE.MeshBasicMaterial({ map: bTex, side: THREE.DoubleSide })
    );
    startBanner.position.set(p0.x, 5.4, p0.z);
    startBanner.rotation.y = -p0.heading;
    worldGroup.add(startBanner);
  }

  // Overhead live amber LED running-text gantries (LED) along the corridor
  const ledMessages = [
    'HATI-HATI MACET JAM PULANG KANTOR • SABAR YA!',
    'JANGAN NAIK TROTOAR • AWAS PAK OGAH & ETLE!',
    'PILIH JALAN TIKUS LEBIH CEPAT • AWAS KRL!'
  ];
  for (let li = 0; li < ledMessages.length; li++) {
    const ls = Math.round(route.finishS * (0.13 + li * 0.31));
    const lw = spline.widthAt(ls);
    const lp = spline.pointAt(ls, lw * 0.5);
    const ledGrp = new THREE.Group();
    const lPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 6.2, 8), poleMat);
    lPostL.position.set(-lw * 0.5 - 0.6, 3.1, 0);
    const lPostR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 6.2, 8), poleMat);
    lPostR.position.set(lw * 0.5 + 0.6, 3.1, 0);
    const ledBoard = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(lw * 0.85, 7.6), 1.35, 0.24),
      new THREE.MeshBasicMaterial({ map: createLedBannerTexture(ledMessages[li]) })
    );
    ledBoard.position.set(0, 5.8, 0);
    ledGrp.add(lPostL, lPostR, ledBoard);
    ledGrp.position.set(lp.x, lp.y, lp.z);
    ledGrp.rotation.y = -lp.heading;
    worldGroup.add(ledGrp);
  }

  // Asphalt road surface patches (dekal.webp) scattered along the road
  const dekalMat = new THREE.MeshBasicMaterial({
    map: textures.dekalTex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false
  });
  for (let ds = 65; ds < route.finishS - 40; ds += 115) {
    if (spline.elevationAt(ds) > 0.5) continue;
    const dw = spline.widthAt(ds);
    const dp = spline.pointAt(ds, dw * (0.25 + hash01(ds) * 0.5));
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.4), dekalMat);
    patch.rotation.x = -Math.PI / 2;
    patch.rotation.z = dp.heading;
    patch.position.set(dp.x, dp.y + 0.02, dp.z);
    worldGroup.add(patch);
  }

  // Kali Ciliwung river water surface ONLY on Simatupang
  if (route.hasRiver) {
    const riverS = route.riverS || Math.round(route.finishS * 0.918);
    const rp = spline.pointAt(riverS, 4);
    const river = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 26),
      new THREE.MeshStandardMaterial({ color: '#3b4f44', roughness: 0.25, metalness: 0.45 })
    );
    river.rotation.x = -Math.PI / 2;
    river.rotation.z = rp.heading;
    river.position.set(rp.x, -0.05, rp.z);
    worldGroup.add(river);
  }

  // Visual Potholes (per-city LUBANG `[s, x, size=1]`), 5-bar Rumble Strips (KEJUT), and Collidable Excavations (GALIAN) with knockable cones!
  const potholeMat = new THREE.MeshBasicMaterial({ color: '#14171f', transparent: true, opacity: 0.85, depthWrite: false });
  const potholeWaterMat = new THREE.MeshBasicMaterial({ color: '#58657a', transparent: true, opacity: 0.45, depthWrite: false });
  for (const ph of route.potholes || []) {
    const phS = Array.isArray(ph) ? ph[0] : ph.s;
    const phX = Array.isArray(ph) ? ph[1] : spline.widthAt(ph.s) * ph.xFrac;
    const phSz = Array.isArray(ph) ? (ph[2] || 1) : (ph.r || 1);
    const rad = 0.55 * phSz;
    const pp = spline.pointAt(phS, phX);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(rad, 12), potholeMat);
    hole.rotation.x = -Math.PI / 2;
    hole.position.set(pp.x, pp.y + 0.032, pp.z);
    worldGroup.add(hole);
    const water = new THREE.Mesh(new THREE.CircleGeometry(rad * 0.65, 10), potholeWaterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(pp.x, pp.y + 0.036, pp.z);
    worldGroup.add(water);
  }

  // 5 flat rumble-strip bars spaced 1.1m apart (matching game.js KEJUT!)
  const rumbleMat = new THREE.MeshBasicMaterial({ color: '#eab308', transparent: true, opacity: 0.85, depthWrite: false });
  for (const bs of route.speedBumps || []) {
    const rw = spline.widthAt(bs);
    for (let k = 0; k < 5; k++) {
      const bp = spline.pointAt(bs + k * 1.1, rw * 0.5);
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(rw - 0.5, 0.24), rumbleMat);
      bar.rotation.x = -Math.PI / 2;
      bar.rotation.z = bp.heading;
      bar.position.set(bp.x, bp.y + 0.034, bp.z);
      worldGroup.add(bar);
    }
  }

  // Collidable road excavations (GALIAN): dirt floor + solid water barrier wall + knockable orange cones!
  const coneSpec = { x: 1080, y: 1730, w: 136, h: 206, m: 0.85 };
  const barrierSpec = { x: 791, y: 1730, w: 280, h: 254, m: 1.1 };
  const dirtMat = new THREE.MeshStandardMaterial({ color: '#4a3b2c', roughness: 0.98 });
  const excavationCones = [];
  for (const ex of route.excavations || []) {
    const exLen = ex.len || 36;
    const dirtGeo = buildRibbonGeometry(spline, ex.s, ex.s + exLen, 2, () => ({ left: 0.1, right: 2.8, yOffset: 0.04 }), 1, 0.2);
    worldGroup.add(new THREE.Mesh(dirtGeo, dirtMat));
    for (let es = ex.s; es <= ex.s + exLen; es += 4.2) {
      const cx = es === ex.s ? 1.55 : 2.95;
      const ep = spline.pointAt(es, cx);
      const isBarrier = es === ex.s || es >= ex.s + exLen - 4.2;
      const prop = createAtlasBillboard(textures.pinggirAtlas, 2048, 2048, isBarrier ? barrierSpec : coneSpec);
      prop.position.set(ep.x, ep.y + (isBarrier ? 0.55 : 0.42), ep.z);
      prop.rotation.y = -ep.heading;
      worldGroup.add(prop);
      if (!isBarrier) {
        excavationCones.push({ s: es, x: cx, mesh: prop, knocked: false });
      }
    }
  }

  // Spawn visible 3D Collectibles (`TEMUAN`) at their exact (route, s, x) positions!
  const collectibleVisuals = [];
  for (const col of route.collectibles || []) {
    const onMain = col.route === 'utama';
    const targetSpline = onMain ? spline : branchSplines.get(col.route);
    if (!targetSpline) continue;
    const cs = Math.min(targetSpline.length - 6, Math.max(6, col.s || 20));
    const cx = col.x || 0;
    const cp = targetSpline.pointAt(cs, cx);
    const yBase = onMain ? cp.y + 0.05 : 0.06;

    let mesh = null;
    if (col.id === 'tahubulat') {
      const tb = createTrafficVehicleMesh('tahubulat', textures, 0);
      mesh = tb.group;
      mesh.position.set(cp.x, yBase, cp.z);
      mesh.rotation.y = -cp.heading;
    } else {
      // Match real sprite from orang.webp or pinggir.webp by id
      const pedMatch = PEDESTRIAN_SPRITES.find((p) => p.name === col.id || (col.id === 'silver' && p.name === 'manusia_silver'));
      const propMatch = PROP_SPRITES.find((p) => p.name === col.id || (col.id === 'kelapa' && p.name === 'kelapa_muda'));
      if (pedMatch) {
        mesh = createAtlasBillboard(textures.orangAtlas, 2048, 2048, pedMatch);
        mesh.position.set(cp.x, yBase + pedMatch.m * 0.5, cp.z);
        mesh.rotation.y = -cp.heading;
      } else if (propMatch) {
        mesh = createAtlasBillboard(textures.pinggirAtlas, 2048, 2048, propMatch);
        mesh.position.set(cp.x, yBase + propMatch.m * 0.5, cp.z);
        mesh.rotation.y = -cp.heading;
      } else {
        const starSpec = PROP_SPRITES[1]; // starling/gerobak fallback for city-unique stalls
        mesh = createAtlasBillboard(textures.pinggirAtlas, 2048, 2048, starSpec);
        mesh.position.set(cp.x, yBase + starSpec.m * 0.5, cp.z);
        mesh.rotation.y = -cp.heading;
      }
    }
    if (mesh) {
      worldGroup.add(mesh);
      collectibleVisuals.push({ id: col.id, mesh });
    }
  }

  // Left-side real Indonesian roadside pole signs (branch-checked!) + Pintu Tol signs ONLY at actual tollGates!
  for (let s = 55, si = 0; s < route.finishS - 40; s += 95, si++) {
    if (spline.elevationAt(s) > 0.5 || isNearBranchOpening(s, route.branches, 22)) continue;
    const spec = ROADSIDE_SIGNS[si % ROADSIDE_SIGNS.length];
    const p = spline.pointAt(s, -0.55);
    if (isFootprintNearAnyBranch(p.x, p.z, p.heading, 1.0, 1.0, 2.0)) continue;
    const signGroup = new THREE.Group();
    const sPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.6, 6), poleMat);
    sPole.position.y = 1.3;
    const sFace = createAtlasBillboard(textures.rambuAtlas, 2048, 2048, spec);
    sFace.position.y = 2.65;
    signGroup.add(sPole, sFace);
    signGroup.position.set(p.x, p.y + 0.20, p.z);
    signGroup.rotation.y = -p.heading;
    worldGroup.add(signGroup);
  }
  // Blue "MASUK TOL" signs ONLY at actual route.tollGates!
  for (const [ta] of route.tollGates || []) {
    const ts = Math.max(10, ta - 12);
    const w = spline.widthAt(ts);
    const p = spline.pointAt(ts, w + 0.7);
    const tolGrp = new THREE.Group();
    const tPole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.6, 6), poleMat);
    tPole.position.y = 1.8;
    const tFace = createAtlasBillboard(textures.rambuAtlas, 2048, 2048, SIGN_TOL_MASUK);
    tFace.position.y = 3.8;
    tolGrp.add(tPole, tFace);
    tolGrp.position.set(p.x, p.y, p.z);
    tolGrp.rotation.y = -p.heading;
    worldGroup.add(tolGrp);
  }

  // Left-side utility poles + overhead power cables along non-flyover stretches (branch-checked!)
  const cableMat = new THREE.LineBasicMaterial({ color: '#18181b' });
  let prevPoleTop = null;
  for (let s = 18; s < route.finishS - 30; s += 34) {
    if (spline.elevationAt(s) > 0.5 || isNearBranchOpening(s, route.branches, 22)) {
      prevPoleTop = null;
      continue;
    }
    const sw = spline.sidewalkAt(s);
    const pp = spline.pointAt(s, -sw - 0.1);
    if (isFootprintNearAnyBranch(pp.x, pp.z, pp.heading, 1.0, 1.0, 2.2)) {
      prevPoleTop = null;
      continue;
    }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 7.6, 6), poleMat);
    pole.position.set(pp.x, pp.y + 3.8, pp.z);
    worldGroup.add(pole);
    const topPos = new THREE.Vector3(pp.x, pp.y + 7.2, pp.z);
    if (prevPoleTop && prevPoleTop.distanceTo(topPos) < 42) {
      const mid = prevPoleTop.clone().lerp(topPos, 0.5);
      mid.y -= 0.75; // realistic sagging power wire
      const curve = new THREE.QuadraticBezierCurve3(prevPoleTop, mid, topPos);
      const wireGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(8));
      worldGroup.add(new THREE.Line(wireGeo, cableMat));
    }
    prevPoleTop = topPos;
  }

  return { worldGroup, skyDome, signalVisuals, branchSplines, railwayCrossing, pedestrians, excavationCones, collectibleVisuals };
}

const texLoader = new THREE.TextureLoader();
const heavyBinCache = new Map();

// Decodes the original binary 3D mesh format (Jg() in game.js: magic 1263092046, ver 2) for Dozer, Excavator, and Mobil Box!
async function loadHeavyBinGeometry(binPath) {
  if (heavyBinCache.has(binPath)) return heavyBinCache.get(binPath);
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
      off += morphCount * 6; // skip morph offsets
      off += vertCount * 2;  // skip bone/group byte arrays
      const rawIdx = new Uint16Array(buf, off, idxCount);

      const pos = new Float32Array(vertCount * 3);
      const uv = new Float32Array(vertCount * 2);
      for (let i = 0; i < vertCount * 3; i++) pos[i] = rawPos[i] / 1000;
      for (let i = 0; i < vertCount * 2; i++) uv[i] = rawUv[i] / 65535;

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(new THREE.BufferAttribute(rawIdx.slice(), 1));
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      return geo;
    });
  heavyBinCache.set(binPath, promise);
  return promise;
}

export function createPlayerBikeMesh(bikeDef) {
  // Real 3D rigged .bin vehicles with skeletal bones, hydraulic pistons & FPV interior culling (uMata0)!
  if (bikeDef.heavy && bikeDef.binPath) {
    return createHeavyRigGroup(bikeDef);
  }

  const group = new THREE.Group();

  // All 10 motorcycles use their verified 3-pose sprite sheets from PLAYER_ATLASES!
  const atlas = PLAYER_ATLASES[bikeDef.id] || PLAYER_ATLASES['supra-fit'];
  const tex = texLoader.load(atlas.file);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const pose = atlas.poses.b;
  const h = pose.m;
  const w = h * (pose.w / pose.h);

  const geo = new THREE.PlaneGeometry(1, 1);
  applyAtlasUV(geo, atlas.w, atlas.h, pose);

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.08,
    side: THREE.DoubleSide
  });

  const spritePlane = new THREE.Mesh(geo, mat);
  spritePlane.scale.set(w, h, 1);
  spritePlane.position.set(0, h * 0.5, 0);
  group.add(spritePlane);

  group.userData.riderGroup = spritePlane;
  group.userData.currentPose = 'b';
  group.userData.setPose = (poseKey) => {
    if (group.userData.currentPose === poseKey) return;
    const p = atlas.poses[poseKey] || atlas.poses.b;
    group.userData.currentPose = poseKey;
    applyAtlasUV(geo, atlas.w, atlas.h, p);
    const pw = p.m * (p.w / p.h);
    spritePlane.scale.set(pw, p.m, 1);
    spritePlane.position.y = p.m * 0.5;
  };

  return group;
}

export function startlePedestrian(ped) {
  if (ped.startled || !ped.kagetSpec) return;
  ped.startled = true;
  applyAtlasUV(ped.mesh.geometry, 2048, 2048, ped.kagetSpec);
  ped.mesh.position.y = ped.baseY + 0.16;
}

// Decode all 11 real 3D car meshes from CAR_MESHES (J1) once and cache geometries/materials
const CAR_MODEL_KEYS = Object.keys(CAR_MESHES.m);
const carGeoCache = new Map();
const carMatCache = new Map();

function getDecodedCarGeometry(modelKey) {
  if (carGeoCache.has(modelKey)) return carGeoCache.get(modelKey);
  const o = CAR_MESHES.m[modelKey];
  const atlasInfo = CAR_MESHES.atlas[o.a];
  const vertCount = o.v.length / 5;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);

  for (let m = 0; m < vertCount; m++) {
    const g = m * 5;
    positions[m * 3] = o.v[g] / 1000;
    positions[m * 3 + 1] = o.v[g + 1] / 1000;
    positions[m * 3 + 2] = o.v[g + 2] / 1000;
    uvs[m * 2] = o.v[g + 3] / 4 / atlasInfo.w;
    uvs[m * 2 + 1] = o.v[g + 4] / 4 / atlasInfo.h;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(o.i), 1));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();

  carGeoCache.set(modelKey, geo);
  return geo;
}

const CAR_LACQUER_COLORS = [
  [0.93, 0.93, 0.92], // Pearl White
  [0.74, 0.76, 0.79], // Metallic Silver
  [0.16, 0.16, 0.18], // Gloss Black
  [0.34, 0.36, 0.39], // Gunmetal Grey
  [0.68, 0.14, 0.14], // Crimson Red
  [0.16, 0.28, 0.48], // Deep Navy Blue
  [0.42, 0.13, 0.16], // Maroon
  [0.44, 0.34, 0.25]  // Bronze / Champagne
];
const brakeGlowPlane = new THREE.PlaneGeometry(0.66, 0.66);
const headGlowPlane = new THREE.PlaneGeometry(0.55, 0.55);
const roadReflectPlane = new THREE.PlaneGeometry(2.45, 4.4);
roadReflectPlane.rotateX(-Math.PI / 2);
const carShadowPlane = new THREE.PlaneGeometry(2.15, 4.75);
carShadowPlane.rotateX(-Math.PI / 2);

const CAR_VERT_SHADER = /* glsl */ `
varying vec2 vUv;
varying float vY;
varying float vDepth;
void main() {
  vUv = uv;
  vY = position.y;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

const CAR_FRAG_SHADER = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uWarna;
uniform float uUsePaint;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
varying vec2 vUv;
varying float vY;
varying float vDepth;

float alfaMobil(vec4 t, vec2 uv) {
  float a = min(t.a * 2.0, 1.0);
  vec2 g = fwidth(uv) * 2048.0;
  a *= 1.0 + 0.2 * max(0.0, 0.5 * log2(max(dot(g, g), 1e-6)));
  return clamp((a - 0.5) / max(fwidth(a), 0.001) + 0.5, 0.0, 1.0);
}

vec3 catMobil(vec4 t, vec3 warna) {
  const vec3 K = vec3(0.299, 0.587, 0.114);
  float m = clamp(t.a * 2.0 - 1.0, 0.0, 1.0) * uUsePaint;
  float l = max(dot(t.rgb, K), 0.001);
  float s = l * 2.0;
  float d = s < 0.85 ? s : 0.85 + (1.0 - exp((0.85 - s) / 0.35)) * 0.35;
  float r = max(s - 0.92, 0.0);
  vec3 c = (warna * d + r * (0.41 + 0.87 * r) * (1.13 - 0.82 * dot(warna, K))) * t.rgb / l;
  c = mix(c, 0.7 + (1.0 - exp((0.7 - c) / 0.3)) * 0.3, step(0.7, c));
  return mix(t.rgb, c, m);
}

void main() {
  vec4 t = texture2D(uMap, vUv);
  float a = alfaMobil(t, vUv);
  if (a < 0.35) discard;
  vec3 c = catMobil(t, uWarna);
  c *= 0.62 + 0.38 * smoothstep(0.0, 0.75, vY);
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.18);
  float fogF = smoothstep(uFogNear, uFogFar, vDepth);
  c = mix(c, uFogColor, fogF * 0.88);
  gl_FragColor = vec4(c, 1.0);
}
`;

function getCarShadowMat() {
  if (carMatCache.has('car_shadow')) return carMatCache.get('car_shadow');
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,0.72)');
  g.addColorStop(0.65, 'rgba(0,0,0,0.38)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  carMatCache.set('car_shadow', m);
  return m;
}

function getHeadGlowMat() {
  if (carMatCache.has('head_glow')) return carMatCache.get('head_glow');
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 250, 228, 0.95)');
  g.addColorStop(0.45, 'rgba(255, 232, 180, 0.45)');
  g.addColorStop(1, 'rgba(255, 220, 150, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  carMatCache.set('head_glow', m);
  return m;
}

export function createTrafficVehicleMesh(modelKeyOrSeed, textures, colorSeed = 0) {
  const modelKey =
    typeof modelKeyOrSeed === 'string' && CAR_MESHES.m[modelKeyOrSeed]
      ? modelKeyOrSeed
      : CAR_MODEL_KEYS[(Number(modelKeyOrSeed) || 0) % CAR_MODEL_KEYS.length];
  const seedNum = typeof modelKeyOrSeed === 'number' ? modelKeyOrSeed : colorSeed;
  const o = CAR_MESHES.m[modelKey];
  const geo = getDecodedCarGeometry(modelKey);

  const colorIdx = o.cat ? seedNum % CAR_LACQUER_COLORS.length : -1;
  const matKey = `car_${o.a}_${colorIdx}`;
  let mat = carMatCache.get(matKey);
  if (!mat) {
    const mapTex = o.a === 0 ? textures.mobilAtlas0 : textures.mobilAtlas1;
    const rgb = colorIdx >= 0 ? CAR_LACQUER_COLORS[colorIdx] : [1, 1, 1];
    // Exact Ru clear-coat lacquer repaint + sharp alpha cutout + ground AO from game.js!
    mat = new THREE.ShaderMaterial({
      vertexShader: CAR_VERT_SHADER,
      fragmentShader: CAR_FRAG_SHADER,
      uniforms: {
        uMap: { value: mapTex },
        uWarna: { value: new THREE.Vector3(rgb[0], rgb[1], rgb[2]) },
        uUsePaint: { value: o.cat ? 1.0 : 0.0 },
        uFogColor: { value: new THREE.Color('#c69f90') },
        uFogNear: { value: 90.0 },
        uFogFar: { value: 340.0 }
      },
      extensions: { derivatives: true },
      side: THREE.DoubleSide
    });
    carMatCache.set(matKey, mat);
  }

  let glowMat = carMatCache.get('brake_glow');
  if (!glowMat) {
    glowMat = new THREE.MeshBasicMaterial({
      map: textures.brakeGlow,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    carMatCache.set('brake_glow', glowMat);
  }

  let reflMat = carMatCache.get('brake_refl');
  if (!reflMat) {
    reflMat = new THREE.MeshBasicMaterial({
      map: textures.brakeGlow,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    carMatCache.set('brake_refl', reflMat);
  }

  const group = new THREE.Group();
  const mesh = new THREE.Mesh(geo, mat);
  group.add(mesh);

  // Grounded contact shadow directly underneath the car so it never looks floating
  const shadow = new THREE.Mesh(carShadowPlane, getCarShadowMat());
  shadow.scale.set(o.l / 1.9, 1, o.p / 4.4);
  shadow.position.set(0, 0.03, 0);
  group.add(shadow);

  // Glowing red brake lights + glossy wet-asphalt red reflection + warm headlights + blinking turn signals (sein)
  const brakeGlows = [];
  const turnSignals = [];
  if (o.lampu?.blk) {
    for (const [lx, ly, lz] of o.lampu.blk) {
      const lamp = new THREE.Mesh(brakeGlowPlane, glowMat);
      lamp.position.set(lx, ly, lz + 0.04);
      group.add(lamp);
      brakeGlows.push(lamp);
    }
    const refl = new THREE.Mesh(roadReflectPlane, reflMat);
    refl.position.set(0, 0.05, o.p * 0.5 + 1.55);
    group.add(refl);
    brakeGlows.push(refl);
  }
  if (o.lampu?.dpn) {
    const headMat = getHeadGlowMat();
    for (const [lx, ly, lz] of o.lampu.dpn) {
      const lamp = new THREE.Mesh(headGlowPlane, headMat);
      lamp.position.set(lx, ly, lz - 0.04);
      group.add(lamp);
    }
  }
  if (o.lampu?.sein) {
    let seinMat = carMatCache.get('sein_amber');
    if (!seinMat) {
      seinMat = new THREE.MeshBasicMaterial({ color: '#ffb000' });
      carMatCache.set('sein_amber', seinMat);
    }
    for (let si = 0; si < Math.min(2, o.lampu.sein.length); si++) {
      const pt = o.lampu.sein[si];
      if (!pt) continue;
      const blinker = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), seinMat);
      blinker.position.set(pt[0], pt[1], pt[2] + 0.05);
      blinker.visible = false;
      group.add(blinker);
      turnSignals.push(blinker);
    }
  }

  return {
    group,
    brakeGlows,
    turnSignals,
    spec: { kind: modelKey, w: o.l, h: o.t, l: o.p }
  };
}

  // Create Jakarta oncoming NPC motorcycle billboard from npcdepan.webp (2048x1024)
export function createNpcDepanBikeMesh(seedIdx, textures) {
  const spec = NPC_DEPAN_SPRITES[seedIdx % NPC_DEPAN_SPRITES.length];
  const group = new THREE.Group();
  const sprite = createAtlasBillboard(textures.npcDepanAtlas, 2048, 1024, spec);
  group.add(sprite);
  return {
    group,
    spec: { kind: 'npc_' + spec.name, w: 0.78, h: spec.m, l: 2.05, isNpcBike: true, oncoming: true }
  };
}

// Create Jakarta NPC commuter motorcycle billboard from npc.webp
export function createNpcBikeMesh(seedIdx, textures) {
  const spec = NPC_BIKE_SPRITES[seedIdx % NPC_BIKE_SPRITES.length];
  const group = new THREE.Group();
  const sprite = createAtlasBillboard(textures.npcAtlas, 2048, 2048, spec);
  group.add(sprite);
  return {
    group,
    spec: { kind: 'npc_' + spec.name, w: 0.78, h: spec.m, l: 2.05, isNpcBike: true }
  };
}
