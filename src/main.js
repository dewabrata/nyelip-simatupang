import * as THREE from 'three';
import { RoadSpline, clamp } from './road.js';
import { BIKES, SIMATUPANG_ROUTE } from './route-simatupang.js';
import { CITIES } from './cities-data.js';
import { createRoadTextures } from './textures.js';
import { buildWorld, createPlayerBikeMesh, createTrafficVehicleMesh, createNpcBikeMesh, createNpcDepanBikeMesh, startlePedestrian } from './world.js';
import { SoundEngine } from './audio.js';
import { ParticleSystem } from './particles.js';
import { FpvCockpitManager, HEAVY_EYE_OFFSET } from './fpv-cockpit.js';
import { TrafficEngine, getSignalPhase } from './traffic-engine.js';
import { CITY_EXTRAS } from './city-extras.js';

// DOM references (synced 1:1 with index.html original NYELIP! markup)
const canvas = document.getElementById('game-canvas');
const screenMenu = document.getElementById('screen-menu');
const screenBoard = document.getElementById('screen-board');
const screenHow = document.getElementById('screen-how');
const screenPause = document.getElementById('screen-pause');
const screenResult = document.getElementById('screen-result');
const hud = document.getElementById('hud');

const citySelectorEl = document.getElementById('city-selector');
const ledMenuEl = document.getElementById('led-menu');
const motorGeserEl = document.getElementById('motor-geser');
const capBaruEl = document.getElementById('cap-baru');
const btnBikePrev = document.getElementById('btn-bike-prev');
const btnBikeNext = document.getElementById('btn-bike-next');
const cameraToggleEl = document.getElementById('camera-toggle');
const formMulai = document.getElementById('form-mulai');
const playerNameInput = document.getElementById('player-name');
const btnStart = document.getElementById('btn-start');

const btnBoard = document.getElementById('btn-board');
const btnCloseBoard = document.getElementById('btn-close-board');
const boardTitleEl = document.getElementById('board-title');
const boardListEl = document.getElementById('board-list');
const tabHariEl = document.getElementById('tab-hari');
const tabSemuaEl = document.getElementById('tab-semua');

const btnHow = document.getElementById('btn-how');
const btnCloseHow = document.getElementById('btn-close-how');
const btnCloseHowBottom = document.getElementById('btn-close-how-bottom');
const caraIsiEl = document.getElementById('cara-isi');

const btnSound = document.getElementById('btn-sound');
const btnHudSound = document.getElementById('btn-hud-sound');
const menuSoundIco = document.getElementById('menu-sound-ico');
const menuSoundTxt = document.getElementById('menu-sound-txt');
const hudSoundIco = document.getElementById('hud-sound-ico');

const btnPause = document.getElementById('btn-pause');
const btnResume = document.getElementById('btn-resume');
const btnRestartPause = document.getElementById('btn-restart-pause');
const btnMenuPause = document.getElementById('btn-menu-pause');
const setelanForm = document.getElementById('setelan');

const cetakEl = document.getElementById('cetak');
const strukEl = document.getElementById('struk');
const btnShareScore = document.getElementById('btn-share-score');
const btnPlayAgain = document.getElementById('btn-play-again');
const btnResultBoard = document.getElementById('btn-result-board');
const btnBackMenu = document.getElementById('btn-back-menu');
const btnResultHow = document.getElementById('btn-result-how');

const hMenit = document.getElementById('h-menit');
const hDetik = document.getElementById('h-detik');
const hPersepuluh = document.getElementById('h-persepuluh');
const hudScore = document.getElementById('hud-score');
const hudProgress = document.getElementById('hud-progress');
const hudDot = document.getElementById('hud-dot');
const ruteNamaEl = document.getElementById('rute-nama');
const hudStartName = document.getElementById('hud-start-name');
const hudLandmark = document.getElementById('hud-landmark');
const hudEndName = document.getElementById('hud-end-name');
const hudCombo = document.getElementById('hud-combo');
const hudComboVal = document.getElementById('hud-combo-val');
const hudComboBar = document.getElementById('hud-combo-bar');
const hudSpeed = document.getElementById('hud-speed');
const hArah = document.getElementById('h-arah');
const toastStack = document.getElementById('toast-stack');
const petunjukEl = document.getElementById('petunjuk');
const stikEl = document.getElementById('stik');
const stikTombolEl = document.getElementById('stik-tombol');

const branchPrompt = document.getElementById('branch-prompt');
const btnBranchLeft = document.getElementById('btn-branch-left');
const btnBranchStraight = document.getElementById('btn-branch-straight');
const branchLeftTitle = document.getElementById('branch-left-title');
const branchLeftDesc = document.getElementById('branch-left-desc');
const branchStraightTitle = document.getElementById('branch-straight-title');
const branchStraightDesc = document.getElementById('branch-straight-desc');
const branchTimerBar = document.getElementById('branch-timer-bar');

// Three.js setup
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.15, 420);

const textures = createRoadTextures();
// Generate real dusk PMREM environment map for glossy clearcoat car reflections!
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
envScene.add(new THREE.HemisphereLight('#ffd6b3', '#3b3348', 2.2));
envScene.background = new THREE.Color('#c89c8a');
scene.environment = pmrem.fromScene(envScene, 0.04).texture;
pmrem.dispose();
const sound = new SoundEngine();
const particles = new ParticleSystem(scene, 90);
const fpvManager = new FpvCockpitManager(scene);

// Active city state (switchable across all 4 Indonesian cities: simatupang, kopo, surabaya, medan)
let currentCityId = 'simatupang';
let activeRoute = null;
let spline = null;
let worldGroup = null;
let skyDome = null;
let signalVisuals = [];
let branchSplines = new Map();
let railwayCrossing = null;
let pedestrians = [];
let excavationCones = [];
let mapMinX = 0, mapMaxX = 1, mapMinZ = 0, mapMaxZ = 1;

// White ETLE speed-camera flash overlay (260ms, matching Wv() in game.js)
const etleFlashEl = document.createElement('div');
etleFlashEl.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:80;transition:opacity 0.24s ease-out;';
document.body.appendChild(etleFlashEl);
function triggerEtleFlash() {
  etleFlashEl.style.transition = 'none';
  etleFlashEl.style.opacity = '0.82';
  requestAnimationFrame(() => {
    etleFlashEl.style.transition = 'opacity 0.26s ease-out';
    etleFlashEl.style.opacity = '0';
  });
}

function buildCityRouteObject(cityId) {
  const c = CITIES[cityId] || CITIES.simatupang;
  const ex = CITY_EXTRAS[cityId] || CITY_EXTRAS.simatupang;
  const finishS = c.finishS || 2340;
  const ignoreSet = new Set(ex.ignoreSignalIds || []);
  const branchStyles = ex.branchStyles || {};

  return {
    id: c.id,
    name: c.nama,
    dari: c.dari,
    sampai: c.sampai,
    detik: c.detik || 30,
    finishS,
    endS: c.endS || finishS + 220,
    polyline: null,
    segments: c.segments,
    elevation: c.elevation,
    width: c.width,
    sidewalk: c.sidewalk,
    landmarks: c.landmarks,
    signals: (c.signals || []).filter((sig) => !ignoreSet.has(sig.id)),
    tollGates: c.tollGates || [],
    tilangLabel: ex.tilangLabel || 'Masuk tol',
    skyFile: ex.skyFile || 'langit.webp',
    fogColor: ex.fogColor || '#bba5a3',
    hasRiver: Boolean(ex.hasRiver),
    riverS: ex.riverS || Math.round(finishS * 0.918),
    flyoverRanges: ex.flyoverRanges || [],
    rightStructures: ex.rightStructures || [],
    extraLanes: ex.extraLanes || [],
    speedZones: ex.speedZones || [],
    potholes: ex.potholes || [],
    speedBumps: ex.speedBumps || [],
    excavations: ex.excavations || [],
    damagedZones: ex.damagedZones || [],
    branchRailways: ex.branchRailways || {},
    collectibles: c.collectibles || [],
    branches: (c.branches || []).map((b) => ({
      ...b,
      gaya: branchStyles[b.id] || (b.surface === 'gang' ? 'gang' : 'jalan')
    })),
    facades: c.facades
  };
}

function loadCity(cityId) {
  currentCityId = cityId;
  sound.setCity(cityId);
  activeRoute = buildCityRouteObject(cityId);

  if (worldGroup) scene.remove(worldGroup);
  if (skyDome) scene.remove(skyDome);

  spline = new RoadSpline(activeRoute, 2);
  const built = buildWorld(scene, spline, activeRoute, textures);
  worldGroup = built.worldGroup;
  skyDome = built.skyDome;
  signalVisuals = built.signalVisuals;
  branchSplines = built.branchSplines;
  railwayCrossing = built.railwayCrossing;
  pedestrians = built.pedestrians;
  excavationCones = built.excavationCones || [];

  mapMinX = Infinity; mapMaxX = -Infinity; mapMinZ = Infinity; mapMaxZ = -Infinity;
  for (let i = 0; i < spline.count; i += 4) {
    if (spline.px[i] < mapMinX) mapMinX = spline.px[i];
    if (spline.px[i] > mapMaxX) mapMaxX = spline.px[i];
    if (spline.pz[i] < mapMinZ) mapMinZ = spline.pz[i];
    if (spline.pz[i] > mapMaxZ) mapMaxZ = spline.pz[i];
  }

  if (hudStartName) hudStartName.textContent = activeRoute.dari;
  if (hudEndName) hudEndName.textContent = activeRoute.sampai;
  if (hudLandmark) hudLandmark.textContent = activeRoute.dari;
  if (ruteNamaEl) ruteNamaEl.dataset.di = 'awal';
  if (ledMenuEl) {
    ledMenuEl.textContent = `${activeRoute.dari.toUpperCase()} -> ${activeRoute.sampai.toUpperCase()} • ${activeRoute.name.toUpperCase()}`;
  }
  document.title = `NYELIP! Terobos Macet ${activeRoute.name}`;
}

loadCity('simatupang');

// App state & live settings (synced with Pause #setelan & localStorage)
const PEKA_MUL = { halus: 0.78, normal: 1.0, gesit: 1.28 };
const prefs = {
  peka: 'normal',
  kualitas: 'otomatis',
  musik: '1'
};
let selectedBike = BIKES.find((b) => b.id === 'supra-fit') || BIKES[0];
let cameraMode = 'chase'; // 'chase' | 'fpv'
let gameState = 'menu'; // 'menu' | 'playing' | 'paused' | 'finished'
let activeBoardTab = 'hari';
let lastRunEntryId = null;
let lastShareSummary = '';

const input = {
  gas: false,
  brake: false,
  left: false,
  right: false
};
const stickInput = {
  active: false,
  pointerId: null,
  gas: false,
  brake: false,
  steer: 0
};

let playerMesh = null;
let traffic = null;
let trafficMeshes = [];

const run = {
  s: 6,
  x: 3.5,
  speed: 0, // m/s
  steerSmooth: 0,
  gear: 1,
  rpm: 0.15,
  shiftDip: 0,
  lean: 0,
  elapsed: 0,
  baseScore: 12000,
  bonusNyelip: 0,
  bonusPush: 0,
  penalties: 0,
  nyelipCount: 0,
  gesekCount: 0,
  tabrakCount: 0,
  merahCount: 0,
  tilangCount: 0,
  orangCount: 0,
  klaksonCount: 0,
  trotoarSec: 0,
  onSidewalk: false,
  curbHoldT: 0,
  tollHoldT: 0,
  tollOpen: false,
  reverseHoldT: 0,
  canReverse: false,
  fallTimer: 0,
  tilangTimer: 0,
  invulnTimer: 0,
  swingTimer: 9,
  swingSide: 1,
  swingSwept: false,
  pushLoad: 0,
  combo: 0,
  maxCombo: 0,
  comboTimer: 0,
  crashCooldown: 0,
  hazardCooldown: 0,
  exhaustTick: 0,
  camShake: 0,
  sidewalkTick: 0,
  hornTimer: 3.5,
  chatterTimer: 5.5,
  foundCollectibles: new Set(),
  bonusTemuan: 0,
  passedSignals: new Set(),
  finedTollGates: new Set(),
  hitPedestrians: new Set(),
  pushedCars: new Set(),
  takenBranches: [],
  activeBranch: null,
  promptedBranches: new Set(),
  pendingBranchChoice: null,
  currentPromptBranch: null,
  didGas: false,
  didSteer: false,
  hintFadeAt: 7.5
};

