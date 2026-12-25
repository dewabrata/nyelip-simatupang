#!/usr/bin/env node
// Converts a real OpenStreetMap polyline (from a local GeoJSON LineString or Overpass API query)
// into the compressed 1D road spline format [[segmentLengthMeters, turnDegrees], ...] used by src/road.js.
//
// Usage examples:
//   node tools/osm-to-route.mjs --geojson path/to/road.geojson --scale 0.23 --out src/route-custom.js
//   node tools/osm-to-route.mjs --overpass "Jalan TB Simatupang" --bbox "-6.315,106.770,-6.285,106.870" --scale 0.23

import fs from 'node:fs';
import path from 'node:path';

const EARTH_R = 6371000;
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function haversineMeters(lat1, lon1, lat2, lon2) {
  const dLat = (lat2 - lat1) * DEG2RAD;
  const dLon = (lon2 - lon1) * DEG2RAD;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * DEG2RAD) * Math.cos(lat2 * DEG2RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function bearingDeg(lat1, lon1, lat2, lon2) {
  const phi1 = lat1 * DEG2RAD;
  const phi2 = lat2 * DEG2RAD;
  const dLon = (lon2 - lon1) * DEG2RAD;
  const y = Math.sin(dLon) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLon);
  return (Math.atan2(y, x) * RAD2DEG + 360) % 360;
}

export function normalizeDeltaDeg(delta) {
  let d = ((delta + 180) % 360 + 360) % 360 - 180;
  return d;
}

// Convert [[lon, lat], ...] into compressed [[gameLengthMeters, turnDegrees], ...] segments.
// gameScale compresses real-world length (e.g. 0.23 turns 10.2 km into ~2340 game meters).
export function coordsToSplineSegments(coordsLonLat, { gameScale = 0.23, minChunkMeters = 45 } = {}) {
  if (!Array.isArray(coordsLonLat) || coordsLonLat.length < 2) {
    throw new Error('Need at least 2 [lon, lat] coordinates');
  }

  const rawSteps = [];
  for (let i = 0; i < coordsLonLat.length - 1; i++) {
    const [lon1, lat1] = coordsLonLat[i];
    const [lon2, lat2] = coordsLonLat[i + 1];
    const dist = haversineMeters(lat1, lon1, lat2, lon2);
    if (dist < 1) continue;
    rawSteps.push({
      dist: dist * gameScale,
      bearing: bearingDeg(lat1, lon1, lat2, lon2)
    });
  }

  if (rawSteps.length === 0) return [];

  const segments = [];
  let accDist = 0;
  let accTurn = 0;
  let prevBearing = rawSteps[0].bearing;

  for (const st of rawSteps) {
    const turn = normalizeDeltaDeg(st.bearing - prevBearing);
    prevBearing = st.bearing;
    accDist += st.dist;
    accTurn += turn;

    if (accDist >= minChunkMeters) {
      segments.push([Math.round(accDist), Math.round(accTurn * 10) / 10]);
      accDist = 0;
      accTurn = 0;
    }
  }
  if (accDist > 5) {
    segments.push([Math.round(accDist), Math.round(accTurn * 10) / 10]);
  }
  return segments;
}

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const k = argv[i].slice(2);
      const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
      args[k] = v;
    }
  }
  return args;
}

async function fetchFromOverpass(roadName, bboxStr) {
  const query = `[out:json][timeout:25];way["highway"]["name"~"${roadName}",i](${bboxStr});out geom;`;
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(query)}`
  });
  if (!res.ok) throw new Error(`Overpass HTTP ${res.status}`);
  const data = await res.json();
  const ways = (data.elements || []).filter((e) => e.type === 'way' && Array.isArray(e.geometry));
  if (ways.length === 0) throw new Error('No OSM ways matched query');

  // Sort ways West -> East (ascending longitude) as a simple corridor ordering heuristic
  ways.sort((a, b) => a.geometry[0].lon - b.geometry[0].lon);
  const coords = [];
  for (const w of ways) {
    for (const pt of w.geometry) {
      coords.push([pt.lon, pt.lat]);
    }
  }
  return coords;
}

async function main() {
  const args = parseArgs(process.argv);
  const gameScale = Number(args.scale ?? 0.23);
  const minChunkMeters = Number(args.chunk ?? 60);

  let coords = null;
  if (args.geojson) {
    const gj = JSON.parse(fs.readFileSync(args.geojson, 'utf8'));
    const feat = gj.type === 'FeatureCollection' ? gj.features[0] : gj;
    const geom = feat.geometry || feat;
    if (geom.type === 'LineString') coords = geom.coordinates;
    else if (geom.type === 'MultiLineString') coords = geom.coordinates.flat();
    else throw new Error(`Unsupported GeoJSON geometry type: ${geom.type}`);
  } else if (args.overpass && args.bbox) {
    coords = await fetchFromOverpass(args.overpass, args.bbox);
  } else {
    console.log('Usage:');
    console.log('  node tools/osm-to-route.mjs --geojson <file.geojson> [--scale 0.23] [--chunk 60] [--out route.js]');
    console.log('  node tools/osm-to-route.mjs --overpass "TB Simatupang" --bbox "-6.315,106.770,-6.285,106.870"');
    process.exit(0);
  }

  const segments = coordsToSplineSegments(coords, { gameScale, minChunkMeters });
  const totalLen = segments.reduce((a, s) => a + s[0], 0);
  const output = {
    sourcePoints: coords.length,
    gameScale,
    totalGameMeters: totalLen,
    segments
  };

  if (args.out) {
    const js = `// Generated by tools/osm-to-route.mjs from OpenStreetMap data\nexport const GENERATED_SEGMENTS = ${JSON.stringify(segments)};\n`;
    fs.writeFileSync(path.resolve(args.out), js, 'utf8');
    console.log(`Wrote ${segments.length} segments (${totalLen}m) to ${args.out}`);
  } else {
    console.log(JSON.stringify(output, null, 2));
  }
}

const entryArg = process.argv[1] || '';
if (entryArg && (import.meta.url === `file:///${entryArg.replace(/\\/g, '/')}` || entryArg.endsWith('osm-to-route.mjs'))) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
