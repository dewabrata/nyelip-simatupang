// Faithful port of game.js class D3 traffic simulation engine:
// - 3 fixed-meter sorted car lanes (Oo=0.45, C1=3.3 -> 2.10m, 5.40m, 8.70m) + LAJUR_TAMBAH right exits
// - Per-lane front-to-back Intelligent Driver Model (IDM) guaranteeing v >= 0 and strictly monotonic s
// - Separate sorted NPC motorcycle array weaving in ruang() gaps between cars (never snapping cars!)
// - Zero ahead-of-player recycling (prevents density pileups at Antasari or anywhere else)
// - Weighted Indonesian vehicle distribution (U3), red+yellow+green signal cycles, branch-mouth courtesy
// - Heavy vehicle interactions: beriJalan (yield), dorong (forward/lateral push), sapu (excavator sweep)
// - Branch traffic (oncoming + parked/moving) with full KRL railway crossing stops

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export const LANE_OFFSET = 0.45; // Oo
export const LANE_WIDTH = 3.3;   // C1
export const laneCenter = (laneIdx) => LANE_OFFSET + LANE_WIDTH * (laneIdx + 0.5);

// Shared right-exit ramp geometry (single source of truth for BOTH world.js 3D asphalt ramps and TrafficEngine car trajectories!)
export const RIGHT_EXIT_SPAN = 32;
export const RIGHT_EXIT_SHIFT = 11.5;
export const RIGHT_EXIT_HALF_W = 2.35;

export function getRightExits(route) {
  return (route.extraLanes || [])
    .filter((ex) => ex && ex.akhir && ex.akhir !== 'lurus')
    .map((ex) => ({
      startS: ex.b - 3,
      exitS: ex.b,
      endS: ex.b + RIGHT_EXIT_SPAN + 6,
      kind: ex.akhir
    }));
}

export function rightExitCenterX(s, exitS) {
  const t = clamp((s - (exitS - 3)) / RIGHT_EXIT_SPAN, 0, 1);
  const smooth = t * t * (3 - 2 * t);
  return laneCenter(2) + smooth * RIGHT_EXIT_SHIFT;
}

export const VEHICLE_DIMS = {
  avanza: [4.4, 1.73],
  innova: [4.74, 1.83],
  brio: [3.81, 1.68],
  fortuner: [4.8, 1.86],
  xpander: [4.6, 1.75],
  taksi: [4.4, 1.73],
  angkot: [4.0, 1.62],
  truk: [6.2, 2.0],
  bus: [12.0, 2.5],
  tahubulat: [4.2, 1.7],
  mixer: [8.5, 2.5]
};