function applyGraphicsQuality() {
  const dpr = window.devicePixelRatio || 1;
  const ratio = prefs.kualitas === 'hemat' ? 1 : prefs.kualitas === 'mentok' ? Math.min(dpr, 2.5) : Math.min(dpr, 2);
  renderer.setPixelRatio(ratio);
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function savePrefs() {
  try {
    localStorage.setItem('nyelip.setelan', JSON.stringify({ ...prefs, cameraMode }));
  } catch {}
}

function syncCameraRadios() {
  if (cameraToggleEl) {
    const r = cameraToggleEl.querySelector(`input[name="pandang-menu"][value="${cameraMode}"]`);
    if (r) r.checked = true;
  }
  if (setelanForm) {
    const r = setelanForm.querySelector(`input[name="pandang-jeda"][value="${cameraMode}"]`);
    if (r) r.checked = true;
  }
  document.documentElement.toggleAttribute('data-setang', cameraMode === 'fpv' && gameState === 'playing');
}

function setCameraMode(mode, silent = false) {
  cameraMode = mode === 'fpv' ? 'fpv' : 'chase';
  syncCameraRadios();
  savePrefs();
  if (!silent) sound.playClick();
}

function setScreen(stateName) {
  document.documentElement.dataset.layar = stateName;
  screenMenu.classList.toggle('hidden', stateName !== 'menu');
  hud.classList.toggle('hidden', stateName !== 'main' && stateName !== 'jeda');
  screenPause.classList.toggle('hidden', stateName !== 'jeda');
  screenResult.classList.toggle('hidden', stateName !== 'hasil');
  document.documentElement.toggleAttribute('data-setang', cameraMode === 'fpv' && stateName === 'main');
}

function openDialog(dlg) {
  if (!dlg) return;
  if (typeof dlg.showModal === 'function') {
    if (!dlg.open) dlg.showModal();
  } else {
    dlg.setAttribute('open', '');
  }
}

function closeDialog(dlg) {
  if (!dlg) return;
  if (typeof dlg.close === 'function') {
    if (dlg.open) dlg.close();
  } else {
    dlg.removeAttribute('open');
  }
}

function syncSoundIcons() {
  const ico = sound.enabled ? '#i-suara' : '#i-bisu';
  if (menuSoundIco) menuSoundIco.setAttribute('href', ico);
  if (hudSoundIco) hudSoundIco.setAttribute('href', ico);
  if (menuSoundTxt) menuSoundTxt.textContent = sound.enabled ? 'Suara on' : 'Suara off';
}

function toggleSound() {
  sound.enabled = !sound.enabled;
  if (!sound.enabled) {
    sound.setMusic(null);
  } else {
    sound.setMusic(gameState === 'playing' ? 'road' : 'menu', selectedBike.engineCue || 'mesin_bebek');
  }
  syncSoundIcons();
}

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getLeaderboardKey(cityId) {
  return `nyelip_board_v1_${cityId}`;
}

function loadBoardEntries(cityId) {
  try {
    return JSON.parse(localStorage.getItem(getLeaderboardKey(cityId)) || '[]');
  } catch {
    return [];
  }
}

function saveScoreToBoard(cityId, entry) {
  const list = loadBoardEntries(cityId);
  list.push(entry);
  list.sort((a, b) => b.total - a.total);
  const trimmed = list.slice(0, 30);
  try {
    localStorage.setItem(getLeaderboardKey(cityId), JSON.stringify(trimmed));
  } catch {}
  const rankIdx = trimmed.findIndex((x) => x.id === entry.id);
  return rankIdx >= 0 ? rankIdx + 1 : trimmed.length;
}

function escHtml(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function renderLeaderboard() {
  if (!boardListEl || !boardTitleEl) return;
  boardTitleEl.textContent = `Papan skor — ${activeRoute.name}`;
  if (tabHariEl) tabHariEl.setAttribute('aria-selected', String(activeBoardTab === 'hari'));
  if (tabSemuaEl) tabSemuaEl.setAttribute('aria-selected', String(activeBoardTab === 'semua'));

  const today = getTodayKey();
  const all = loadBoardEntries(currentCityId);
  const list = activeBoardTab === 'hari' ? all.filter((r) => !r.date || r.date === today) : all;

  if (list.length === 0) {
    boardListEl.innerHTML = `<li class="kosong"><span>Belum ada skor ${activeBoardTab === 'hari' ? 'hari ini ' : ''}di rute ${escHtml(activeRoute.name)}. Gas dulu!</span></li>`;
    return;
  }
  boardListEl.innerHTML = list
    .map((r, idx) => {
      const isMe = lastRunEntryId && r.id === lastRunEntryId;
      return `<li class="orang${isMe ? ' gue' : ''}"><span class="no">${idx + 1}.</span><span class="nm">${escHtml(r.name)}</span><span class="pn">${Number(r.total || 0).toLocaleString('id-ID')}</span><span class="kt">${escHtml(r.bike)} &bull; ${escHtml(r.time)}</span></li>`;
    })
    .join('');
}

// Exact original Cara Main traffic-sign SVG icons & rules from game.js (`kh` + `_h`)
const CARA_ICONS = {
  biru: (d) => `<circle cx="16" cy="16" r="15.5" fill="#155a9c"/><circle cx="16" cy="16" r="14" fill="none" stroke="#fff" stroke-width="1.3"/><path transform="translate(0 4)" d="${d}" fill="#fff"/>`,
  rem: () => '<circle cx="16" cy="8.5" r="7.5" fill="#c4231a"/><circle cx="16" cy="8.5" r="6.2" fill="none" stroke="#fff" stroke-width="1.1"/><circle cx="16" cy="24.5" r="7" fill="#24222b"/><circle cx="16" cy="24.5" r="5.8" fill="none" stroke="#fff" stroke-width="1.1"/>',
  kuning: () => '<rect x="5.3" y="5.3" width="21.4" height="21.4" rx="2.5" transform="rotate(45 16 16)" fill="#ffc400" stroke="#1b1a20" stroke-width="1.5"/><g fill="#1b1a20" transform="translate(7.5 7) scale(.27)"><rect x="5" y="8" width="17" height="25" rx="4.5" opacity=".55"/><rect x="42" y="33" width="17" height="25" rx="4.5" opacity=".55"/><path d="M19 60V49.5C19 38 45 34 45 21.5V17" fill="none" stroke="#1b1a20" stroke-width="8.5"/><path d="M45 2 59 18.5H31z"/></g>',
  dozer: () => '<rect x="5.3" y="5.3" width="21.4" height="21.4" rx="2.5" transform="rotate(45 16 16)" fill="#ff9a1f" stroke="#1b1a20" stroke-width="1.5"/><g fill="#1b1a20"><rect x="8.6" y="18.3" width="12.6" height="4.6" rx="2.3"/><path d="M9.6 17.6v-2.9h2.2v-3.6h4.6v3.6h3.6v2.9z"/><path d="M20.4 18.6h1.9v-3.4h1.7c-.5 2.4-.3 5 .9 7.4h-2.2l-.5-2.4h-1.8z"/></g><circle cx="10.9" cy="20.6" r="1" fill="#ff9a1f"/><circle cx="18.9" cy="20.6" r="1" fill="#ff9a1f"/><path d="M13 12.3h2.2v2.4H13z" fill="#ff9a1f"/>',
  hijau: (d) => `<rect x=".5" y=".5" width="31" height="31" rx="4" fill="#0e6b52"/><rect x="2" y="2" width="28" height="28" rx="2.8" fill="none" stroke="#fff" stroke-width="1.3"/><path d="${d}" fill="#fff" transform="translate(1.6 1.6) scale(.88)"/>`,
  jam: () => '<rect x="1" y="5" width="30" height="22" rx="4" fill="#0b0a0c" stroke="#55535e"/><text x="16" y="20" text-anchor="middle" font-family="Overpass Mono,monospace" font-weight="700" font-size="11" fill="#ffb000">3:07</text>',
  larang: () => '<circle cx="16" cy="16" r="15" fill="#fff" stroke="#d3261b" stroke-width="3.5"/><g fill="none" stroke="#1b1a20" stroke-width="2"><circle cx="9.5" cy="19.5" r="3.4"/><circle cx="22.5" cy="19.5" r="3.4"/><path d="M9.5 19.5l4-5h6.5l2.5 5M20 14.5l-1.5-4h-2.5M13.5 14.5l-1.5-1.5h-3"/></g><path d="M5.5 5.5l21 21" stroke="#d3261b" stroke-width="3.2"/>',
  lampu: () => '<rect x="9" y="1" width="14" height="30" rx="4.5" fill="#17161a"/><circle cx="16" cy="7" r="4" fill="#ff3b2f"/><circle cx="16" cy="16" r="4" fill="#4b390e"/><circle cx="16" cy="25" r="4" fill="#123f26"/>',
  temuan: () => '<rect x=".5" y=".5" width="31" height="31" rx="4" fill="#155a9c"/><rect x="2" y="2" width="28" height="28" rx="2.8" fill="none" stroke="#fff" stroke-width="1.3"/><path fill="#fff" d="M8 24c-1.5-6 .5-10 3-11.5L10 7l5 3.5h2L22 7l-1 5.5c2.5 1.5 4.5 5.5 3 11.5z"/><path d="M12.7 16.5v1.6M19.3 16.5v1.6M14.5 20.5l1.5 1 1.5-1" stroke="#155a9c" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
};

function renderHowToPlay() {
  if (!caraIsiEl) return;
  const tilangTxt =
    currentCityId === 'simatupang' ? ', nyasar ke tol 1.000'
    : currentCityId === 'surabaya' ? ', ikut mobil naik layang 1.000'
    : '';
  const rules = [
    ['biru', 'M12 4.5 5 12l7 7.5v-5h8v5L27 12l-7-7.5v5h-8z', 'Tombol panah & stik kiri', 'Atas/W buat gas, kiri kanan/A D buat belok, bawah/S buat rem. Spasi buat klakson. Mentok? Berhenti, terus tahan bawah lagi buat mundur.'],
    ['rem', '', 'REM dan KLAKSON di kanan', 'REM di atas, KLAKSON di bawah. Yang motoran di depan suka minggir kalau diklakson.'],
    ['biru', 'M3 12C7 6.4 11.3 4 16 4s9 2.4 13 8c-4 5.6-8.3 8-13 8S7 17.6 3 12zM16 7.4a4.6 4.6 0 1 0 0 9.2 4.6 4.6 0 0 0 0-9.2zM16 9.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4z', 'Dua kamera', 'Dari belakang, atau first person dari mata lo sendiri. Pilih di menu, pas jeda, atau pencet V/C. Poinnya sama aja.'],
    ['kuning', '', 'Nyelip tipis itu poin', 'Lewat mepet tanpa nyenggol. Beruntun jadi kombo (10..50 poin), makin gede.'],
    ['hijau', 'M8 27V15.5L3.5 15.5 10 7l6.5 8.5H12V27zM17 27v-5.5c0-3 5-3.5 5-7.5h-3.5L24 6l5.5 8H26c0 6-5 6-5 9v4z', 'Rambu hijau = pilih jalur', 'Klik rambunya atau pencet 1/2, nanti belok sendiri. Jalan tikus kadang lebih cepet.'],
    ['jam', '', 'Waktu itu poin', `Modal 12.000 poin, kepotong ${activeRoute.detik || 30} tiap detik.`],
    ['dozer', '', 'Dozer, excavator, mobil box', 'Geser ke kiri di menu. Dozer ngedorong mobil ke pinggir. KLAKSON = excavator nyapu pakai lengannya, mobil box dikasih jalan. Bonusnya mentok di 2.000.'],
    ['larang', '', 'Trotoar bukan jalan motor', 'Bisa sih, tapi kepotong 40 poin per detik. Nyenggol orang 200.'],
    ['lampu', '', 'Jangan nabrak, jangan nerobos', `Nabrak 250, gesek 40, lampu merah 500${tilangTxt}.`],
    ['temuan', '', 'Cari barang langka', `Ada ${(activeRoute.collectibles || []).length}, kebanyakan di jalan tikus. 150 poin per biji.`]
  ];
  caraIsiEl.innerHTML = rules
    .map(([icon, path, title, body]) => `<li><svg viewBox="0 0 32 32" aria-hidden="true">${CARA_ICONS[icon](path)}</svg><div><b>${escHtml(title)}</b>${escHtml(body)}</div></li>`)
    .join('');
}

let carouselItems = [];
let activeCarouselIdx = 5; // default 'supra-fit'

function scrollCarouselTo(idx, smooth = true) {
  if (!motorGeserEl || carouselItems.length === 0) return;
  const clamped = clamp(idx, 0, carouselItems.length - 1);
  const li = carouselItems[clamped];
  const targetLeft = li.offsetLeft + li.offsetWidth * 0.5 - motorGeserEl.clientWidth * 0.5;
  motorGeserEl.scrollTo({ left: Math.max(0, targetLeft), behavior: smooth ? 'smooth' : 'auto' });
  setActiveCarouselIdx(clamped);
}

function setActiveCarouselIdx(idx) {
  if (carouselItems.length === 0) return;
  activeCarouselIdx = clamp(idx, 0, carouselItems.length - 1);
  carouselItems.forEach((li, i) => li.classList.toggle('aktif', i === activeCarouselIdx));
  const id = carouselItems[activeCarouselIdx].dataset.id;
  selectedBike = BIKES.find((b) => b.id === id) || BIKES[0];
  try { localStorage.setItem('nyelip.motor', selectedBike.id); } catch {}
  if (btnBikePrev) btnBikePrev.disabled = activeCarouselIdx <= 0;
  if (btnBikeNext) btnBikeNext.disabled = activeCarouselIdx >= carouselItems.length - 1;
  // Show BARU badge above left arrow if there are new heavy vehicles (.anyar) to the left
  if (capBaruEl) {
    const anyNewLeft = carouselItems.some((li, i) => i < activeCarouselIdx && li.classList.contains('anyar'));
    capBaruEl.hidden = !anyNewLeft;
  }
}

function initMenuUI() {
  // Restore persisted settings, player name, and vehicle
  try {
    const savedName = localStorage.getItem('nyelip.nama');
    if (savedName && playerNameInput) playerNameInput.value = savedName;
    const savedSetelan = JSON.parse(localStorage.getItem('nyelip.setelan') || 'null');
    if (savedSetelan) {
      if (PEKA_MUL[savedSetelan.peka]) prefs.peka = savedSetelan.peka;
      if (['otomatis', 'hemat', 'mentok'].includes(savedSetelan.kualitas)) prefs.kualitas = savedSetelan.kualitas;
      if (savedSetelan.musik === '0' || savedSetelan.musik === '1') prefs.musik = savedSetelan.musik;
      if (savedSetelan.cameraMode === 'fpv' || savedSetelan.cameraMode === 'chase') cameraMode = savedSetelan.cameraMode;
    }
  } catch {}

  sound.setMusicEnabled(prefs.musik === '1');
  applyGraphicsQuality();
  syncSoundIcons();

  // Sync Pause #setelan radios with restored prefs
  if (setelanForm) {
    const rPeka = setelanForm.querySelector(`input[name="peka"][value="${prefs.peka}"]`);
    if (rPeka) rPeka.checked = true;
    const rKual = setelanForm.querySelector(`input[name="kualitas"][value="${prefs.kualitas}"]`);
    if (rKual) rKual.checked = true;
    const rMus = setelanForm.querySelector(`input[name="musik"][value="${prefs.musik}"]`);
    if (rMus) rMus.checked = true;
    setelanForm.addEventListener('change', (e) => {
      const t = e.target;
      if (!t || t.type !== 'radio') return;
      sound.playClick();
      if (t.name === 'pandang-jeda') {
        setCameraMode(t.value, true);
      } else if (t.name === 'peka' && PEKA_MUL[t.value]) {
        prefs.peka = t.value;
        savePrefs();
      } else if (t.name === 'kualitas') {
        prefs.kualitas = t.value;
        applyGraphicsQuality();
        savePrefs();
      } else if (t.name === 'musik') {
        prefs.musik = t.value;
        sound.setMusicEnabled(t.value === '1');
        savePrefs();
      }
    });
  }
  syncCameraRadios();

  // Setup scroll-snap vehicle carousel (#motor-geser)
  if (motorGeserEl) {
    carouselItems = Array.from(motorGeserEl.querySelectorAll('li.motor'));
    let savedMotor = 'supra-fit';
    try { savedMotor = localStorage.getItem('nyelip.motor') || 'supra-fit'; } catch {}
    const initIdx = Math.max(0, carouselItems.findIndex((li) => li.dataset.id === savedMotor));
    setActiveCarouselIdx(initIdx);
    requestAnimationFrame(() => scrollCarouselTo(initIdx, false));

    let scrollRaf = 0;
    motorGeserEl.addEventListener('scroll', () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = 0;
        const center = motorGeserEl.scrollLeft + motorGeserEl.clientWidth * 0.5;
        let bestIdx = activeCarouselIdx;
        let bestDist = Infinity;
        for (let i = 0; i < carouselItems.length; i++) {
          const li = carouselItems[i];
          const d = Math.abs(li.offsetLeft + li.offsetWidth * 0.5 - center);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        }
        if (bestIdx !== activeCarouselIdx) {
          setActiveCarouselIdx(bestIdx);
          sound.playClick();
        }
      });
    }, { passive: true });

    carouselItems.forEach((li, i) => {
      li.addEventListener('click', () => {
        if (i !== activeCarouselIdx) {
          sound.playClick();
          scrollCarouselTo(i, true);
        }
      });
    });

    motorGeserEl.addEventListener('keydown', (e) => {
      if (e.code === 'ArrowLeft') { e.preventDefault(); sound.playClick(); scrollCarouselTo(activeCarouselIdx - 1, true); }
      if (e.code === 'ArrowRight') { e.preventDefault(); sound.playClick(); scrollCarouselTo(activeCarouselIdx + 1, true); }
    });
  }

  btnBikePrev?.addEventListener('click', () => {
    if (activeCarouselIdx > 0) {
      sound.playClick();
      scrollCarouselTo(activeCarouselIdx - 1, true);
      if (gameState === 'menu') sound.setMusic('menu', selectedBike.engineCue || 'mesin_bebek');
    }
  });
  btnBikeNext?.addEventListener('click', () => {
    if (activeCarouselIdx < carouselItems.length - 1) {
      sound.playClick();
      scrollCarouselTo(activeCarouselIdx + 1, true);
      if (gameState === 'menu') sound.setMusic('menu', selectedBike.engineCue || 'mesin_bebek');
    }
  });

  if (citySelectorEl) {
    for (const btn of citySelectorEl.querySelectorAll('[data-city]')) {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.city;
        if (!CITIES[cid]) return;
        sound.playClick();
        for (const b of citySelectorEl.querySelectorAll('[data-city]')) b.removeAttribute('aria-current');
        btn.setAttribute('aria-current', 'page');
        loadCity(cid);
      });
    }
  }

  cameraToggleEl?.addEventListener('change', (e) => {
    const t = e.target;
    if (t && t.name === 'pandang-menu') setCameraMode(t.value);
  });

  playerNameInput?.addEventListener('input', () => {
    try { localStorage.setItem('nyelip.nama', playerNameInput.value.trim()); } catch {}
  });

  formMulai?.addEventListener('submit', (e) => {
    e.preventDefault();
    startRun();
  });

  // Leaderboard dialog (#screen-board)
  const openBoard = () => {
    sound.playClick();
    renderLeaderboard();
    openDialog(screenBoard);
  };
  btnBoard?.addEventListener('click', openBoard);
  btnResultBoard?.addEventListener('click', openBoard);
  btnCloseBoard?.addEventListener('click', () => { sound.playClick(); closeDialog(screenBoard); });
  tabHariEl?.addEventListener('click', () => { activeBoardTab = 'hari'; sound.playClick(); renderLeaderboard(); });
  tabSemuaEl?.addEventListener('click', () => { activeBoardTab = 'semua'; sound.playClick(); renderLeaderboard(); });
  screenBoard?.addEventListener('click', (e) => { if (e.target === screenBoard) closeDialog(screenBoard); });

  // Cara Main dialog (#screen-how)
  const openHow = () => {
    sound.playClick();
    renderHowToPlay();
    openDialog(screenHow);
  };
  btnHow?.addEventListener('click', openHow);
  btnResultHow?.addEventListener('click', openHow);
  btnCloseHow?.addEventListener('click', () => { sound.playClick(); closeDialog(screenHow); });
  btnCloseHowBottom?.addEventListener('click', () => { sound.playClick(); closeDialog(screenHow); });
  screenHow?.addEventListener('click', (e) => { if (e.target === screenHow) closeDialog(screenHow); });

  btnShareScore?.addEventListener('click', () => {
    sound.playClick();
    if (lastShareSummary && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(lastShareSummary).catch(() => {});
    }
    const label = btnShareScore.querySelector('b');
    if (label) {
      label.textContent = 'SKOR TERSALIN!';
      setTimeout(() => { label.textContent = 'SALIN SKOR'; }, 1800);
    }
  });

  btnSound?.addEventListener('click', toggleSound);
  btnHudSound?.addEventListener('click', toggleSound);

  // Draggable virtual thumbstick (#stik) matching original game touch/mouse control
  if (stikEl && stikTombolEl) {
    const maxR = 36;
    const updateStick = (clientX, clientY) => {
      const rect = stikEl.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      stikTombolEl.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      stickInput.steer = Math.abs(dx) < 5 ? 0 : clamp(dx / maxR, -1, 1);
      stickInput.gas = dy < -8;
      stickInput.brake = dy > 16;
      if (stickInput.brake && Math.abs(run.speed) < 0.3) run.canReverse = true;
    };
    const releaseStick = () => {
      stickInput.active = false;
      stickInput.pointerId = null;
      stickInput.gas = false;
      stickInput.brake = false;
      stickInput.steer = 0;
      stikEl.classList.remove('pegang');
      stikTombolEl.style.transform = '';
    };
    stikEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      stickInput.active = true;
      stickInput.pointerId = e.pointerId;
      stikEl.classList.add('pegang');
      try { stikEl.setPointerCapture(e.pointerId); } catch {}
      updateStick(e.clientX, e.clientY);
    });
    stikEl.addEventListener('pointermove', (e) => {
      if (!stickInput.active || e.pointerId !== stickInput.pointerId) return;
      e.preventDefault();
      updateStick(e.clientX, e.clientY);
    });
    stikEl.addEventListener('pointerup', releaseStick);
    stikEl.addEventListener('pointercancel', releaseStick);
  }

  setScreen('menu');
}

