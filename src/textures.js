import * as THREE from 'three';

const loader = new THREE.TextureLoader();

function loadWebp(path, { repeat = true, flipY = true, raw = false } = {}) {
  const tex = loader.load(path);
  tex.colorSpace = raw ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.flipY = flipY;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  return tex;
}

function makeCanvas(w, h, drawFn, repeat = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createRoadTextures() {
  const skyDome = loadWebp('aset/langit.webp', { repeat: false, flipY: true });
  const asphalt = loadWebp('aset/aspal.webp', { repeat: true, flipY: true });
  const gangRoad = loadWebp('aset/gang.webp', { repeat: true, flipY: true });
  const dekalTex = loadWebp('aset/dekal.webp', { repeat: false, flipY: true });
  const sidewalk = loadWebp('aset/paving.webp', { repeat: true, flipY: true });
  const concrete = loadWebp('aset/beton.webp', { repeat: true, flipY: true });
  const grass = loadWebp('aset/rumput.webp', { repeat: true, flipY: true });

  // Transparent crisp Indonesian road markings overlaid on top of real aspal.webp
  const laneMarkings = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // Solid white shoulder lines
    ctx.fillStyle = 'rgba(245, 246, 248, 0.9)';
    ctx.fillRect(8, 0, 7, h);
    ctx.fillRect(w - 15, 0, 7, h);
    // Dashed white lane dividers (3-lane Jakarta arterial road)
    ctx.fillStyle = 'rgba(245, 246, 248, 0.88)';
    for (const lx of [w * 0.34, w * 0.66]) {
      ctx.fillRect(lx - 4, 24, 8, 155);
      ctx.fillRect(lx - 4, 280, 8, 155);
    }
  }, true);

  // Classic Jakarta black & white painted curb (kanstin)
  const curb = makeCanvas(64, 256, (ctx, w, h) => {
    ctx.fillStyle = '#eceee8';
    ctx.fillRect(0, 0, w, h / 2);
    ctx.fillStyle = '#202226';
    ctx.fillRect(0, h / 2, w, h / 2);
  }, true);

  // Soft radial red brake-light glow + asphalt reflection pool
  const brakeGlow = makeCanvas(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255, 190, 175, 1.0)');
    g.addColorStop(0.25, 'rgba(255, 45, 30, 0.88)');
    g.addColorStop(0.6, 'rgba(255, 25, 15, 0.28)');
    g.addColorStop(1, 'rgba(255, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, false);

  // Green metal roadside fence under JORR toll
  const fence = makeCanvas(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#1f5c3a';
    ctx.fillRect(0, 14, w, 7);
    ctx.fillRect(0, h - 18, w, 8);
    for (let x = 8; x < w; x += 16) {
      ctx.fillRect(x, 14, 5, h - 24);
    }
  }, true);

  const mobilAtlas0 = loadWebp('aset/mobil.webp', { repeat: false, flipY: false, raw: true });
  const mobilAtlas1 = loadWebp('aset/mobil2.webp', { repeat: false, flipY: false, raw: true });

  // Sprite atlases for trees, roadside stalls, landmarks, skyline towers, NPC bikes, pedestrians
  const pohonAtlas = loadWebp('aset/pohon.webp', { repeat: false, flipY: true });
  const pinggirAtlas = loadWebp('aset/pinggir.webp', { repeat: false, flipY: true });
  const bangunanAtlas = loadWebp('aset/bangunan.webp', { repeat: false, flipY: true });
  const menaraAtlas = loadWebp('aset/menara.webp', { repeat: false, flipY: true });
  const npcAtlas = loadWebp('aset/npc.webp', { repeat: false, flipY: true });
  const npcDepanAtlas = loadWebp('aset/npcdepan.webp', { repeat: false, flipY: true });
  const orangAtlas = loadWebp('aset/orang.webp', { repeat: false, flipY: true });
  const rambuAtlas = loadWebp('aset/rambu.webp', { repeat: false, flipY: true });
  const keretaTex = loadWebp('aset/kereta.webp', { repeat: false, flipY: true });

  // Real TB Simatupang facade textures
  const facades = {
    ruko_a: loadWebp('aset/fasad-ruko_a.webp', { repeat: true, flipY: true }),
    ruko_b: loadWebp('aset/fasad-ruko_b.webp', { repeat: true, flipY: true }),
    ruko_c: loadWebp('aset/fasad-ruko_c.webp', { repeat: true, flipY: true }),
    ruko_d: loadWebp('aset/fasad-ruko_d.webp', { repeat: true, flipY: true }),
    kantor_a: loadWebp('aset/fasad-kantor_a.webp', { repeat: true, flipY: true }),
    kantor_b: loadWebp('aset/fasad-kantor_b.webp', { repeat: true, flipY: true }),
    apartemen: loadWebp('aset/fasad-apartemen.webp', { repeat: true, flipY: true }),
    lobi: loadWebp('aset/fasad-lobi.webp', { repeat: true, flipY: true }),
    showroom: loadWebp('aset/fasad-showroom.webp', { repeat: true, flipY: true }),
    citos: loadWebp('aset/fasad-citos.webp', { repeat: false, flipY: true }),
    mall_tb: loadWebp('aset/fasad-mall_tb.webp', { repeat: false, flipY: true }),
    sekolah: loadWebp('aset/fasad-sekolah.webp', { repeat: true, flipY: true }),
    seng: loadWebp('aset/fasad-seng.webp', { repeat: true, flipY: true }),
    mural: loadWebp('aset/fasad-mural.webp', { repeat: true, flipY: true }),
    mural_kolong: loadWebp('aset/fasad-mural_kolong.webp', { repeat: true, flipY: true }),
    tembok_tol: loadWebp('aset/fasad-tembok_tol.webp', { repeat: true, flipY: true }),
    panel_tol: loadWebp('aset/fasad-panel_tol.webp', { repeat: true, flipY: true }),
    tembok_batu: loadWebp('aset/fasad-tembok_batu.webp', { repeat: true, flipY: true }),
    girder: loadWebp('aset/fasad-girder.webp', { repeat: true, flipY: true }),
    kampung_a: loadWebp('aset/fasad-kampung_a.webp', { repeat: true, flipY: true }),
    kampung_b: loadWebp('aset/fasad-kampung_b.webp', { repeat: true, flipY: true })
  };

  const billboards = [
    loadWebp('aset/baliho-kapalapi.webp', { repeat: false, flipY: true }),
    loadWebp('aset/baliho-a.webp', { repeat: false, flipY: true }),
    loadWebp('aset/baliho-b.webp', { repeat: false, flipY: true })
  ];

  const dynamicFacadeCache = new Map();
  function getFacadeTexture(fileOrKey) {
    if (facades[fileOrKey]) return facades[fileOrKey];
    const clean = fileOrKey.endsWith('.webp') ? fileOrKey : `fasad-${fileOrKey}.webp`;
    if (dynamicFacadeCache.has(clean)) return dynamicFacadeCache.get(clean);
    const tex = loadWebp('aset/' + clean, { repeat: true, flipY: true });
    dynamicFacadeCache.set(clean, tex);
    return tex;
  }

  const skyCache = new Map([['langit.webp', skyDome]]);
  function getSkyTexture(skyFile) {
    const clean = skyFile || 'langit.webp';
    if (skyCache.has(clean)) return skyCache.get(clean);
    const tex = loadWebp('aset/' + clean, { repeat: false, flipY: true });
    skyCache.set(clean, tex);
    return tex;
  }

  return {
    skyDome,
    getSkyTexture,
    asphalt,
    gangRoad,
    dekalTex,
    laneMarkings,
    curb,
    brakeGlow,
    fence,
    sidewalk,
    concrete,
    grass,
    mobilAtlas0,
    mobilAtlas1,
    pohonAtlas,
    pinggirAtlas,
    bangunanAtlas,
    menaraAtlas,
    npcAtlas,
    npcDepanAtlas,
    orangAtlas,
    rambuAtlas,
    keretaTex,
    facades,
    getFacadeTexture,
    billboards
  };
}

export function createLedBannerTexture(text) {
  return makeCanvas(512, 96, (ctx, w, h) => {
    ctx.fillStyle = '#0c0b10';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3f3d48';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = '#ffb000';
    ctx.font = 'bold 30px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  }, false);
}

export function createRoadSignTexture(title, subtitle = '') {
  return makeCanvas(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0e6b52';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 52px "Segoe UI", sans-serif';
    ctx.fillText(title, w / 2, subtitle ? h * 0.42 : h * 0.52);
    if (subtitle) {
      ctx.font = '600 28px "Segoe UI", sans-serif';
      ctx.fillStyle = '#d1fae5';
      ctx.fillText(subtitle, w / 2, h * 0.76);
    }
  }, false);
}
