#!/usr/bin/env node
// Fetches real OpenStreetMap data for Jl. TB Simatupang (Lebak Bulus -> Pasar Rebo)
// via Overpass API, stitches the real eastbound polyline, projects coordinates to
// local metric (x, z) meters, detects flyovers/bridges, traffic signals, and nearby buildings,
// and writes src/osm-simatupang-data.js for the 3D game.

import fs from 'node:fs';
import path from 'node:path';

const BBOX = '-6.313,106.771,-6.286,106.870';
const ORIGIN_LAT = -6.2895;
const ORIGIN_LON = 106.7745;
const METERS_PER_DEG_LAT = 111320;
const METERS_PER_DEG_LON = 111320 * Math.cos((ORIGIN_LAT * Math.PI) / 180);

function projectToMeters(lat, lon) {
  const east = (lon - ORIGIN_LON) * METERS_PER_DEG_LON;
  const north = (lat - ORIGIN_LAT) * METERS_PER_DEG_LAT;
  // Three.js right-handed: +X = East, -Z = North
  return [east, -north];
}

function dist2D(a, b) {
  const dx = a[0] - b[0];
  const dz = a[1] - b[1];
  return Math.hypot(dx, dz);
}

async function queryOverpass(query) {
  const endpoints = [
    'https://overpass.private.coffee/api/interpreter',
    'https://overpass-api.de/api/interpreter',
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
  ];
  let lastErr = null;
  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'user-agent': 'nyelip-simatupang-remake/1.0'
        },
        body: 'data=' + encodeURIComponent(query)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

function buildEastboundCenterline(ways) {
  // Keep ways that belong to Jl. TB Simatupang (not toll motorway) and flow generally East (Lebak Bulus -> Pasar Rebo)
  const candidates = [];
  for (const w of ways) {
    if (!w.geometry || w.geometry.length < 2) continue;
    const hw = w.tags?.highway || '';
    if (hw === 'motorway' || hw === 'motorway_link') continue;
    const pts = w.geometry.map((g) => projectToMeters(g.lat, g.lon));
    const dx = pts[pts.length - 1][0] - pts[0][0];
    // For oneway streets, keep eastbound (dx > 0); for two-way streets, orient eastbound
    const isOneWay = w.tags?.oneway === 'yes';
    if (isOneWay && dx < -15) continue;
    const oriented = dx < 0 ? pts.slice().reverse() : pts;
    const isBridge = w.tags?.bridge === 'yes' || Number(w.tags?.layer || 0) > 0;
    const lanes = Number(w.tags?.lanes || 0) || 3;
    candidates.push({
      id: w.id,
      name: w.tags?.name || 'Jl. TB Simatupang',
      pts: oriented,
      startX: oriented[0][0],
      endX: oriented[oriented.length - 1][0],
      isBridge,
      lanes
    });
  }

  // Greedy chain stitching from westernmost eastbound segment (Lebak Bulus) to easternmost (Pasar Rebo)
  candidates.sort((a, b) => a.startX - b.startX);
  if (candidates.length === 0) throw new Error('No eastbound TB Simatupang ways found');

  const used = new Set();
  const chain = [];
  // Pick starting way closest to Lebak Bulus (startX near 0..400)
  let current = candidates.find((c) => c.startX >= -300 && c.startX <= 600) || candidates[0];
  used.add(current.id);
  chain.push(current);

  while (true) {
    const tail = current.pts[current.pts.length - 1];
    let best = null;
    let bestScore = Infinity;

    for (const c of candidates) {
      if (used.has(c.id)) continue;
      // Must advance eastward overall
      if (c.endX <= tail[0] + 10) continue;
      const gap = dist2D(tail, c.pts[0]);
      if (gap < 220 && gap < bestScore) {
        bestScore = gap;
        best = c;
      }
    }
    if (!best) break;
    used.add(best.id);
    chain.push(best);
    current = best;
  }

  // Resample stitched polyline at uniform 10m real-world intervals, then scale by 0.25 for arcade pacing
  // (10.2 km real -> ~2550m playable while preserving 100% real OSM turns and map shape!)
  const rawPts = [];
  for (const seg of chain) {
    for (const pt of seg.pts) {
      const prev = rawPts[rawPts.length - 1];
      if (!prev || dist2D(prev.p, pt) > 2) {
        rawPts.push({ p: pt, isBridge: seg.isBridge, lanes: seg.lanes });
      }
    }
  }

  return { rawPts, wayCount: chain.length };
}