function addToast(text, kind = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = text;
  toastStack.prepend(el);
  while (toastStack.children.length > 4) toastStack.lastChild.remove();
  setTimeout(() => el.remove(), 2200);
}

function resetRailwayCrossing() {
  if (!railwayCrossing) return;
  railwayCrossing.triggered = false;
  railwayCrossing.t = 0;
  railwayCrossing.turun = 0;
  railwayCrossing.trainActive = false;
  railwayCrossing.trainX = -118;
  railwayCrossing.bellTimer = 0;
  railwayCrossing.passPlayed = false;
  railwayCrossing.stopToastShown = false;
  railwayCrossing.gatePivot.rotation.z = 1.35;
  railwayCrossing.trainGroup.visible = false;
  railwayCrossing.trainGroup.position.x = -118;
  if (railwayCrossing.lampLMat) railwayCrossing.lampLMat.color.set('#3b0909');
  if (railwayCrossing.lampRMat) railwayCrossing.lampRMat.color.set('#3b0909');
}

function spawnTraffic() {
  for (const m of trafficMeshes) scene.remove(m);
  trafficMeshes = [];

  // Instantiate game.js D3-faithful IDM traffic engine (3 fixed-meter lanes + LAJUR_TAMBAH + separate NPC bikes + branch traffic!)
  traffic = new TrafficEngine(activeRoute, spline, branchSplines, 1337 + Math.floor(Math.random() * 500));

  for (const car of traffic.cars) {
    const { group, brakeGlows, turnSignals } = createTrafficVehicleMesh(car.kind, textures, car.id);
    scene.add(group);
    trafficMeshes.push(group);
    car.mesh = group;
    car.brakeGlows = brakeGlows || [];
    car.turnSignals = turnSignals || [];
  }

  for (let i = 0; i < traffic.npcBikes.length; i++) {
    const nb = traffic.npcBikes[i];
    const { group } = createNpcBikeMesh(i, textures);
    scene.add(group);
    trafficMeshes.push(group);
    nb.mesh = group;
  }

  for (let i = 0; i < traffic.branchVehicles.length; i++) {
    const bt = traffic.branchVehicles[i];
    const built = bt.isOncoming
      ? createNpcDepanBikeMesh(i, textures)
      : createTrafficVehicleMesh(bt.kind, textures, bt.id);
    scene.add(built.group);
    trafficMeshes.push(built.group);
    bt.mesh = built.group;
  }
}