// Exact U3 weighted traffic mix from game.js
const TRAFFIC_MIX = [
  ['avanza', 0.18],
  ['xpander', 0.11],
  ['innova', 0.11],
  ['brio', 0.13],
  ['fortuner', 0.09],
  ['taksi', 0.08],
  ['angkot', 0.07],
  ['truk', 0.16],
  ['bus', 0.03],
  ['mixer', 0.02],
  ['tahubulat', 0.02]
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted(rnd, mix = TRAFFIC_MIX) {
  let r = rnd();
  for (const [kind, w] of mix) {
    r -= w;
    if (r <= 0) return kind;
  }
  return mix[0][0];
}

function binarySearchS(arr, sVal) {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (arr[mid].s < sVal) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Derive LAJUR_TAMBAH (3rd-lane intervals) automatically from road width function
 * when not explicitly provided on the route.
 */
function deriveExtraLanes(route, spline) {
  if (Array.isArray(route.extraLanes) && route.extraLanes.length > 0) {
    return route.extraLanes;
  }
  const intervals = [];
  let start = null;
  for (let s = 0; s <= route.endS; s += 4) {
    const wide = spline.widthAt(s) >= 9.9;
    if (wide && start === null) start = s;
    else if (!wide && start !== null) {
      if (s - start >= 24) {
        intervals.push({ i: 2, a: start, b: s - 6, akhir: s < route.finishS - 80 ? 'tol' : 'lurus' });
      }
      start = null;
    }
  }
  if (start !== null && route.endS - start >= 24) {
    intervals.push({ i: 2, a: start, b: route.endS - 12, akhir: 'lurus' });
  }
  return intervals;
}

export function getSignalPhase(sig, elapsed) {
  const redDur = sig.redSec ?? sig.merah ?? 12;
  const greenDur = sig.greenSec ?? sig.hijau ?? 18;
  const yellowDur = 2.5;
  const startOff = sig.offset ?? sig.mulai ?? 0;
  const cycle = redDur + greenDur + yellowDur;
  const t = ((elapsed + startOff) % cycle + cycle) % cycle;
  if (t < redDur) return { state: 'merah', remaining: Math.ceil(redDur - t) };
  if (t < redDur + greenDur) return { state: 'hijau', remaining: Math.ceil(redDur + greenDur - t) };
  return { state: 'kuning', remaining: Math.ceil(cycle - t) };
}

export class TrafficEngine {
  constructor(route, spline, branchSplines, seed = 1337) {
    this.route = route;
    this.spline = spline;
    this.branchSplines = branchSplines;
    this.rnd = mulberry32(seed);
    this.t = 0;
    this.nextId = 1;

    this.extraLanes = deriveExtraLanes(route, spline);
    this.speedZones = route.speedZones || [
      [Math.round(route.finishS * 0.33), Math.round(route.finishS * 0.41), 3.0],
      [Math.round(route.finishS * 0.77), Math.round(route.finishS * 0.85), 3.0],
      [Math.round(route.finishS * 0.94), 1e9, 2.6]
    ];
    this.branchMouths = (route.branches || []).map((b) => [b.branchAtS - 6, b.branchAtS + 10]);
    this.excavations = route.excavations || [];
    this.signals = (route.signals || []).map((s) => ({
      ...s,
      a: s.a ?? s.s + 6,
      b: s.b ?? s.s + 28,
      state: 'hijau',
      remaining: 0
    }));

    // Main-road cars separated strictly into 3 sorted lane arrays (never mixed with NPC bikes!)
    this.lanes = [[], [], []];
    this.cars = [];
    // Separate sorted NPC motorcycle array
    this.npcBikes = [];
    // Branch traffic (oncoming bikes + parked/moving cars)
    this.branchVehicles = [];

    this._populateLanes();
    this._populateNpcBikes();
    this._populateBranches();
    this._updateSignals(0);

    // Pre-warm 180 ticks (6 seconds) like game.js so traffic waves are naturally formed before start
    const dummyPlayer = { s: -30, x: -50, speed: 0, halfW: 0.35, halfL: 1.0, activeBranch: null };
    for (let i = 0; i < 180; i++) {
      this.step(1 / 30, dummyPlayer, null);
    }
    this.t = 0;
    this._updateSignals(0);
    this._clearStartZone();
  }

  _createCar(kind, laneIdx, s) {
    const [len, wid] = VEHICLE_DIMS[kind] || [4.4, 1.73];
    const wide = wid > 2.0;
    const r = this.rnd();
    const jit =
      laneIdx === 0
        ? wide ? -0.04 + 0.06 * r : -0.12 + 0.34 * r
        : laneIdx === 1
          ? wide ? 0.04 + 0.06 * r : -0.16 + 0.36 * r
          : -0.1 + 0.2 * r;
    const x0 = this._clampCarX(laneCenter(laneIdx) + jit, s, wid * 0.5);
    const car = {
      id: this.nextId++,
      kind,
      lane: laneIdx,
      s,
      x: x0,
      xT: x0,
      jit,
      v: 0,
      vx: 0,
      a: 0,
      rem: 1,
      sein: 0,
      seinT: 0,
      lepas: null,
      lepasEndS: 0,
      beri: 0,
      tunda: 0,
      cepat: 0,
      xB: x0,
      sisi: 0,
      kaget: 0,
      pindahT: 6 + 40 * this.rnd(),
      s0: this.rnd() < 0.33 ? 4.9 + 2.9 * this.rnd() : 1.15 + 1.15 * this.rnd(),
      v0k: 0.85 + 0.3 * this.rnd(),
      L: len * 0.5,
      B: wid * 0.5,
      spec: { kind, l: len, w: wid, isNpcBike: false },
      passedByPlayer: false,
      removed: false,
      mesh: null,
      turnSignals: null,
      brakeGlows: null
    };
    this.cars.push(car);
    return car;
  }

  _clampCarX(x, s, halfW) {
    const rw = this.spline.widthAt(s);
    const pad = 0.25;
    return clamp(x, halfW + pad, Math.max(halfW + pad, rw - halfW - pad));
  }

  _populateLanes() {
    const endLimit = this.route.endS - 12;
    const nearExcavation = (lane, frontS) =>
      lane === 0 && this.excavations.some((g) => frontS > g.s - 12 && frontS < g.s + (g.len || 28) + 6);
    const insideSignal = (rearS, frontS) =>
      this.signals.some((sig) => frontS > sig.s - 1 && rearS < sig.b + 1);
    const insideMouth = (lane, rearS, frontS) =>
      lane === 0 && this.branchMouths.some(([a, b]) => frontS > a - 1.5 && rearS < b + 0.5);

    const fill = (laneIdx, startS, stopS) => {
      let cursor = startS;
      while (cursor < stopS) {
        let kind = pickWeighted(this.rnd);
        if ((kind === 'bus' || kind === 'truk' || kind === 'mixer') && (laneIdx === 2 || this.rnd() < 0.35)) {
          kind = 'avanza';
        }
        if (kind === 'angkot' && laneIdx > 0 && this.rnd() < 0.6) {
          kind = 'brio';
        }
        const [len] = VEHICLE_DIMS[kind] || [4.4, 1.73];
        const centerS = cursor + len * 0.5;
        if (
          nearExcavation(laneIdx, cursor + len) ||
          insideSignal(cursor, cursor + len) ||
          insideMouth(laneIdx, cursor, cursor + len)
        ) {
          cursor += 3.5;
          continue;
        }
        const car = this._createCar(kind, laneIdx, centerS);
        this.lanes[laneIdx].push(car);
        cursor += len + (car.s0 * (0.9 + 0.2 * this.rnd()) + 1.0);
      }
    };

    fill(0, 14, endLimit);
    fill(1, 16, endLimit);
    for (const ex of this.extraLanes) {
      fill(2, Math.max(18, ex.a), Math.min(endLimit, ex.b - 4));
    }
    for (const lane of this.lanes) lane.sort((a, b) => a.s - b.s);
  }

  _bikeChannelX(sal, s) {
    const rw = this.spline.widthAt(s);
    if (sal === 0) return 0.62;
    if (sal === 1) return LANE_OFFSET + LANE_WIDTH; // 3.75m between lane 0 and lane 1
    return rw > 9.8 ? LANE_OFFSET + 2 * LANE_WIDTH : rw - 0.62; // 7.05m or right edge
  }

  _populateNpcBikes() {
    const endLimit = this.route.endS - 18;
    for (const [sal, step] of [[0, 62], [1, 46], [2, 70]]) {
      for (let s = 26 + 20 * this.rnd(); s < endLimit; s += step * (0.45 + 1.1 * this.rnd())) {
        if (sal === 0 && this.excavations.some((g) => s > g.s - 16 && s < g.s + (g.len || 28) + 6)) continue;
        if (this.signals.some((sig) => s > sig.s - 2 && s < sig.b + 2)) continue;
        this.npcBikes.push({
          id: this.nextId++,
          sal,
          s,
          x: this._bikeChannelX(sal, s),
          v: 0,
          v0: 5.4 + 3.0 * this.rnd(),
          L: 0.95,
          B: 0.38,
          geser: (this.rnd() - 0.5) * 0.22,
          minggir: 0,
          xm: 0,
          miring: 0,
          rem: 0,
          macet: 0,
          passedByPlayer: false,
          removed: false,
          spec: { kind: 'npc_bike', w: 0.76, l: 1.95, isNpcBike: true },
          mesh: null
        });
      }
    }
    this.npcBikes.sort((a, b) => a.s - b.s);
  }

  _populateBranches() {
    for (const br of this.route.branches || []) {
      const bSpline = this.branchSplines.get(br.id);
      if (!bSpline) continue;
      const halfW = br.width * 0.5;
      const isNarrow = br.surface === 'gang';
      const oncomingCount = br.lawan ?? (isNarrow ? 2 : 3);
      for (let i = 0; i < oncomingCount; i++) {
        const s = bSpline.length * (0.42 + (0.5 * (i + this.rnd() * 0.5)) / Math.max(1, oncomingCount));
        const x = -(halfW - 0.65);
        this.branchVehicles.push({
          id: this.nextId++,
          branchId: br.id,
          spline: bSpline,
          branchWidth: br.width,
          kind: 'npc_depan',
          isOncoming: true,
          isParked: false,
          s,
          x,
          x0: x,
          v: 0,
          v0: 3.6 + 1.6 * this.rnd(),
          L: 0.95,
          B: 0.38,
          spec: { kind: 'npc_depan', w: 0.76, l: 1.95, isNpcBike: true },
          passedByPlayer: false,
          mesh: null
        });
      }
      // Also spawn 2 slow same-direction local bikes/cars on wider asphalt branches
      if (!isNarrow) {
        for (let i = 0; i < 2; i++) {
          const s = 26 + i * Math.min(72, bSpline.length * 0.3);
          const x = halfW * 0.35;
          const kind = i === 0 ? 'angkot' : 'brio';
          const [len, wid] = VEHICLE_DIMS[kind];
          this.branchVehicles.push({
            id: this.nextId++,
            branchId: br.id,
            spline: bSpline,
            branchWidth: br.width,
            kind,
            isOncoming: false,
            isParked: false,
            s,
            x,
            x0: x,
            v: 3.5,
            v0: 4.2 + i * 0.6,
            L: len * 0.5,
            B: wid * 0.5,
            spec: { kind, w: wid, l: len, isNpcBike: false },
            passedByPlayer: false,
            mesh: null
          });
        }
      }
    }
  }

  _clearStartZone() {
    for (let h = 0; h < 3; h++) {
      this.lanes[h] = this.lanes[h].filter((c) => {
        if (c.s > -12 && c.s < 22) {
          c.removed = true;
          return false;
        }
        if (c.s >= 22 && c.s < 55 && c.B > 0.98) {
          c.kind = 'avanza';
          c.L = 2.2;
          c.B = 0.865;
          c.spec = { kind: 'avanza', l: 4.4, w: 1.73, isNpcBike: false };
        }
        return true;
      });
    }
    this.cars = this.cars.filter((c) => !c.removed);
    this.npcBikes = this.npcBikes.filter((b) => !(b.s > -10 && b.s < 20));
  }

  _updateSignals(elapsed) {
    for (const sig of this.signals) {
      const ph = getSignalPhase(sig, elapsed);
      sig.state = ph.state;
      sig.remaining = ph.remaining;
    }
  }

  _waveSpeed(car) {
    let base = 2.1;
    for (const [a, b, spd] of this.speedZones) {
      if (car.s > a && car.s < b) {
        base = spd;
        break;
      }
    }
    const wave = 0.5 + 0.5 * Math.sin(6.283185 * (car.s / 168 + this.t / 36) + car.lane * 1.9);
    return Math.max(0.08, base * clamp(1.55 * wave - 0.12, 0.05, 1.2) * car.v0k);
  }

  _inBranchMouth(car) {
    for (const [a, b] of this.branchMouths) {
      if (car.s + car.L > a - 1 && car.s - car.L < b) return true;
    }
    return false;
  }

  _laneEndS(car) {
    const ex = this.extraLanes.find((e) => car.s > e.a - 70 && car.s < e.b + 34);
    return ex ? ex.b : 1e9;
  }

  /**
   * Free lateral corridor [leftWall, rightWall] for NPC motorcycles weaving between cars (`ruang()`).
   */
  _lateralCorridor(s, x, backPad, frontPad) {
    let left = 0.15;
    let right = this.spline.widthAt(s) - 0.15;
    for (const lane of this.lanes) {
      const start = binarySearchS(lane, s - 10);
      for (let i = start; i < lane.length; i++) {
        const c = lane[i];
        if (c.s - c.L > s + frontPad) break;
        if (c.s + c.L < s - backPad) continue;
        if (c.x < x) left = Math.max(left, c.x + c.B);
        else right = Math.min(right, c.x - c.B);
      }
    }
    return [left, right];
  }

  _carBlockingBike(bike, targetX, margin) {
    let gap = 1000;
    for (const lane of this.lanes) {
      const start = binarySearchS(lane, bike.s - 2);
      for (let i = start; i < lane.length; i++) {
        const c = lane[i];
        const d = c.s - c.L - bike.s - bike.L;
        if (d > 14) break;
        if (d > -0.5 && Math.abs(c.x - bike.x) < c.B + margin && Math.abs(c.x - targetX) < c.B + margin) {
          gap = Math.min(gap, d);
        }
      }
    }
    return gap;
  }

  /**
   * Heavy vehicles (Dozer/Excavator/Box horn) tell nearby cars ahead to yield sideways (`beriJalan`).
   */
  yieldForHeavy(player, lookAhead = 14, duration = 1.6, latSpeed = 2.0) {
    if (player.activeBranch) return;
    const minS = player.s - (player.halfL || 2.2);
    const maxS = player.s + (player.halfL || 2.2) + lookAhead;
    for (let h = 0; h < 3; h++) {
      const lane = this.lanes[h];
      const idx = binarySearchS(lane, minS - 8);
      for (let i = idx; i < lane.length && lane[i].s - lane[i].L < maxS; i++) {
        const c = lane[i];
        if (c.s + c.L < minS || c.lepas) continue;
        if (Math.abs(c.x - player.x) > c.B + (player.halfW || 1.1) + 0.5) continue;
        const rw = this.spline.widthAt(c.s);
        const side = c.x >= player.x ? 1 : -1;
        c.beri = Math.max(c.beri, duration);
        c.cepat = Math.max(c.cepat, latSpeed);
        c.sisi = side;
        c.xB = clamp(
          player.x + side * ((player.halfW || 1.1) + c.B + 0.55),
          c.B + 0.15,
          rw - c.B - 0.15
        );
      }
    }
  }

  /**
   * Physical forward/lateral push by Dozer or Excavator (`dorong`).
   * Strictly pushes forward (ds >= 0) and sideways — NEVER pushes any car backwards!
   */
  pushCar(car, dx, ds, pushSpeed) {
    const rw = this.spline.widthAt(car.s);
    car.x = clamp(car.x + dx, car.B + 0.15, rw - car.B - 0.15);
    car.xB = car.x;
    car.beri = Math.max(car.beri, 2.4);
    car.cepat = Math.max(car.cepat, 2.2);
    if (ds > 0) {
      car.s += ds;
      car.v = Math.max(car.v, pushSpeed * 0.8);
      // Forward chain propagation in same lane (up to 7 cars ahead, strictly forward!)
      const lane = this.lanes[car.lane];
      const idx = lane.indexOf(car);
      if (idx >= 0) {
        let prev = car;
        for (let k = idx + 1; k < Math.min(lane.length, idx + 8); k++) {
          const next = lane[k];
          const minS = prev.s + prev.L + next.L + 0.45;
          if (next.s < minS) {
            next.s = minS;
            next.v = Math.max(next.v, pushSpeed * 0.7);
            prev = next;
          } else {
            break;
          }
        }
      }
    }
  }

  /**
   * Excavator bucket sweep (`sapu`): scatters cars within 4.8m ahead sideways out of the way.
   */
  sweepExcavator(player) {
    if (player.activeBranch) return 0;
    let swept = 0;
    for (let h = 0; h < 3; h++) {
      const lane = this.lanes[h];
      const idx = binarySearchS(lane, player.s - 2);
      for (let i = idx; i < lane.length && lane[i].s < player.s + 7.5; i++) {
        const c = lane[i];
        if (c.s < player.s + 0.4 || Math.abs(c.x - player.x) > 3.5) continue;
        const rw = this.spline.widthAt(c.s);
        const side = c.x >= player.x ? 1 : -1;
        c.beri = 4.5;
        c.cepat = c.L > 4 ? 3.5 : 4.8;
        c.kaget = 0.6;
        c.xB = clamp(player.x + side * (c.B + 2.6), c.B + 0.15, rw - c.B - 0.15);
        swept++;
      }
    }
    return swept;
  }

  step(dt, player, railwayCrossing) {
    this.t += dt;
    this._updateSignals(this.t);

    const activeMinS = player.s - 80;
    const activeMaxS = player.s + 430;
    const onMain = !player.activeBranch;

    // 1. Update all 3 car lanes strictly FRONT-TO-BACK with IDM (v >= 0, s strictly monotonic!)
    for (let h = 0; h < 3; h++) {
      const lane = this.lanes[h];
      const startIdx = binarySearchS(lane, activeMinS);
      let endIdx = binarySearchS(lane, activeMaxS);
      while (endIdx < lane.length && lane[endIdx].s <= activeMaxS) endIdx++;

      for (let i = startIdx - 1; i >= 0 && lane[i].v !== 0; i--) lane[i].v = 0;
      for (let i = endIdx; i < lane.length && lane[i].v !== 0; i++) lane[i].v = 0;

      for (let i = endIdx - 1; i >= startIdx; i--) {
        const b = lane[i];
        const frontBumper = b.s + b.L;
        let gap = 1000;
        let leadV = 0;

        // Leader in SAME lane (already updated this tick!)
        if (i < lane.length - 1) {
          const lead = lane[i + 1];
          gap = lead.s - lead.L - frontBumper;
          leadV = lead.v;
        }

        // Red & Yellow traffic lights (stop at sig.s - 0.4m)
        for (const sig of this.signals) {
          if (sig.state !== 'hijau' && frontBumper < sig.s && sig.s - frontBumper < 60) {
            if (sig.state === 'kuning' && sig.s - frontBumper < 3.0) continue;
            const dSig = sig.s - 0.4 - frontBumper;
            if (dSig < gap) {
              gap = dSig;
              leadV = 0;
            }
          }
        }

        // Lane 0 courtesy stop before branch mouths so player can always turn left cleanly
        if (h === 0 && i < lane.length - 1) {
          const lead = lane[i + 1];
          for (const [mA, mB] of this.branchMouths) {
            const distMouth = mA - 1.5 - frontBumper;
            if (distMouth < -1 || distMouth > 36) continue;
            if (lead.s + lead.L > mA && lead.s - lead.L - mB < 2 * b.L + 1.5 && distMouth < gap) {
              gap = distMouth;
              leadV = 0;
            }
          }
        }

        // Lane 0 excavation stop (forces cars to wait before excavation)
        if (h === 0) {
          for (const g of this.excavations) {
            const dExc = g.s - 13 - frontBumper;
            if (dExc > -2 && dExc < gap) {
              gap = dExc;
              leadV = 0;
            }
          }
        }

        // Lane 2 right-exit ramp before road narrows to 2 lanes (`b.lepas`)
        if (h === 2 && !b.lepas) {
          const ex = this.extraLanes.find((e) => b.s > e.a - 70 && b.s < e.b + 30);
          if (ex && ex.akhir !== 'lurus' && frontBumper > ex.b - 3) {
            b.lepas = ex.akhir;
            b.lepasEndS = ex.b;
          }
        }

        // Respect player vehicle ahead on main road
        if (onMain && player.x > -0.4 && Math.abs(player.x - b.x) < b.B + (player.halfW || 0.38) + 0.15 && player.s > b.s) {
          const dP = player.s - (player.halfL || 1.0) - frontBumper;
          if (dP < gap) {
            gap = dP;
            leadV = Math.max(0, player.speed);
          }
        }

        // Exact game.js IDM longitudinal dynamics (mathematically impossible to reverse!)
        const s0n = b.lane === 2 ? 1.8 : b.s0;
        const vDes = b.lepas
          ? 7.0
          : Math.max(
              this._waveSpeed(b),
              Math.abs(b.x - b.xT) > 0.4 ? 1.3 : 0,
              h === 0 && this._inBranchMouth(b) ? 2.2 : 0
            );
        const dv = b.v - leadV;
        const desiredGap = s0n + Math.max(0, b.v * 0.75 + (b.v * dv) / 3.4);
        const vRatio = b.v / Math.max(vDes, 0.1);
        const gapRatio = desiredGap / Math.max(gap, 0.25);
        const accel = clamp(1.3 * (1 - vRatio * vRatio * vRatio - gapRatio * gapRatio), -5.0, 1.4);

        b.a = accel;
        b.v = Math.max(0, b.v + accel * dt);
        if (gap < 0.3) b.v = 0;
        b.s += b.v * dt;
        b.rem += ((accel < -0.35 || b.v < 0.25 ? 1 : 0) - b.rem) * Math.min(1, dt * 9);

        // Lateral control: Lane 2 paved right-exit ramp OR yielding (`beri`) OR fixed lane center
        if (b.lepas) {
          b.sein = 1;
          const exitS = b.lepasEndS || this._laneEndS(b);
          const rampCenter = rightExitCenterX(b.s, exitS);
          const margin = Math.max(0.2, RIGHT_EXIT_HALF_W - b.B - 0.15);
          b.xT = rampCenter;
          // Speed-coupled lateral velocity so turning angle strictly follows the ramp tangent (<= ~33 deg, zero 1-frame snap!)
          const maxLatSpd = Math.max(0.2, b.v * 0.65);
          const desiredVx = clamp((rampCenter - b.x) * 4.5, -maxLatSpd, maxLatSpd);
          b.vx += (desiredVx - b.vx) * Math.min(1, dt * 10);
          b.x = clamp(b.x + b.vx * dt, rampCenter - margin, rampCenter + margin);
          if (b.s >= exitS + RIGHT_EXIT_SPAN) {
            b.removed = true;
            lane.splice(i, 1);
            continue;
          }
        } else if (b.beri > 0) {
          b.beri = Math.max(0, b.beri - dt);
          b.sein = 0;
          const latV = clamp((b.xB - b.x) * 3.4, -b.cepat, b.cepat);
          b.vx += (latV - b.vx) * Math.min(1, dt * (b.kaget > 0 ? 18 : 7));
          b.kaget = Math.max(0, b.kaget - dt);
          b.x = this._clampCarX(b.x + b.vx * dt, b.s, b.B);
          if (b.beri <= 0) {
            b.xT = this._clampCarX(laneCenter(h) + b.jit, b.s, b.B);
          }
        } else {
          b.xT = this._clampCarX(laneCenter(h) + b.jit, b.s, b.B);
          const latV = clamp((b.xT - b.x) * 1.6, -0.95, 0.95) * clamp(b.v / 1.3, 0, 1);
          b.vx += (latV - b.vx) * Math.min(1, dt * 4);
          b.x = this._clampCarX(b.x + b.vx * dt, b.s, b.B);
        }

        if (b.s > this.route.endS + 6) {
          b.removed = true;
          lane.splice(i, 1);
        }
      }
    }

    // 2. Update NPC motorcycles (separate array, weaves in ruang() gaps, IDM v >= 0!)
    const bMinS = player.s - 60;
    const bMaxS = player.s + 300;
    const bStart = binarySearchS(this.npcBikes, bMinS);
    let bEnd = binarySearchS(this.npcBikes, bMaxS);
    while (bEnd < this.npcBikes.length && this.npcBikes[bEnd].s <= bMaxS) bEnd++;

    for (let i = bStart - 1; i >= 0 && this.npcBikes[i].v !== 0; i--) this.npcBikes[i].v = 0;
    for (let i = bEnd; i < this.npcBikes.length && this.npcBikes[i].v !== 0; i++) this.npcBikes[i].v = 0;

    for (let i = bEnd - 1; i >= bStart; i--) {
      const c = this.npcBikes[i];
      let gap = 1000;
      let leadV = 0;

      // Next motorcycle ahead in similar lateral corridor
      for (let j = i + 1; j < this.npcBikes.length && this.npcBikes[j].s < c.s + 26; j++) {
        const nb = this.npcBikes[j];
        if (Math.abs(nb.x - c.x) < c.B + nb.B) {
          gap = nb.s - c.s - 2.0;
          leadV = nb.v;
          break;
        }
      }

      // Player ahead
      if (onMain && player.s > c.s && Math.abs(player.x - c.x) < c.B + (player.halfW || 0.38) + 0.1) {
        const dP = player.s - c.s - (player.halfL || 1.0) - 1.6;
        if (dP < gap) {
          gap = dP;
          leadV = Math.max(0, player.speed);
        }
      }

      // Red traffic lights (motorcycles stop at sig.s + 0.6)
      for (const sig of this.signals) {
        if (sig.state === 'merah' && c.s + 1 < sig.s + 0.8 && sig.s - c.s < 40) {
          const dSig = sig.s + 0.6 - c.s - 1.0;
          if (dSig < gap) {
            gap = dSig;
            leadV = 0;
          }
        }
      }

      const [leftW, rightW] = this._lateralCorridor(c.s, c.x, 1.3, 3.2);
      const freeSpace = rightW - leftW - 2 * c.B;
      const desiredX =
        freeSpace < 0.16
          ? (leftW + rightW) * 0.5
          : clamp(this._bikeChannelX(c.sal, c.s) + c.geser, leftW + c.B + 0.08, rightW - c.B - 0.08);

      const vDes = Math.min(11.5, c.v0 * clamp(0.5 + freeSpace * 0.7, 0.45, 1.2));
      const carGap = this._carBlockingBike(c, desiredX, 0.31);
      if (carGap < gap) {
        gap = carGap;
        leadV = 0.8;
      }

      const desGap = 0.75 + Math.max(0, c.v * 0.5 + (c.v * (c.v - leadV)) / 5.0);
      const vr = c.v / Math.max(vDes, 0.1);
      const gr = desGap / Math.max(gap, 0.2);
      const acc = clamp(2.4 * (1 - vr * vr * vr - gr * gr), -6.5, 2.6);

      c.v = Math.max(0, c.v + acc * dt);
      if (gap < 0.15) c.v = 0;
      c.s += c.v * dt;

      const latV = clamp((desiredX - c.x) * 2.6, -1.7, 1.7) * clamp(c.v / 1.4, 0, 1);
      c.x = clamp(c.x + latV * dt, 0.35, this.spline.widthAt(c.s) - 0.35);
      c.miring += (clamp(latV * 0.07, -0.1, 0.1) * clamp(c.v / 4, 0, 1) - c.miring) * Math.min(1, dt * 4.5);
    }

    // Keep npcBikes sorted by s
    for (let i = Math.max(1, bStart); i < Math.min(this.npcBikes.length, bEnd + 1); i++) {
      if (this.npcBikes[i].s < this.npcBikes[i - 1].s) {
        const cur = this.npcBikes[i];
        let j = i;
        while (j > 0 && this.npcBikes[j - 1].s > cur.s) {
          this.npcBikes[j] = this.npcBikes[j - 1];
          j--;
        }
        this.npcBikes[j] = cur;
      }
    }
    while (this.npcBikes.length && this.npcBikes[this.npcBikes.length - 1].s > this.route.endS + 8) {
      this.npcBikes.pop().removed = true;
    }

    // 3. Update Branch Vehicles (with full KRL railway crossing stops for BOTH directions!)
    const krlClosed = Boolean(railwayCrossing && railwayCrossing.turun > 0.3);
    for (const bt of this.branchVehicles) {
      let targetV = bt.v0;

      // Stop BOTH oncoming and same-direction branch traffic before closed KRL crossing!
      if (krlClosed && bt.branchId === railwayCrossing.branchId) {
        if (bt.isOncoming) {
          const farStop = railwayCrossing.farStopS;
          const dFar = bt.s - farStop;
          if (dFar > 0 && dFar < 18) {
            targetV = dFar < bt.L + 1.4 ? 0 : Math.min(targetV, (dFar - bt.L - 1.0) * 0.5);
          }
        } else {
          const nearStop = railwayCrossing.palangS;
          const dNear = nearStop - bt.s;
          if (dNear > 0 && dNear < 18) {
            targetV = dNear < bt.L + 1.5 ? 0 : Math.min(targetV, (dNear - bt.L - 1.2) * 0.5);
          }
        }
      }

      // Queue behind other branch vehicles going the same direction
      for (const other of this.branchVehicles) {
        if (other === bt || other.branchId !== bt.branchId || other.isOncoming !== bt.isOncoming) continue;
        const gapAhead = bt.isOncoming ? bt.s - other.s - (bt.L + other.L) : other.s - bt.s - (bt.L + other.L);
        if (gapAhead > -1 && gapAhead < 10 && Math.abs(other.x - bt.x) < bt.B + other.B + 0.35) {
          targetV = gapAhead < 1.6 ? 0 : Math.min(targetV, other.v);
        }
      }

      // Yield when directly head-on or behind player inside this branch
      if (player.activeBranch && player.activeBranch.def.id === bt.branchId) {
        const dS = bt.isOncoming ? bt.s - player.activeBranch.s : player.activeBranch.s - bt.s;
        if (dS > 0 && dS < 6 && Math.abs(player.x - bt.x) < bt.B + (player.halfW || 0.38) + 0.25) {
          targetV = dS < bt.L + 1.5 ? 0 : Math.min(targetV, 0.8);
        }
      }

      bt.v += clamp(targetV - bt.v, -6 * dt, 2.2 * dt);
      bt.v = Math.max(0, bt.v);

      if (bt.isOncoming) {
        bt.s -= bt.v * dt;
        if (krlClosed && bt.branchId === railwayCrossing.branchId && bt.s < railwayCrossing.farStopS + bt.L + 0.6 && bt.s > railwayCrossing.palangS) {
          bt.s = railwayCrossing.farStopS + bt.L + 0.6;
          bt.v = 0;
        }
        if (bt.s < 14) {
          bt.s = bt.spline.length - 16;
          bt.passedByPlayer = false;
        }
      } else {
        bt.s += bt.v * dt;
        if (krlClosed && bt.branchId === railwayCrossing.branchId && bt.s > railwayCrossing.palangS - bt.L - 0.8 && bt.s < railwayCrossing.farStopS) {
          bt.s = railwayCrossing.palangS - bt.L - 0.8;
          bt.v = 0;
        }
        if (bt.s > bt.spline.length - 14) {
          bt.s = 16;
          bt.passedByPlayer = false;
        }
      }
    }
  }
}