async function main() {
  console.log('Querying OpenStreetMap Overpass API for Jl. TB Simatupang...');
  const query = `
[out:json][timeout:25];
(
  way["highway"]["name"~"Simatupang",i](${BBOX});
  node["highway"="traffic_signals"](${BBOX});
);
out body geom;
`;
  const data = await queryOverpass(query);
  const ways = data.elements.filter((e) => e.type === 'way' && e.tags?.highway);
  const signals = data.elements.filter((e) => e.type === 'node' && e.tags?.highway === 'traffic_signals');
  const buildings = data.elements.filter((e) => e.type === 'way' && e.tags?.building && e.geometry);

  console.log(`Received from OSM: ${ways.length} road ways, ${signals.length} traffic signals, ${buildings.length} named buildings.`);

  const { rawPts, wayCount } = buildEastboundCenterline(ways);
  console.log(`Stitched ${wayCount} eastbound ways into ${rawPts.length} polyline vertices.`);

  // Compute cumulative real-world distance & simplify to ~18m real-world spacing
  const SCALE = 0.28; // 1 real meter -> 0.28 game meters (~10km real -> ~2800m game, preserving exact map shape)
  const centerline = [];
  let cumReal = 0;
  let lastKept = null;

  for (let i = 0; i < rawPts.length; i++) {
    const cur = rawPts[i];
    if (i > 0) cumReal += dist2D(rawPts[i - 1].p, cur.p);
    if (!lastKept || dist2D(lastKept.p, cur.p) >= 18 || i === rawPts.length - 1) {
      centerline.push({
        x: Math.round(cur.p[0] * SCALE * 100) / 100,
        z: Math.round(cur.p[1] * SCALE * 100) / 100,
        realM: Math.round(cumReal),
        bridge: cur.isBridge ? 1 : 0,
        lanes: cur.lanes
      });
      lastKept = cur;
    }
  }

  // Project traffic signals onto nearest centerline point (within 35m real-world)
  const matchedSignals = [];
  for (const sig of signals) {
    const [sx, sz] = projectToMeters(sig.lat, sig.lon);
    const gx = sx * SCALE;
    const gz = sz * SCALE;
    let bestD = Infinity;
    let bestIdx = -1;
    for (let i = 0; i < centerline.length; i++) {
      const d = Math.hypot(centerline[i].x - gx, centerline[i].z - gz);
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    if (bestD < 12 && bestIdx > 2 && bestIdx < centerline.length - 2) {
      const sGame = Math.round(centerline[bestIdx].realM * SCALE);
      if (!matchedSignals.some((m) => Math.abs(m.s - sGame) < 65)) {
        matchedSignals.push({
          id: `osm_${sig.id}`,
          s: sGame,
          redSec: 10,
          greenSec: 16,
          phaseOffset: (matchedSignals.length * 4) % 16
        });
      }
    }
  }
  matchedSignals.sort((a, b) => a.s - b.s);

  // Project nearby named OSM buildings onto centerline (within 90m real-world)
  const matchedBuildings = [];
  for (const b of buildings) {
    const g0 = b.geometry[0];
    const [bx, bz] = projectToMeters(g0.lat, g0.lon);
    const gx = bx * SCALE;
    const gz = bz * SCALE;
    let bestD = Infinity;
    let bestIdx = -1;
    for (let i = 0; i < centerline.length; i++) {
      const d = Math.hypot(centerline[i].x - gx, centerline[i].z - gz);
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    if (bestD < 28 && bestIdx > 0 && bestIdx < centerline.length - 1) {
      const levels = Number(b.tags['building:levels'] || 0);
      const height = levels > 0 ? levels * 3.4 : (b.tags.building === 'office' || b.tags.building === 'commercial' ? 28 : 11);
      matchedBuildings.push({
        name: b.tags.name,
        x: Math.round(gx * 10) / 10,
        z: Math.round(gz * 10) / 10,
        h: Math.round(height),
        kind: levels >= 5 || b.tags.building === 'office' ? 'office' : 'ruko'
      });
    }
  }

  const totalRealKm = Math.round((cumReal / 1000) * 100) / 100;
  const totalGameM = Math.round(cumReal * SCALE);

  const outObj = {
    source: 'OpenStreetMap Overpass API',
    attribution: 'Data peta © OpenStreetMap contributors',
    fetchedAt: new Date().toISOString(),
    bbox: BBOX,
    scale: SCALE,
    realLengthKm: totalRealKm,
    gameLengthM: totalGameM,
    centerline,
    signals: matchedSignals.slice(0, 8),
    buildings: matchedBuildings.slice(0, 140)
  };

  const outPath = path.resolve('src/osm-simatupang-data.js');
  const fileContent = `// Auto-generated from real OpenStreetMap Overpass API data (${outObj.fetchedAt})\n// Attribution: Data peta © OpenStreetMap contributors\nexport const OSM_SIMATUPANG = ${JSON.stringify(outObj)};\n`;
  fs.writeFileSync(outPath, fileContent, 'utf8');
  console.log(`Wrote ${outPath}: ${totalRealKm} km real -> ${totalGameM} m game, ${centerline.length} points, ${outObj.signals.length} signals, ${outObj.buildings.length} real OSM buildings.`);
}

main().catch((err) => {
  console.error('OSM fetch failed:', err.message);
  process.exit(1);
});