function startRun() {
  sound.init();
  sound.setCity(currentCityId);
  sound.setMusic('road', selectedBike.engineCue || 'mesin_bebek');
  sound.playStartGas();
  fpvManager.setVehicle({
    id: selectedBike.id,
    isHeavy: Boolean(selectedBike.heavy),
    heavyType: selectedBike.heavy || 'box'
  });
  if (playerMesh) scene.remove(playerMesh);
  playerMesh = createPlayerBikeMesh(selectedBike);
  scene.add(playerMesh);

  resetRailwayCrossing();
  for (const c of excavationCones) {
    c.knocked = false;
    c.mesh.rotation.x = 0;
  }

  run.s = 6;
  run.x = 3.75;
  run.speed = 4;
  run.steerSmooth = 0;
  run.gear = 1;
  run.rpm = 0.2;
  run.lean = 0;
  run.elapsed = 0;
  run.bonusNyelip = 0;
  run.bonusPush = 0;
  run.bonusTemuan = 0;
  run.penalties = 0;
  run.nyelipCount = 0;
  run.gesekCount = 0;
  run.tabrakCount = 0;
  run.merahCount = 0;
  run.tilangCount = 0;
  run.orangCount = 0;
  run.klaksonCount = 0;
  run.trotoarSec = 0;
  run.onSidewalk = false;
  run.curbHoldT = 0;
  run.tollHoldT = 0;
  run.tollOpen = false;
  run.reverseHoldT = 0;
  run.canReverse = false;
  run.fallTimer = 0;
  run.tilangTimer = 0;
  run.invulnTimer = 0;
  run.swingTimer = 9;
  run.swingSide = 1;
  run.swingSwept = false;
  run.pushLoad = 0;
  run.combo = 0;
  run.maxCombo = 0;
  run.comboTimer = 0;
  run.crashCooldown = 0;
  run.hazardCooldown = 0;
  run.camShake = 0;
  run.sidewalkTick = 0;
  run.hornTimer = 3.5;
  run.chatterTimer = 5.5;
  run.foundCollectibles.clear();
  run.passedSignals.clear();
  run.finedTollGates.clear();
  run.hitPedestrians.clear();
  run.pushedCars.clear();
  run.takenBranches = [];
  run.activeBranch = null;
  run.promptedBranches.clear();
  run.pendingBranchChoice = null;
  run.currentPromptBranch = null;
  run.didGas = false;
  run.didSteer = false;
  run.hintFadeAt = 8.0;
  input.gas = false;
  input.brake = false;
  input.left = false;
  input.right = false;
  branchPrompt.classList.add('hidden');
  toastStack.innerHTML = '';
  if (petunjukEl) {
    petunjukEl.classList.remove('hidden');
    petunjukEl.dataset.jenis = 'maju';
  }
  if (hudProgress) hudProgress.style.transform = 'scaleX(0)';
  if (hudDot) hudDot.style.transform = 'translateX(0%)';
  if (ruteNamaEl) ruteNamaEl.dataset.di = 'awal';
  if (hudLandmark) hudLandmark.textContent = activeRoute.dari;

  spawnTraffic();

  gameState = 'playing';
  setScreen('main');
  addToast(`Mulai dari ${activeRoute.dari}! Nyelip rapat = bonus poin.`, 'pos');
}

function pickBadgeTitle(total) {
  if (selectedBike.heavy === 'dozer' || selectedBike.heavy === 'excavator') {
    if (run.bonusPush >= 300) return { nama: 'TUKANG GUSUR', ket: 'Jalanan jadi milik proyek.' };
    if (run.elapsed < 165) return { nama: 'KONTRAKTOR KILAT', ket: 'Alat berat ngebut tanpa ampun.' };
    return { nama: 'OPERATOR TELADAN', ket: 'Pelan tapi pasti minggir semua.' };
  }
  if (selectedBike.heavy === 'box') {
    if (run.bonusPush >= 150) return { nama: 'KURIR DIKASIH JALAN', ket: 'Klakson satu koridor minggir.' };
    if (run.elapsed < 145) return { nama: 'KURIR KILAT', ket: 'Paket sampai sebelum maghrib.' };
    return { nama: 'SOPIR TELADAN', ket: 'Muatan aman sampai tujuan.' };
  }
  if (run.orangCount >= 3) return { nama: 'MUSUH PEJALAN KAKI', ket: 'Trotoar bukan sirkuit!' };
  if (run.tilangCount >= 2) return { nama: 'LANGGANAN TILANG', ket: 'Dompet menipis kena peluit.' };
  if (run.trotoarSec >= 10) return { nama: 'PENGHUNI TROTOAR', ket: 'Kaki lima pun jadi jalur cepat.' };
  if (run.tabrakCount >= 6) return { nama: 'KOLEKTOR PENYOK', ket: 'Tukang ketok magic nunggu di rumah.' };
  if (run.gesekCount >= 14) return { nama: 'SENIMAN BARET', ket: 'Tanda tangan lo ada di semua spion.' };
  if (run.klaksonCount >= 30) return { nama: 'KANG KLAKSON', ket: 'Lampunya tetep merah, tapi rame.' };
  if (run.foundCollectibles.size >= 5) return { nama: 'DETEKTIF KAKI LIMA', ket: 'Macet malah jadi jalan-jalan.' };
  if (run.takenBranches.length >= 2) return { nama: 'ANAK GANG', ket: 'Peta aja nanya jalan ke lo.' };
  if (run.maxCombo >= 15 && run.tabrakCount <= 5) return { nama: 'MESIN KOMBO', ket: 'Nyelip sekali nggak cukup buat lo.' };
  if (run.nyelipCount >= 40 && run.tabrakCount <= 3) return { nama: 'RAJA SELAP-SELIP', ket: 'Celah setipis tisu aja lo sikat.' };
  if (total >= 10500 && run.tabrakCount === 0 && run.merahCount === 0) return { nama: `LEGENDA ${activeRoute.name.toUpperCase()}`, ket: 'Mulus tanpa dosa.' };
  if (total <= 2000) return { nama: 'MODAL HABIS DI JALAN', ket: 'Yang penting selamat sampai tujuan.' };
  if (run.tabrakCount === 0 && run.merahCount === 0) return { nama: 'WARGA BAIK-BAIK', ket: 'Patuh rambu, hati tenang.' };
  return { nama: 'PEJUANG JAM PULANG', ket: 'Bertahan hidup menembus macet.' };
}

function makeBarcodeCss(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const stops = [];
  let pos = 0;
  for (let i = 0; i < 42 && pos < 100; i++) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const w = 1 + (h % 3);
    const col = i % 2 === 0 ? '#24222b' : 'transparent';
    const next = Math.min(100, pos + w * 1.45);
    stops.push(`${col} ${pos.toFixed(1)}% ${next.toFixed(1)}%`);
    pos = next;
  }
  return `linear-gradient(90deg, ${stops.join(',')})`;
}

function finishRun() {
  gameState = 'finished';
  fpvManager.hideAll();
  sound.setMusic(null);
  sound.playFinish();

  const timePenalty = Math.round(run.elapsed * (activeRoute.detik || 30));
  const bonusMove = selectedBike.heavy ? Math.min(2000, run.bonusPush) : Math.min(3500, run.bonusNyelip);
  const sidewalkPenalty = Math.round(run.trotoarSec * 40);
  const totalPenalties = run.penalties + sidewalkPenalty;
  const total = Math.max(0, run.baseScore - timePenalty + bonusMove + run.bonusTemuan - totalPenalties);

  const mins = Math.floor(run.elapsed / 60);
  const tenths = Math.floor(run.elapsed * 10 + 1e-6);
  const secWhole = Math.floor(tenths / 10) % 60;
  const secDec = tenths % 10;
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secWhole).padStart(2, '0')},${secDec}`;

  const driverName = (playerNameInput?.value || '').trim().toUpperCase() || 'ANONIM';
  const badge = pickBadgeTitle(total);
  const entryId = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  lastRunEntryId = entryId;
  const rank = saveScoreToBoard(currentCityId, {
    id: entryId,
    name: driverName,
    bike: selectedBike.name,
    time: timeStr,
    total,
    date: getTodayKey()
  });

  lastShareSummary = `NYELIP! ${activeRoute.name} — ${driverName} naik ${selectedBike.name} | Waktu ${timeStr} | Total ${total.toLocaleString('id-ID')} poin (#${rank}, ${badge.nama})`;

  // Render exact authentic thermal receipt (.kertas.struk)
  if (strukEl) {
    const now = new Date();
    const p2 = (n) => String(n).padStart(2, '0');
    const stampDate = `${activeRoute.name}, ${p2(now.getDate())}/${p2(now.getMonth() + 1)}/${now.getFullYear()} ${p2(now.getHours())}:${p2(now.getMinutes())}`;
    const row = (label, val, cls = '') => `<div class="baris${cls ? ' ' + cls : ''}"><span>${escHtml(label)}</span><i></i><b>${escHtml(val)}</b></div>`;

    const idRows = [
      row('Nama', driverName),
      row(selectedBike.heavy ? 'Naik' : 'Motor', selectedBike.name),
      row('Rute', `${activeRoute.dari} ke ${activeRoute.sampai}`),
      run.takenBranches.length ? row('Lewat', run.takenBranches.join(', ')) : '',
      row('Waktu', timeStr)
    ].join('');

    const totalCol = activeRoute.collectibles?.length || 10;
    const itemRows = [
      row('Modal awal', run.baseScore.toLocaleString('id-ID')),
      row(`Waktu (${activeRoute.detik || 30}/dtk)`, `-${timePenalty.toLocaleString('id-ID')}`, 'turun'),
      bonusMove > 0
        ? row(
            selectedBike.heavy === 'box'
              ? 'Dikasih jalan'
              : selectedBike.heavy
                ? 'Buka jalan (alat berat)'
                : `Nyelip tipis (${run.nyelipCount}x, maks x${run.maxCombo})`,
            `+${bonusMove.toLocaleString('id-ID')}`,
            'naik'
          )
        : '',
      run.bonusTemuan > 0
        ? row(`Barang langka (${run.foundCollectibles.size}/${totalCol})`, `+${run.bonusTemuan.toLocaleString('id-ID')}`, 'naik')
        : '',
      sidewalkPenalty > 0 ? row(`Naik trotoar (${run.trotoarSec.toFixed(1)} dtk)`, `-${sidewalkPenalty.toLocaleString('id-ID')}`, 'turun') : '',
      run.gesekCount > 0 ? row(`Gesek (${run.gesekCount}x)`, `-${(run.gesekCount * 40).toLocaleString('id-ID')}`, 'turun') : '',
      run.tabrakCount > 0 ? row(`Tabrak (${run.tabrakCount}x)`, `-${(run.tabrakCount * 250).toLocaleString('id-ID')}`, 'turun') : '',
      run.merahCount > 0 ? row(`Lampu merah (${run.merahCount}x)`, `-${(run.merahCount * 500).toLocaleString('id-ID')}`, 'turun') : '',
      run.tilangCount > 0 ? row(`${activeRoute.tilangLabel} (${run.tilangCount}x)`, `-${(run.tilangCount * 1000).toLocaleString('id-ID')}`, 'turun') : '',
      run.orangCount > 0 ? row(`Nyenggol orang (${run.orangCount}x)`, `-${(run.orangCount * 200).toLocaleString('id-ID')}`, 'turun') : ''
    ].join('');

    const barcodeBg = makeBarcodeCss(driverName + total + timeStr);
    strukEl.innerHTML = `
      <h2 id="struk-judul">NYELIP!</h2>
      <div class="tengah">STRUK PERJALANAN</div>
      <div class="tengah">${escHtml(stampDate)}</div>
      <hr />
      <div class="identitas">${idRows}</div>
      <hr />
      ${itemRows}
      <hr class="tebal" />
      <div class="baris total"><span>TOTAL</span><i></i><b>${total.toLocaleString('id-ID')}</b></div>
      <div class="gelar"><b>${escHtml(badge.nama)}</b><span>${escHtml(badge.ket)}</span></div>
      <div class="struk-kaki">
        <div>
          <div class="garis-batang" style="background:${barcodeBg}"></div>
          Macet yang sudah dilewati tidak dapat dikembalikan.
        </div>
        <div class="cap">
          <div class="stempel">PERINGKAT<b>#${rank}</b></div>
        </div>
      </div>
    `;
    if (cetakEl) cetakEl.scrollTop = 0;
  }

  setScreen('hasil');
}

function chooseBranch(choice) {
  if (!run.currentPromptBranch) return;
  run.pendingBranchChoice = choice;
  btnBranchLeft.classList.toggle('dipilih', choice === 'left');
  btnBranchStraight.classList.toggle('dipilih', choice === 'straight');
  sound.playClick();
  if (choice === 'left') {
    addToast(`Siap belok kiri: ${run.currentPromptBranch.leftTitle}!`, 'pos');
  }
}

function updateGame(dt) {
  run.elapsed += dt;
  const inAlley = Boolean(run.activeBranch && run.activeBranch.def.surface === 'gang');
  const inKolong = Boolean(run.activeBranch && run.activeBranch.def.id === 'kolong');
  sound.setAmbienceZone(inAlley ? 'gang' : inKolong ? 'kolong' : 'macet');

  run.hornTimer -= dt;
  if (run.hornTimer <= 0) {
    run.hornTimer = 3.0 + Math.random() * 4.5;
    sound.playRandomTrafficHorn(inAlley);
  }
  run.chatterTimer -= dt;
  if (run.chatterTimer <= 0) {
    run.chatterTimer = 6.0 + Math.random() * 6.5;
    sound.playRandomStreetChatter(inAlley, run.s < 420);
  }
  if (run.crashCooldown > 0) run.crashCooldown -= dt;
  if (run.hazardCooldown > 0) run.hazardCooldown -= dt;
  if (run.camShake > 0) run.camShake = Math.max(0, run.camShake - dt * 2.8);
  particles.update(dt);
  if (run.comboTimer > 0) {
    run.comboTimer -= dt;
    if (run.comboTimer <= 0) {
      run.combo = 0;
    }
  }

  // Update traffic signals visuals (Red + Yellow + Green, exact game.js 2.5s yellow cycle!)
  for (const sv of signalVisuals) {
    const ph = getSignalPhase(sv.sig, run.elapsed);
    sv.redMat.color.set(ph.state === 'merah' ? '#ff2a2a' : '#3b0b0b');
    if (sv.yellowMat) sv.yellowMat.color.set(ph.state === 'kuning' ? '#facc15' : '#3b3008');
    sv.greenMat.color.set(ph.state === 'hijau' ? '#1fe07a' : '#0b3b1e');
  }

  // Helper: check whether current vehicle physically fits into a branch (`muatDi` from game.js!)
  const vehicleFitsBranch = (br) => {
    if (!selectedBike.heavy) return true;
    const isAlat = selectedBike.heavy === 'dozer' || selectedBike.heavy === 'excavator';
    return br.surface === 'aspal' && br.width >= (isAlat ? 5.0 : 3.3);
  };

  // Branch (Jalan Tikus) prompt & smooth fork-entry handling
  if (!run.activeBranch) {
    for (const br of activeRoute.branches) {
      if (!vehicleFitsBranch(br)) continue;
      if (!run.promptedBranches.has(br.id) && run.s >= br.promptStartS && run.s < br.branchAtS + 16) {
        run.promptedBranches.add(br.id);
        run.currentPromptBranch = br;
        run.pendingBranchChoice = 'straight';
        branchLeftTitle.textContent = br.leftTitle;
        branchLeftDesc.textContent = br.leftDesc;
        branchStraightTitle.textContent = br.straightTitle;
        branchStraightDesc.textContent = br.straightDesc;
        btnBranchLeft.classList.remove('dipilih');
        btnBranchStraight.classList.add('dipilih');
        branchPrompt.classList.remove('hidden');
      }
    }
  }

  if (run.currentPromptBranch && !run.activeBranch) {
    const br = run.currentPromptBranch;
    const forkEnd = br.branchAtS + 16;
    const frac = clamp((forkEnd - run.s) / (forkEnd - br.promptStartS), 0, 1);
    branchTimerBar.style.transform = `scaleX(${frac})`;

    const inForkZone = run.s >= br.branchAtS - 10 && run.s <= forkEnd + 4;
    const choseLeftAtMouth = run.pendingBranchChoice === 'left' && run.s >= br.branchAtS - 6;
    const steeredLeftIntoMouth = inForkZone && (run.x < 1.25 || ((input.left || stickInput.steer < -0.25) && run.x < 2.6));

    if ((choseLeftAtMouth || steeredLeftIntoMouth) && branchSplines.has(br.id)) {
      branchPrompt.classList.add('hidden');
      const bSpline = branchSplines.get(br.id);
      // Project current world (x, z) onto bSpline for seamless entry (no teleport jump!)
      const curP = spline.pointAt(run.s, run.x);
      let bestI = 0;
      let bestD2 = Infinity;
      const maxProbe = Math.min(bSpline.count, 30);
      for (let i = 0; i < maxProbe; i++) {
        const dx = bSpline.px[i] - curP.x;
        const dz = bSpline.pz[i] - curP.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestI = i;
        }
      }
      const entryS = bestI * bSpline.step;
      run.activeBranch = { def: br, spline: bSpline, s: entryS };
      run.x = 0;
      run.onSidewalk = false;
      run.currentPromptBranch = null;
      if (!run.takenBranches.includes(br.leftTitle)) run.takenBranches.push(br.leftTitle);
      addToast(`Belok kiri ke ${br.leftTitle}!`, 'pos');
    } else if (run.s > forkEnd + 4) {
      branchPrompt.classList.add('hidden');
      addToast(`Lurus di ${br.straightTitle}`, 'info');
      run.currentPromptBranch = null;
    }
  }

  // Update fall / tilang / invulnerability / excavator swing timers
  if (run.invulnTimer > 0) run.invulnTimer = Math.max(0, run.invulnTimer - dt);
  run.pushLoad = Math.max(0, run.pushLoad - dt * 2.5);
  if (run.swingTimer < 2.0) {
    run.swingTimer += dt;
    // Active sweep window [0.20s..0.52s] (B3 in game.js!)
    if (run.swingTimer >= 0.2 && run.swingTimer <= 0.52 && !run.swingSwept && traffic) {
      run.swingSwept = true;
      const swept = traffic.sweepExcavator({ s: run.s, x: run.x, activeBranch: run.activeBranch });
      if (swept > 0) {
        const pts = swept * 10;
        run.bonusPush = Math.min(2000, run.bonusPush + pts);
        run.combo += swept;
        run.maxCombo = Math.max(run.maxCombo, run.combo);
        run.comboTimer = 3.0;
        sound.playPushCar();
        addToast(`DIAYUN x${swept}! +${pts}`, 'pos');
      }
    }
  }

  // Handle fall recovery (`mode === "jatuh"`, 1.7s bike / 1.25s box -> `bangun()` to clear gap + 1.6s invuln!)
  const isFalling = run.fallTimer > 0;
  const isTilang = run.tilangTimer > 0;
  if (isFalling) {
    run.fallTimer = Math.max(0, run.fallTimer - dt);
    run.speed = Math.max(0, run.speed - (selectedBike.heavy ? 12 : 14) * dt);
    if (run.fallTimer <= 0) {
      // `bangun()`: place in clearest lane gap with 1.6s invulnerability!
      run.speed = 0;
      run.invulnTimer = 1.6;
      run.onSidewalk = false;
      if (!run.activeBranch) {
        const rw = spline.widthAt(run.s);
        const slots = rw > 9.8 ? [0.65, 3.75, 7.05, rw - 0.65] : [0.65, 3.75, rw - 0.65];
        let bestX = slots[1];
        let bestClear = -1;
        for (const sx of slots) {
          let minD = 99;
          for (const c of traffic ? traffic.cars : []) {
            if (Math.abs(c.s - run.s) < c.L + 2.5) minD = Math.min(minD, Math.abs(c.x - sx) - c.B);
          }
          if (minD > bestClear) {
            bestClear = minD;
            bestX = sx;
          }
        }
        run.x = bestX;
      }
    }
  }
  if (isTilang) {
    run.tilangTimer = Math.max(0, run.tilangTimer - dt);
    run.speed = Math.max(0, run.speed - 9 * dt);
    const rw = spline.widthAt(run.s);
    const backX = rw - (selectedBike.lebar || 0.36) - 0.4;
    run.x += (backX - run.x) * Math.min(1, dt * 4);
    if (run.tilangTimer <= 0) {
      run.tollOpen = false;
      run.invulnTimer = 1.6;
    }
  }

  // Dynamic top speed caps (matching game.js: sidewalk, gang, aspal branch, damaged road, heavy push load!)
  const inDamaged = !run.activeBranch && (activeRoute.damagedZones || []).some((z) => run.s >= z.a && run.s <= z.b);
  let topSpeedMs = selectedBike.topSpeedMs;
  if (run.activeBranch) {
    const isGang = run.activeBranch.def.surface === 'gang';
    topSpeedMs = Math.min(topSpeedMs, selectedBike.heavy ? (isGang ? 7.0 : 9.5) : (isGang ? 10.4 : 15.5));
  } else if (run.onSidewalk) {
    topSpeedMs = Math.min(topSpeedMs, selectedBike.id === 'klx' ? 10.4 : 7.8);
  }
  if (inDamaged) {
    topSpeedMs = Math.min(topSpeedMs, selectedBike.id === 'klx' ? 8.6 : selectedBike.heavy ? 7.0 : 6.1);
    if (run.speed > 2) run.camShake = Math.max(run.camShake, 0.22);
  }
  if (selectedBike.heavy && run.pushLoad > 0) {
    topSpeedMs /= 1 + (selectedBike.heavy === 'dozer' ? 0.24 : 0.42) * run.pushLoad;
  }

  const speedFrac = clamp(run.speed / Math.max(topSpeedMs, 1), 0, 1);
  const isCvt = !selectedBike.gears;
  const maxGears = selectedBike.gears || 1;
  const targetGear = isCvt ? 1 : clamp(Math.floor(speedFrac * maxGears) + 1, 1, maxGears);

  // Fuse keyboard + virtual thumbstick inputs
  const gasOn = input.gas || stickInput.gas;
  const brakeOn = input.brake || stickInput.brake;
  const rawSteerInput = (input.left || input.right) ? ((input.right ? 1 : 0) - (input.left ? 1 : 0)) : stickInput.steer;

  if (gasOn) run.didGas = true;
  if (Math.abs(rawSteerInput) > 0.15) run.didSteer = true;
  if (run.didGas && run.didSteer && run.hintFadeAt > run.elapsed + 1.8) {
    run.hintFadeAt = run.elapsed + 1.8;
  }
  if (petunjukEl && !petunjukEl.classList.contains('hidden') && run.elapsed >= run.hintFadeAt) {
    petunjukEl.classList.add('hidden');
  }

  if (!isCvt && targetGear !== run.gear) {
    if (targetGear > run.gear && gasOn) {
      run.shiftDip = 0.12;
      sound.playShiftKick();
    }
    run.gear = targetGear;
  }
  if (run.shiftDip > 0) run.shiftDip = Math.max(0, run.shiftDip - dt);

  let targetRpm = 0.15;
  if (isCvt) {
    targetRpm = 0.18 + speedFrac * 0.78 + (gasOn ? 0.12 : 0);
  } else {
    const gSpan = 1 / maxGears;
    const gBase = (run.gear - 1) * gSpan;
    const inGearFrac = clamp((speedFrac - gBase) / gSpan, 0, 1);
    targetRpm = 0.26 + inGearFrac * 0.74;
  }
  run.rpm += (targetRpm - run.rpm) * Math.min(1, dt * 12);

  // Authentic game.js longitudinal physics + deliberate 0.35s hold reverse (no accidental brake-to-reverse!)
  if (!isFalling && !isTilang) {
    if (gasOn) {
      const shiftMul = run.shiftDip > 0 ? 0.3 : 1.0;
      const accelCurve = selectedBike.accel * (0.35 + 0.65 * (1 - clamp(run.speed / Math.max(topSpeedMs, 1), 0, 1))) * (run.speed < 2 ? 0.85 : 1);
      run.speed += accelCurve * shiftMul * dt;
      run.reverseHoldT = 0;
    } else if (brakeOn) {
      if (run.speed > 0.25) {
        const brakeRate = selectedBike.brake || 8.5;
        if (run.speed > 9 && run.hazardCooldown <= 0 && Math.random() < 0.08) {
          sound.playBrakeScreech();
        }
        run.speed = Math.max(0, run.speed - brakeRate * dt);
        run.reverseHoldT = 0;
        run.canReverse = false;
      } else if (run.canReverse) {
        run.reverseHoldT += dt;
        if (run.reverseHoldT > 0.35) {
          const maxRev = selectedBike.heavy ? -1.5 : -1.3;
          run.speed = Math.max(maxRev, run.speed - 2.6 * dt);
        }
      }
    } else {
      run.reverseHoldT = 0;
      if (Math.abs(run.speed) < 0.3) run.canReverse = true;
      if (run.speed > 0) {
        const coast = Math.min(3.3, 0.6 + run.speed * 0.22);
        run.speed = Math.max(0, run.speed - coast * dt);
      } else if (run.speed < 0) {
        run.speed = Math.min(0, run.speed + 4.5 * dt);
      }
    }
    run.speed = clamp(run.speed, selectedBike.heavy ? -1.5 : -1.3, topSpeedMs);
  }

  // Smoothed steering (`kx` from game.js) + speed-coupled lateral cap + Pause menu `peka` sensitivity!
  const rawSteer = (isFalling || isTilang) ? 0 : rawSteerInput;
  run.steerSmooth += (rawSteer - run.steerSmooth) * Math.min(1, dt * (rawSteer ? 9 : 16));
  const absV = Math.abs(run.speed);
  const pekaMul = PEKA_MUL[prefs.peka] || 1.0;
  const latCap = absV < 0.3 && !gasOn ? 0 : Math.min(selectedBike.handling, 0.85 + 0.46 * absV) * pekaMul;
  const latVel = run.steerSmooth * latCap;
  run.x += latVel * dt;
  run.lean += (run.steerSmooth * -0.34 - run.lean) * Math.min(1, dt * 10);

  const prevS = run.s;
  const prevBranchS = run.activeBranch ? run.activeBranch.s : 0;
  const pHalfW = selectedBike.lebar || 0.36;
  const pHalfL = selectedBike.panjang || 0.95;

  if (run.activeBranch) {
    const br = run.activeBranch;
    const halfW = br.def.width * 0.5 - pHalfW - 0.1;
    run.x = clamp(run.x, -halfW, halfW);
    br.s = Math.max(0, br.s + run.speed * dt);
    const brFrac = clamp(br.s / br.spline.length, 0, 1);
    run.s = br.def.branchAtS + brFrac * (br.def.rejoinAtS - br.def.branchAtS);
    if (br.s >= br.spline.length) {
      addToast(`Keluar dari ${br.def.leftTitle} -> ${activeRoute.name}`, 'info');
      run.s = br.def.rejoinAtS;
      run.x = Math.max(pHalfW + 0.4, 1.4);
      run.activeBranch = null;
    }
  } else {
    const roadW = spline.widthAt(run.s);
    const swW = spline.sidewalkAt(run.s);
    const nearMouth = activeRoute.branches.some((b) => Math.abs(run.s - b.branchAtS) < 14 || Math.abs(run.s - b.rejoinAtS) < 14);
    const canClimbSw = !selectedBike.heavy && swW > 0.3 && !nearMouth;

    // Deliberate 0.24s curb resistance before climbing sidewalk (prevents accidental curb hops; heavy vehicles blocked!)
    if (canClimbSw && !run.onSidewalk) {
      if (run.steerSmooth < -0.3 && run.x < pHalfW + 0.35) {
        run.curbHoldT += dt;
      } else {
        run.curbHoldT = Math.max(0, run.curbHoldT - dt * 2);
      }
      if (run.curbHoldT >= 0.24 && run.x < 0.1) {
        run.onSidewalk = true;
        run.speed *= 0.84;
        run.camShake = Math.max(run.camShake, 0.35);
        sound.playSidewalkClimb(false);
      }
    } else if (run.onSidewalk && (!canClimbSw || run.x >= -0.08)) {
      run.onSidewalk = false;
      run.curbHoldT = 0;
      run.speed *= 0.95;
      sound.playSidewalkClimb(true);
    }

    const minX = run.onSidewalk ? -swW + pHalfW + 0.15 : (canClimbSw && run.curbHoldT >= 0.24 ? -swW + pHalfW + 0.15 : pHalfW + 0.05);

    // Deliberate 0.25s right-hold to enter a toll gate / Surabaya flyover ramp (`tolBuka` from game.js!)
    const inTollZoneIdx = (activeRoute.tollGates || []).findIndex(([ta, tb]) => run.s >= ta && run.s <= tb);
    if (inTollZoneIdx >= 0 && !isTilang) {
      if (run.steerSmooth > 0.5 && run.x > roadW - pHalfW - 0.45) {
        run.tollHoldT += dt;
        if (run.tollHoldT > 0.25) run.tollOpen = true;
      } else {
        run.tollHoldT = 0;
      }
    } else if (!isTilang) {
      run.tollHoldT = 0;
      run.tollOpen = false;
    }

    const maxX = run.tollOpen ? roadW + 3.5 : roadW - pHalfW - 0.1;
    run.x = clamp(run.x, minX, maxX);

    // Trigger tilang ONLY when player deliberately drives past the road edge into the toll / flyover ramp!
    if (run.tollOpen && inTollZoneIdx >= 0 && !isTilang && run.x > roadW + 0.55) {
      run.tilangCount++;
      run.penalties += 1000;
      run.combo = 0;
      run.tilangTimer = 2.2;
      sound.playTollFine();
      addToast(`Kena tilang: ${activeRoute.tilangLabel}! -1.000`, 'neg');
    }

    // Continuous sidewalk penalty (-40/sec at ANY speed, matching game.js!)
    if (run.onSidewalk) {
      run.trotoarSec += dt;
      run.sidewalkTick += dt;
      if (run.sidewalkTick >= 1.0) {
        run.sidewalkTick -= 1.0;
        sound.playSidewalk();
        addToast('Naik trotoar! -40/dtk', 'neg');
      }
    }
    run.s = Math.max(0, run.s + run.speed * dt);
  }

  // Check red-light violations (ONLY on "merah", with white ETLE camera flash + kamera SFX + peluit!)
  if (!run.activeBranch) {
    for (const sig of activeRoute.signals) {
      if (!run.passedSignals.has(sig.id) && prevS < sig.s && run.s >= sig.s) {
        run.passedSignals.add(sig.id);
        const ph = getSignalPhase(sig, run.elapsed);
        if (ph.state === 'merah') {
          run.merahCount++;
          run.penalties += 500;
          run.combo = 0;
          triggerEtleFlash();
          sound.playRedLight();
          addToast(`Terobos ${sig.name} (ETLE)! -500`, 'neg');
        } else {
          addToast(`Lolos ${sig.name}!`, 'pos');
        }
      }
    }
  }

  // Event-triggered Authentic KRL Commuter Line Crossing (`gerakKereta` from game.js!)
  if (railwayCrossing) {
    const rc = railwayCrossing;
    const inKrlBranch = Boolean(run.activeBranch && run.activeBranch.def.id === rc.branchId);
    if (inKrlBranch && run.activeBranch.s > 38 && !rc.triggered) {
      rc.triggered = true;
      rc.t = 0;
      rc.bellTimer = 0;
      sound.playTrainBell();
      addToast('Awas palang kereta KRL nutup! Berhenti di garis stop.', 'info');
    }

    if (rc.triggered) {
      rc.t += dt;
      const closing = rc.t > 0.5 && rc.t < 15.5;
      rc.turun = clamp(rc.turun + (closing ? dt / 1.8 : -dt / 1.6), 0, 1);
      rc.gatePivot.rotation.z = (1 - rc.turun) * 1.35;

      // Alternating flashing red crossing lamps + periodic bell while gate is closed!
      if (rc.turun > 0.1) {
        const blinkA = Math.sin(run.elapsed * 8) > 0;
        rc.lampLMat.color.set(blinkA ? '#ff2424' : '#3b0909');
        rc.lampRMat.color.set(blinkA ? '#3b0909' : '#ff2424');
        rc.bellTimer += dt;
        if (closing && rc.bellTimer >= 3.6 && inKrlBranch) {
          rc.bellTimer = 0;
          sound.playTrainBell();
        }
      } else {
        rc.lampLMat.color.set('#3b0909');
        rc.lampRMat.color.set('#3b0909');
      }

      // Launch 5-coach KRL train at t=3.0s moving at 21 m/s from -118 to +190!
      if (rc.t > 3.0 && !rc.trainActive) {
        rc.trainActive = true;
        rc.trainX = -118;
        if (!rc.passPlayed) {
          rc.passPlayed = true;
          sound.playTrainPass();
        }
      }
      if (rc.trainActive) {
        rc.trainX += 21 * dt;
        rc.trainGroup.position.x = rc.trainX;
        rc.trainGroup.visible = rc.trainX < 195;
      }

      // SOLID BARRIER STOP: physically block player behind `palangS - 1.0` while gate is down (`turun > 0.45`)!
      if (inKrlBranch && rc.turun > 0.45) {
        const stopS = rc.palangS - pHalfL - 0.35;
        if (prevBranchS <= rc.palangS + 0.5 && run.activeBranch.s > stopS) {
          const hitSpd = run.speed;
          run.activeBranch.s = stopS;
          run.speed = 0;
          if (hitSpd > 7.5 && run.crashCooldown <= 0) {
            run.crashCooldown = 1.0;
            run.gesekCount++;
            run.penalties += 40;
            run.camShake = 0.45;
            sound.playScrape();
            addToast('Nabrak palang KRL! Tunggu kereta lewat.', 'neg');
          } else if (!rc.stopToastShown) {
            rc.stopToastShown = true;
            addToast('Berhenti! Tunggu kereta KRL lewat...', 'info');
          }
        }
      }
      // Secondary safety if player already crossed tracks while train passes
      if (inKrlBranch && rc.trainActive && rc.trainX > -20 && rc.trainX < 120 && Math.abs(run.activeBranch.s - rc.crossS) < 4.2 && run.crashCooldown <= 0) {
        run.crashCooldown = 1.4;
        run.fallTimer = 1.7;
        run.tabrakCount++;
        run.penalties += 250;
        run.combo = 0;
        run.speed = 0;
        sound.playCrash();
        addToast('Ketabrak KRL lewat! -250', 'neg');
      }
    }
  }

  // Step the game.js-faithful IDM TrafficEngine (GUARANTEED v >= 0, zero backwards cars, zero Antasari pileups!)
  if (traffic) {
    // Dozer & Excavator continuously ask cars immediately ahead to yield slightly (`beriJalan`)
    if ((selectedBike.heavy === 'dozer' || selectedBike.heavy === 'excavator') && !run.activeBranch && run.speed > 1.5) {
      traffic.yieldForHeavy({ s: run.s, x: run.x, halfW: pHalfW, halfL: pHalfL, activeBranch: null }, 3.5 + run.speed * 0.35, 1.0, 1.5);
    }

    traffic.step(dt, {
      s: run.s,
      x: run.x,
      speed: run.speed,
      halfW: pHalfW,
      halfL: pHalfL,
      activeBranch: run.activeBranch
    }, railwayCrossing);

    // Sync 3D meshes + dynamic brake lights + blinkers + player collisions / near-misses for CARS
    const isHeavyAlat = selectedBike.heavy === 'dozer' || selectedBike.heavy === 'excavator';
    for (const car of traffic.cars) {
      if (!car.mesh) continue;
      if (car.removed || Math.abs(car.s - run.s) > 280) {
        car.mesh.visible = false;
        continue;
      }
      car.mesh.visible = true;
      const cp = spline.pointAt(car.s, car.x);
      // Right-exit ramps stay on ground level (y=0.02) even when adjacent flyover begins climbing
      const carY = car.lepas ? 0.02 : cp.y;
      car.mesh.position.set(cp.x, carY, cp.z);
      // Turn car nose smoothly along its lateral velocity (exact game.js yaw formula so lane changes & right exits never crab-slide!)
      const rawYaw = Math.atan2(car.vx || 0, Math.max(car.v, 1.4)) * 0.85;
      const yawOff = car.beri > 0 ? clamp(rawYaw, -0.32, 0.32) : clamp(rawYaw, -0.58, 0.58);
      car.mesh.rotation.y = -(cp.heading + yawOff);

      // Brake lights & red asphalt glow only shine when braking/stopped (`car.rem > 0.35`)
      if (car.brakeGlows) {
        const showBrake = car.rem > 0.35;
        for (const bg of car.brakeGlows) bg.visible = showBrake;
      }
      // Blink turn signal only when car is actually signaling (`car.sein !== 0`)
      if (car.turnSignals && car.turnSignals.length > 0) {
        const blinkOn = car.sein !== 0 && Math.floor(run.elapsed * 3.5) % 2 === 0;
        for (let bi = 0; bi < car.turnSignals.length; bi++) {
          car.turnSignals[bi].visible = blinkOn && ((car.sein < 0 && bi === 0) || (car.sein > 0 && bi === 1));
        }
      }

      if (run.activeBranch || isFalling || isTilang) continue;

      const ds = Math.abs(car.s - run.s);
      const dx = Math.abs(car.x - run.x);
      const hitL = car.L + pHalfL;
      const hitW = car.B + pHalfW;

      if (ds < hitL && dx < hitW) {
        if (isHeavyAlat) {
          // Continuous smooth Dozer/Excavator pushing sideways + forward (`dorong`, NEVER backwards!)
          const side = car.x >= run.x ? 1 : -1;
          const weight = car.L > 4 ? 3.2 : car.B > 0.98 ? 2.0 : 1.0;
          run.pushLoad = Math.min(2.5, run.pushLoad + weight * 0.45);
          const pushLat = side * ((1.8 + 0.45 * Math.abs(run.speed)) / (weight > 2 ? 1.5 : 1.0)) * dt;
          const pushFwd = car.s > run.s ? Math.max(0.2, run.speed) * dt : 0;
          traffic.pushCar(car, pushLat, pushFwd, Math.max(2, run.speed));
          if (!run.pushedCars.has(car.id)) {
            run.pushedCars.add(car.id);
            run.bonusPush = Math.min(2000, run.bonusPush + 10);
            run.combo++;
            run.maxCombo = Math.max(run.maxCombo, run.combo);
            run.comboTimer = 3.0;
            run.camShake = Math.max(run.camShake, 0.22);
            sound.playPushCar();
            particles.emitSparks(cp.x, cp.y + 0.8, cp.z, 7);
            addToast('DORONG MINGGIR! +10', 'pos');
          }
        } else if (run.invulnTimer <= 0 && run.crashCooldown <= 0) {
          const closingSpeed = run.speed - car.v;
          const fallThresh = 6.2 + (selectedBike.tahan || 0.7) * 1.6;
          const latOverlap = hitW - dx;
          // Authentic game.js split: front high-speed hit -> `jatuh` (-250 + 1.7s fall), glance/low-speed -> `gesek` (-40)!
          if (closingSpeed > fallThresh && latOverlap > 0.14 && run.s < car.s + car.L * 0.5) {
            run.crashCooldown = 0.8;
            run.fallTimer = selectedBike.heavy ? 1.25 : 1.7;
            run.camShake = 0.6;
            run.speed = Math.min(run.speed, 5) * 0.45;
            run.combo = 0;
            run.tabrakCount++;
            run.penalties += 250;
            sound.playCrash();
            particles.emitSparks(playerMesh.position.x, playerMesh.position.y + 0.7, playerMesh.position.z, 12);
            addToast('Tabrak mobil! -250', 'neg');
          } else {
            run.crashCooldown = 0.75;
            run.camShake = 0.26;
            run.speed = Math.min(run.speed * 0.84, Math.max(car.v, 2.5));
            run.combo = 0;
            run.gesekCount++;
            run.penalties += 40;
            // Push player cleanly outside overlap
            run.x += (run.x < car.x ? -1 : 1) * Math.min(0.45, latOverlap + 0.08);
            sound.playScrape();
            particles.emitSparks(playerMesh.position.x, playerMesh.position.y + 0.65, playerMesh.position.z, 6);
            addToast('Gesek bodi mobil! -40', 'neg');
          }
        }
      } else if (!car.passedByPlayer && run.s > car.s + 0.6 && run.s < car.s + 6.0) {
        const minSpd = selectedBike.heavy === 'box' ? 5 : 7;
        if (run.speed > minSpd) {
          car.passedByPlayer = true;
          const clearance = dx - (car.B + pHalfW);
          const maxClear = selectedBike.heavy === 'box' ? 0.48 : Math.max(0.42, 0.72 - pHalfW);
          if (clearance > 0 && clearance < maxClear) {
            run.combo++;
            run.maxCombo = Math.max(run.maxCombo, run.combo);
            run.comboTimer = 3.0;
            if (selectedBike.heavy === 'box') {
              run.bonusPush = Math.min(2000, run.bonusPush + 5);
              addToast('DIKASIH JALAN! +5', 'pos');
            } else {
              run.nyelipCount++;
              const pts = 10 * Math.min(5, run.combo); // exact game.js: 10, 20, 30, 40, 50!
              run.bonusNyelip = Math.min(3500, run.bonusNyelip + pts);
              sound.playNearMiss(run.combo, car.kind);
              addToast(`NYELIP x${run.combo}! +${pts}`, 'pos');
            }
          }
        }
      }
    }

    // Sync 3D meshes + collisions for separate NPC MOTORCYCLES
    for (const nb of traffic.npcBikes) {
      if (!nb.mesh) continue;
      if (nb.removed || Math.abs(nb.s - run.s) > 220) {
        nb.mesh.visible = false;
        continue;
      }
      nb.mesh.visible = true;
      const np = spline.pointAt(nb.s, nb.x);
      nb.mesh.position.set(np.x, np.y + 0.02, np.z);
      nb.mesh.rotation.y = -np.heading;

      if (run.activeBranch || isFalling || isTilang || run.invulnTimer > 0) continue;
      const ds = Math.abs(nb.s - run.s);
      const dx = Math.abs(nb.x - run.x);
      if (ds < nb.L + pHalfL && dx < nb.B + pHalfW && run.crashCooldown <= 0) {
        run.crashCooldown = 0.75;
        run.camShake = 0.25;
        run.speed *= 0.82;
        run.gesekCount++;
        run.penalties += 40;
        run.combo = 0;
        sound.playScrape();
        addToast('Senggol motor lain! -40', 'neg');
      }
    }

    // Sync 3D meshes + collisions for BRANCH TRAFFIC
    for (const bt of traffic.branchVehicles) {
      if (!bt.mesh) continue;
      const bp = bt.spline.pointAt(bt.s, bt.x);
      bt.mesh.position.set(bp.x, bp.y + 0.05, bp.z);
      bt.mesh.rotation.y = -bp.heading;

      if (run.activeBranch && run.activeBranch.def.id === bt.branchId && !isFalling && run.invulnTimer <= 0) {
        const ds = Math.abs(bt.s - run.activeBranch.s);
        const dx = Math.abs(bt.x - run.x);
        const hitL = bt.L + pHalfL;
        const hitW = bt.B + pHalfW;

        if (ds < hitL && dx < hitW && run.crashCooldown <= 0) {
          const closing = bt.isOncoming ? run.speed + bt.v : run.speed - bt.v;
          if (closing > 6.2 + (selectedBike.tahan || 0.7) * 1.6) {
            run.crashCooldown = 0.8;
            run.fallTimer = 1.6;
            run.speed = 0;
            run.combo = 0;
            run.tabrakCount++;
            run.penalties += 250;
            sound.playCrash();
            addToast('Tabrak kendaraan di jalan tikus! -250', 'neg');
          } else {
            run.crashCooldown = 0.75;
            run.speed *= 0.75;
            run.gesekCount++;
            run.penalties += 40;
            sound.playScrape();
            addToast('Gesek di jalan tikus! -40', 'neg');
          }
        } else if (!bt.passedByPlayer && run.activeBranch.s > bt.s + 0.6 && run.activeBranch.s < bt.s + 5.5 && run.speed > 5.5) {
          bt.passedByPlayer = true;
          const clearance = dx - (bt.B + pHalfW);
          if (clearance > 0 && clearance < 0.85) {
            run.combo++;
            run.maxCombo = Math.max(run.maxCombo, run.combo);
            run.comboTimer = 3.0;
            run.nyelipCount++;
            const pts = 10 * Math.min(5, run.combo);
            run.bonusNyelip = Math.min(3500, run.bonusNyelip + pts);
            sound.playNearMiss(run.combo);
            addToast(`NYELIP GANG x${run.combo}! +${pts}`, 'pos');
          }
        }
      }
    }
  }

  // Check per-city road hazards (potholes, 5-bar rumble strips, solid excavations + knockable cones) & pedestrians on main road
  if (!run.activeBranch) {
    if (run.hazardCooldown <= 0 && run.speed > 3) {
      for (const ph of activeRoute.potholes || []) {
        const phS = Array.isArray(ph) ? ph[0] : ph.s;
        const phX = Array.isArray(ph) ? ph[1] : spline.widthAt(ph.s) * ph.xFrac;
        const phSz = Array.isArray(ph) ? (ph[2] || 1) : (ph.r || 1);
        if (Math.abs(run.s - phS) < 0.3 + 0.35 * phSz && Math.abs(run.x - phX) < 0.45 * phSz + pHalfW * 0.5) {
          run.hazardCooldown = 0.6;
          run.camShake = 0.45 + 0.15 * (phSz - 1);
          run.speed *= selectedBike.id === 'klx' ? 0.97 : Math.max(0.65, 0.86 - 0.07 * (phSz - 1));
          sound.playPothole(phSz);
          particles.emitSplash(playerMesh.position.x, playerMesh.position.y + 0.2, playerMesh.position.z, 10);
          if (phSz > 1.2) addToast('Lubang gajah! Hati-hati!', 'neg');
          break;
        }
      }
      if (!run.onSidewalk) {
        for (const bs of activeRoute.speedBumps || []) {
          if (run.s >= bs - 0.5 && run.s <= bs + 5.0) {
            run.hazardCooldown = 0.16;
            run.camShake = Math.max(run.camShake, 0.22);
            sound.playRumbleStrip();
            break;
          }
        }
      }
    }

    // Solid collidable excavations (`GALIAN`) + knockable cones (`kresek`)
    for (const ex of activeRoute.excavations || []) {
      const exLen = ex.len || 36;
      if (run.s >= ex.s - pHalfL && run.s <= ex.s + exLen + pHalfL && run.x < 2.7 + pHalfW) {
        if (run.x < 2.2 && run.s < ex.s + 2 && run.speed > 7 && run.crashCooldown <= 0 && !isFalling) {
          run.crashCooldown = 1.0;
          run.fallTimer = 1.5;
          run.speed = 0;
          run.tabrakCount++;
          run.penalties += 250;
          run.combo = 0;
          sound.playCrash();
          addToast('Nabrak pembatas galian! -250', 'neg');
        } else {
          run.x = Math.max(run.x, 2.75 + pHalfW);
        }
      }
    }
    for (const cone of excavationCones) {
      if (!cone.knocked && Math.abs(run.s - cone.s) < 1.1 && Math.abs(run.x - cone.x) < 0.75 + pHalfW) {
        cone.knocked = true;
        cone.mesh.rotation.x = Math.PI * 0.45;
        run.speed *= 0.92;
        run.camShake = Math.max(run.camShake, 0.25);
        sound.playConeHit();
      }
    }

    // Sidewalk pedestrians: gentle walking + dodging + animal vs human hit rules (`ayam`/`kucing` = 0 penalty!)
    for (let pi = 0; pi < pedestrians.length; pi++) {
      const ped = pedestrians[pi];
      const dsPed = Math.abs(ped.s - run.s);
      if (dsPed > 80) continue;
      const dxPed = Math.abs(ped.x - run.x);
      if (run.x < 0.4) {
        if (!run.hitPedestrians.has(pi) && dsPed < 1.25 && dxPed < 0.55 + pHalfW && run.speed > 1.5) {
          run.hitPedestrians.add(pi);
          const pName = ped.normalSpec?.name || '';
          const isAnimal = pName === 'ayam' || pName === 'kucing';
          run.speed *= 0.35;
          run.camShake = 0.45;
          startlePedestrian(ped);
          if (isAnimal) {
            sound.playAnimal(pName);
            addToast(pName === 'kucing' ? 'Maaf ya, cing! (0 penalti)' : 'Maaf ya, yam! (0 penalti)', 'info');
          } else {
            run.orangCount++;
            run.penalties += 200;
            sound.playHitPedestrian();
            addToast('Nyenggol orang di trotoar! -200', 'neg');
          }
        } else if (!ped.startled && dsPed < 6 && dxPed < 1.6) {
          startlePedestrian(ped);
          sound.playSidewalk();
        }
      }
    }
  }

  // Check all 10 Rare Collectibles (`TEMUAN`, +150 pts each) using exact `(route, s, x)` + follow-up sounds!
  const totalCol = activeRoute.collectibles?.length || 10;
  for (const col of activeRoute.collectibles || []) {
    if (run.foundCollectibles.has(col.id)) continue;
    const onThisRoute = col.route === 'utama' ? !run.activeBranch : (run.activeBranch && run.activeBranch.def.id === col.route);
    if (!onThisRoute) continue;
    const curS = col.route === 'utama' ? run.s : run.activeBranch.s;
    const targetS = col.s || 20;
    const rTrig = (col.r || 2.0) + 1.1;
    const latOk = col.x == null || Math.abs(run.x - col.x) < rTrig + 1.8;
    if (Math.abs(curS - targetS) < rTrig && latOk) {
      run.foundCollectibles.add(col.id);
      run.bonusTemuan += 150;
      sound.playCollectible(col.id);
      addToast(`Nemu ${col.name}! (${run.foundCollectibles.size}/${totalCol}) +150`, 'pos');
    }
  }

  // Emit exhaust smoke puffs while accelerating
  run.exhaustTick += dt;
  if (gasOn && run.speed > 2 && run.exhaustTick > 0.16) {
    run.exhaustTick = 0;
    particles.emitExhaust(playerMesh.position.x, playerMesh.position.y + 0.35, playerMesh.position.z);
  }

  // Position player vehicle & camera along active spline (branch flush at 0.06, sidewalk at 0.20, road at 0.03)
  const activeSpline = run.activeBranch ? run.activeBranch.spline : spline;
  const activeS = run.activeBranch ? run.activeBranch.s : run.s;
  const p = activeSpline.pointAt(activeS, run.x);

  playerMesh.position.set(
    p.x,
    p.y + (run.activeBranch ? 0.06 : (run.onSidewalk ? 0.20 : 0.03)),
    p.z
  );
  playerMesh.rotation.y = -p.heading;
  playerMesh.rotation.z = 0;

  if (playerMesh.userData.updateRig) {
    // Rigged 3D heavy vehicle: Dozer & Excavator STAY VISIBLE in FPV (uMata0 culls interior cabin so blade/boom show outside windshield!)
    const showHeavyInFpv = selectedBike.heavy === 'dozer' || selectedBike.heavy === 'excavator';
    playerMesh.visible = cameraMode === 'chase' || showHeavyInFpv;
    if (playerMesh.userData.riderGroup) playerMesh.userData.riderGroup.visible = playerMesh.visible;
    playerMesh.userData.updateRig(dt, {
      speed: run.speed,
      steer: run.steerSmooth,
      lean: run.lean,
      shake: run.camShake,
      pushLoad: run.pushLoad,
      swingTime: run.swingTimer,
      swingSide: run.swingSide,
      time: run.elapsed,
      isFpv: cameraMode === 'fpv',
      light: inKolong ? 0.72 : 1.05,
      fogColor: inKolong ? '#584b49' : activeRoute.fogColor
    });
  } else {
    if (playerMesh.userData.setPose) {
      let poseKey = 'b';
      if (run.s >= activeRoute.finishS - 20) poseKey = 'menang';
      else if (isFalling || run.crashCooldown > 0.45) poseKey = 'jatuh';
      else if (Math.abs(run.speed) < 0.35) poseKey = 'diam';
      else if (run.steerSmooth < -0.18) poseKey = 'ki';
      else if (run.steerSmooth > 0.18) poseKey = 'ka';
      playerMesh.userData.setPose(poseKey);
    }
    playerMesh.visible = cameraMode === 'chase';
    if (playerMesh.userData.riderGroup) {
      playerMesh.userData.riderGroup.visible = cameraMode === 'chase';
    }
  }

  // Authentic game.js FOV & camera placement (chase: 48..53.5 deg, fpv: 57..62 deg)
  const speedBlend = clamp((run.speed - 5) / 15, 0, 1);
  const targetFov = cameraMode === 'fpv' ? (57 + speedBlend * 5) : (48 + speedBlend * 5.5);
  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();
  }
  const vibe = ((speedFrac >= 0.96 && gasOn) ? Math.sin(run.elapsed * 46) * 0.011 : 0)
    + (run.camShake > 0 ? Math.sin(run.elapsed * 58) * 0.14 * run.camShake : 0);

  const sinH = Math.sin(p.heading);
  const cosH = Math.cos(p.heading);
  if (cameraMode === 'chase') {
    const isGang = Boolean(run.activeBranch && run.activeBranch.def.surface === 'gang');
    const baseDist =
      selectedBike.heavy === 'excavator' ? 10.4
      : selectedBike.heavy === 'dozer' ? 9.8
      : selectedBike.heavy === 'box' ? 8.6
      : (isGang ? 5.2 : 6.4);
    const baseH =
      selectedBike.heavy === 'excavator' ? 4.6
      : selectedBike.heavy === 'dozer' ? 4.3
      : selectedBike.heavy === 'box' ? 3.8
      : (isGang ? 2.35 : 2.8);
    camera.position.set(
      playerMesh.position.x - sinH * (baseDist + speedBlend * 0.4),
      playerMesh.position.y + baseH + vibe,
      playerMesh.position.z + cosH * (baseDist + speedBlend * 0.4)
    );
    const look = activeSpline.pointAt(activeS + 12, run.x * 0.8);
    camera.lookAt(look.x, look.y + (selectedBike.heavy ? 1.45 : 1.0), look.z);
  } else {
    // True full-scale game.js `mata` driver eye position!
    const mata = selectedBike.heavy ? (HEAVY_EYE_OFFSET[selectedBike.heavy] || HEAVY_EYE_OFFSET.box) : [0, selectedBike.eyeH || 1.57, 0];
    const sideOff = mata[0];
    const eyeH = mata[1];
    const fwdOff = -mata[2]; // -Z is forward along spline (+sinH, -cosH)
    camera.position.set(
      playerMesh.position.x + cosH * sideOff + sinH * fwdOff,
      playerMesh.position.y + eyeH + vibe,
      playerMesh.position.z + sinH * sideOff - cosH * fwdOff
    );
    const look = activeSpline.pointAt(activeS + 26, run.x + sideOff * 0.5);
    camera.lookAt(look.x, look.y + eyeH - 0.14, look.z);
  }

  // Update WebGL FPV cockpit (motorcycle handlebars/mirrors/needles OR heavy cabin + 3D rotating steering wheel!)
  fpvManager.update(
    dt,
    {
      visible: cameraMode === 'fpv' && gameState === 'playing',
      speedMs: run.speed,
      maxSpeedMs: selectedBike.topSpeedMs,
      throttle: gasOn ? 1 : 0,
      steer: run.steerSmooth,
      latVel,
      lean: run.lean,
      bob: Math.sin(run.elapsed * 14) * 0.008 * speedFrac,
      shake: run.camShake,
      crashTilt: isFalling ? 0.72 : 0,
      inBranch: Boolean(run.activeBranch),
      light: inKolong ? 0.62 : 1.0
    },
    window.innerWidth,
    window.innerHeight,
    camera.fov,
    run.elapsed
  );
  skyDome.position.copy(camera.position);

  sound.updateEngine(run.rpm, true, speedFrac);

  // Update exact original HUD (split MM:SS,d clock, full-width route bar, combo bar, steering indicator, auto-hide .laju in FPV!)
  const tenths = Math.max(0, Math.floor(run.elapsed * 10 + 1e-6));
  const totalSec = Math.floor(tenths / 10);
  const mins = Math.floor(totalSec / 60);
  const secRem = totalSec % 60;
  if (hMenit) hMenit.textContent = String(mins).padStart(2, '0');
  if (hDetik) hDetik.textContent = String(secRem).padStart(2, '0');
  if (hPersepuluh) hPersepuluh.textContent = `,${tenths % 10}`;

  // Darken fog slightly when riding under Kolong Flyover (gelap effect!)
  if (scene.fog) {
    const targetFog = inKolong ? '#584b49' : (activeRoute.fogColor || '#bba5a3');
    scene.fog.color.lerp(new THREE.Color(targetFog), Math.min(1, dt * 4));
  }

  const liveBonus = selectedBike.heavy ? Math.min(2000, run.bonusPush) : Math.min(3500, run.bonusNyelip);
  const liveScore = Math.max(
    0,
    run.baseScore - Math.round(run.elapsed * (activeRoute.detik || 30)) + liveBonus + run.bonusTemuan - run.penalties - Math.round(run.trotoarSec * 40)
  );
  if (hudScore) hudScore.textContent = liveScore.toLocaleString('id-ID');

  const frac = clamp(run.s / activeRoute.finishS, 0, 1);
  const pct = Math.round(frac * 1000) / 10;
  if (hudProgress) hudProgress.style.transform = `scaleX(${frac})`;
  if (hudDot) hudDot.style.transform = `translateX(${pct}%)`;

  let landmarkName = activeRoute.landmarks[0].name;
  for (const lm of activeRoute.landmarks) {
    if (run.s >= lm.s) landmarkName = lm.name;
  }
  if (hudLandmark) hudLandmark.textContent = landmarkName;
  if (ruteNamaEl) {
    ruteNamaEl.dataset.di = landmarkName === activeRoute.dari ? 'awal' : landmarkName === activeRoute.sampai ? 'akhir' : '';
  }

  if (hudSpeed) hudSpeed.textContent = Math.round(Math.abs(run.speed) * 3.6);
  if (hArah) hArah.style.transform = `translateX(${Math.round(clamp(run.steerSmooth * 24, -24, 24))}px)`;
  document.documentElement.toggleAttribute('data-setang', cameraMode === 'fpv' && gameState === 'playing');

  if (hudCombo) hudCombo.classList.toggle('ada', run.combo > 1);
  if (hudComboVal && run.combo > 1) hudComboVal.textContent = `x${run.combo}`;
  if (hudComboBar && run.combo > 1) hudComboBar.style.transform = `scaleX(${clamp(run.comboTimer / 3.0, 0, 1)})`;

  if (run.s >= activeRoute.finishS) {
    finishRun();
  }
}

function triggerHornOrAction() {
  if (gameState !== 'playing') return;
  run.klaksonCount++;
  if (selectedBike.heavy === 'excavator') {
    if (run.swingTimer >= 1.15) {
      run.swingTimer = 0;
      run.swingSwept = false;
      run.swingSide = run.x > spline.widthAt(run.s) * 0.5 ? -1 : 1;
      sound.playExcavatorSwing();
      addToast('AYUN BUCKET!', 'pos');
    }
    return;
  }
  sound.playHorn(selectedBike.hornCue);
  if (traffic && !run.activeBranch) {
    if (selectedBike.heavy === 'box') {
      // Exact game.js Box horn: cars up to 34m ahead part to the sides for 5.5s!
      traffic.yieldForHeavy({ s: run.s, x: run.x, halfW: selectedBike.lebar || 0.86, halfL: selectedBike.panjang || 2.08, activeBranch: null }, 34, 5.5, 1.8);
      addToast('TIN TIN! Mobil depan minggir!', 'info');
    } else if (selectedBike.heavy === 'dozer') {
      traffic.yieldForHeavy({ s: run.s, x: run.x, halfW: selectedBike.lebar || 1.2, halfL: selectedBike.panjang || 2.35, activeBranch: null }, 14, 2.6, 2.1);
    } else {
      // Motorcycle horn makes nearby NPC bikes yield sideways (`kasihJalan`)
      for (const nb of traffic.npcBikes) {
        if (nb.s > run.s + 0.5 && nb.s < run.s + 14 && Math.abs(nb.x - run.x) < 1.2) {
          nb.geser = nb.x >= run.x ? 1.2 : -1.2;
        }
      }
    }
  }
}

// Keyboard & touch bindings (supports C/V camera, Space/H horn, window blur key reset!)
function clearInputs() {
  input.gas = false;
  input.brake = false;
  input.left = false;
  input.right = false;
  stickInput.active = false;
  stickInput.gas = false;
  stickInput.brake = false;
  stickInput.steer = 0;
  stikEl?.classList.remove('pegang');
  if (stikTombolEl) stikTombolEl.style.transform = '';
}

function pauseGame() {
  if (gameState !== 'playing') return;
  gameState = 'paused';
  clearInputs();
  sound.updateEngine(0, false);
  syncCameraRadios();
  setScreen('jeda');
}

function resumeGame() {
  if (gameState !== 'paused') return;
  gameState = 'playing';
  setScreen('main');
}

function returnToMenu() {
  gameState = 'menu';
  clearInputs();
  fpvManager.hideAll();
  sound.setMusic('menu', selectedBike.engineCue || 'mesin_bebek');
  setScreen('menu');
  requestAnimationFrame(() => scrollCarouselTo(activeCarouselIdx, false));
}

window.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (e.code === 'ArrowUp' || e.code === 'KeyW') input.gas = true;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') {
    if (!e.repeat && Math.abs(run.speed) < 0.3) run.canReverse = true;
    input.brake = true;
  }
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
  if ((e.code === 'Space' || e.code === 'KeyH') && gameState === 'playing') {
    e.preventDefault();
    triggerHornOrAction();
  }
  if ((e.code === 'KeyC' || e.code === 'KeyV') && gameState === 'playing') {
    setCameraMode(cameraMode === 'chase' ? 'fpv' : 'chase', true);
    addToast(`Kamera: ${cameraMode === 'chase' ? 'Dari belakang' : 'First person'}`);
  }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (gameState === 'playing') pauseGame();
    else if (gameState === 'paused') resumeGame();
  }
  if (e.code === 'KeyM') toggleSound();
  if (e.code === 'Digit1') chooseBranch('left');
  if (e.code === 'Digit2') chooseBranch('straight');
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowUp' || e.code === 'KeyW') input.gas = false;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') input.brake = false;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
});

window.addEventListener('blur', clearInputs);

for (const btn of document.querySelectorAll('[data-touch]')) {
  const action = btn.dataset.touch;
  const onDown = (e) => {
    e.preventDefault();
    btn.classList.add('tekan');
    if (action === 'horn') triggerHornOrAction();
    else {
      if (action === 'brake' && Math.abs(run.speed) < 0.3) run.canReverse = true;
      input[action] = true;
    }
  };
  const onUp = (e) => {
    e.preventDefault();
    btn.classList.remove('tekan');
    if (action !== 'horn') input[action] = false;
  };
  btn.addEventListener('pointerdown', onDown);
  btn.addEventListener('pointerup', onUp);
  btn.addEventListener('pointercancel', onUp);
  btn.addEventListener('pointerleave', onUp);
}

btnPause?.addEventListener('click', pauseGame);
btnResume?.addEventListener('click', resumeGame);
btnRestartPause?.addEventListener('click', startRun);
btnMenuPause?.addEventListener('click', returnToMenu);
btnPlayAgain?.addEventListener('click', startRun);
btnBackMenu?.addEventListener('click', returnToMenu);
btnBranchLeft?.addEventListener('click', () => chooseBranch('left'));
btnBranchStraight?.addEventListener('click', () => chooseBranch('straight'));

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  applyGraphicsQuality();
});

// Idle menu camera preview along TB Simatupang
let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (gameState === 'playing') {
    updateGame(dt);
  } else if (gameState === 'menu') {
    const previewS = (now * 0.014) % 900;
    const cp = spline.pointAt(previewS, 4.5);
    const look = spline.pointAt(previewS + 25, 4.5);
    camera.position.set(cp.x, cp.y + 4.5, cp.z);
    camera.lookAt(look.x, look.y + 1.5, look.z);
    skyDome.position.copy(camera.position);
  }

  renderer.render(scene, camera);
}

initMenuUI();
requestAnimationFrame(animate);
