// Pure-math 1D-arc-length road spline engine (right-handed Y-up).
// Supports BOTH:
//   1) Real OpenStreetMap polyline vertices [{x, z, bridge, lanes}, ...] (smoothed & uniformly resampled)
//   2) Parametric segment lists [[lengthMeters, turnDegrees], ...]

const DEG2RAD = Math.PI / 180;

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerpPiecewise(points, s, fallback = 0) {
  if (!points || points.length === 0) return fallback;
  if (s <= points[0][0]) return points[0][1];
  const last = points[points.length - 1];
  if (s >= last[0]) return last[1];
  for (let i = 0; i < points.length - 1; i++) {
    const [s0, v0] = points[i];
    const [s1, v1] = points[i + 1];
    if (s >= s0 && s <= s1) {
      const t = s1 === s0 ? 0 : (s - s0) / (s1 - s0);
      return v0 + (v1 - v0) * t;
    }
  }
  return fallback;
}

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

export class RoadSpline {
  constructor(routeDef, stepMeters = 2) {
    this.id = routeDef.id || 'main';
    this.name = routeDef.name || 'Road';
    this.step = stepMeters;
    this.elevationPoints = routeDef.elevation || [];
    this.widthPoints = routeDef.width || [[0, 10]];
    this.sidewalkPoints = routeDef.sidewalk || [[0, 2]];

    if (Array.isArray(routeDef.polyline) && routeDef.polyline.length >= 2) {
      this._buildFromPolyline(routeDef.polyline);
    } else {
      this._buildFromSegments(routeDef);
    }
  }

  _buildFromPolyline(rawPts) {
    // Normalize origin to first vertex
    const x0 = rawPts[0].x;
    const z0 = rawPts[0].z;
    const pts = rawPts.map((p) => ({
      x: p.x - x0,
      z: p.z - z0,
      bridge: p.bridge || 0,
      lanes: p.lanes || 3
    }));

    // Build dense Catmull-Rom sampled curve
    const dense = [];
    const n = pts.length;
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(n - 1, i + 2)];
      const segDist = Math.hypot(p2.x - p1.x, p2.z - p1.z);
      const subSteps = Math.max(2, Math.ceil(segDist / 1.0));
      for (let k = 0; k < subSteps; k++) {
        const t = k / subSteps;
        dense.push({
          x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
          z: catmullRom(p0.z, p1.z, p2.z, p3.z, t)
        });
      }
    }
    dense.push({ x: pts[n - 1].x, z: pts[n - 1].z });

    // Compute cumulative arc length on dense curve
    const cumS = new Float64Array(dense.length);
    for (let i = 1; i < dense.length; i++) {
      cumS[i] = cumS[i - 1] + Math.hypot(dense[i].x - dense[i - 1].x, dense[i].z - dense[i - 1].z);
    }

    this.length = cumS[dense.length - 1];
    this.count = Math.max(2, Math.floor(this.length / this.step) + 1);
    this.px = new Float64Array(this.count);
    this.py = new Float64Array(this.count);
    this.pz = new Float64Array(this.count);
    this.heading = new Float64Array(this.count);

    // Resample at uniform stepMeters
    let dIdx = 0;
    for (let i = 0; i < this.count; i++) {
      const targetS = i * this.step;
      while (dIdx < dense.length - 2 && cumS[dIdx + 1] < targetS) dIdx++;
      const sA = cumS[dIdx];
      const sB = cumS[dIdx + 1];
      const t = sB > sA ? clamp((targetS - sA) / (sB - sA), 0, 1) : 0;
      this.px[i] = dense[dIdx].x + (dense[dIdx + 1].x - dense[dIdx].x) * t;
      this.pz[i] = dense[dIdx].z + (dense[dIdx + 1].z - dense[dIdx].z) * t;
      this.py[i] = lerpPiecewise(this.elevationPoints, targetS, 0);
    }

    // Light Laplacian smoothing on (px, pz) to remove any OSM junction micro-kinks while keeping exact macro shape
    for (let pass = 0; pass < 4; pass++) {
      const nx = new Float64Array(this.count);
      const nz = new Float64Array(this.count);
      nx[0] = this.px[0];
      nz[0] = this.pz[0];
      nx[this.count - 1] = this.px[this.count - 1];
      nz[this.count - 1] = this.pz[this.count - 1];
      for (let i = 1; i < this.count - 1; i++) {
        nx[i] = 0.25 * this.px[i - 1] + 0.5 * this.px[i] + 0.25 * this.px[i + 1];
        nz[i] = 0.25 * this.pz[i - 1] + 0.5 * this.pz[i] + 0.25 * this.pz[i + 1];
      }
      this.px = nx;
      this.pz = nz;
    }

    // Compute continuous unwrapped headings (dx = sin(h), dz = -cos(h) => h = atan2(dx, -dz))
    for (let i = 0; i < this.count; i++) {
      const i0 = Math.max(0, i - 1);
      const i1 = Math.min(this.count - 1, i + 1);
      const dx = this.px[i1] - this.px[i0];
      const dz = this.pz[i1] - this.pz[i0];
      let h = Math.atan2(dx, -dz);
      if (i > 0) {
        while (h - this.heading[i - 1] > Math.PI) h -= 2 * Math.PI;
        while (h - this.heading[i - 1] < -Math.PI) h += 2 * Math.PI;
      }
      this.heading[i] = h;
    }
  }

  _buildFromSegments(routeDef) {
    const totalLen = routeDef.segments.reduce((acc, seg) => acc + seg[0], 0);
    this.length = totalLen;
    this.count = Math.max(2, Math.round(totalLen / this.step) + 1);

    this.px = new Float64Array(this.count);
    this.py = new Float64Array(this.count);
    this.pz = new Float64Array(this.count);
    this.heading = new Float64Array(this.count);

    let heading = (routeDef.startHeadingDeg || 0) * DEG2RAD;
    let x = routeDef.startX || 0;
    let z = routeDef.startZ || 0;
    let segIdx = 0;
    let segStart = 0;

    this.px[0] = x;
    this.pz[0] = z;
    this.py[0] = lerpPiecewise(this.elevationPoints, 0, 0);
    this.heading[0] = heading;

    for (let i = 1; i < this.count; i++) {
      const sMid = (i - 0.5) * this.step;
      while (segIdx < routeDef.segments.length - 1 && sMid > segStart + routeDef.segments[segIdx][0]) {
        segStart += routeDef.segments[segIdx][0];
        segIdx++;
      }
      const [segLen, turnDeg] = routeDef.segments[segIdx];
      const u = segLen > 0 ? clamp((sMid - segStart) / segLen, 0, 1) : 0;
      const dHeading = segLen > 0 ? ((turnDeg * DEG2RAD) / segLen) * (1 - Math.cos(2 * Math.PI * u)) * this.step : 0;
      heading += dHeading;
      x += Math.sin(heading) * this.step;
      z -= Math.cos(heading) * this.step;

      const s = i * this.step;
      this.px[i] = x;
      this.pz[i] = z;
      this.py[i] = lerpPiecewise(this.elevationPoints, s, 0);
      this.heading[i] = heading;
    }
  }

  _indexFloat(s) {
    return clamp(s / this.step, 0, this.count - 1.0001);
  }

  headingAt(s) {
    const f = this._indexFloat(s);
    const i = f | 0;
    const t = f - i;
    return this.heading[i] + (this.heading[i + 1] - this.heading[i]) * t;
  }

  elevationAt(s) {
    const f = this._indexFloat(s);
    const i = f | 0;
    const t = f - i;
    return this.py[i] + (this.py[i + 1] - this.py[i]) * t;
  }

  widthAt(s) {
    return lerpPiecewise(this.widthPoints, s, 10);
  }

  sidewalkAt(s) {
    return lerpPiecewise(this.sidewalkPoints, s, 2);
  }

  pointAt(s, lateralOffset = 0, out = {}) {
    const f = this._indexFloat(s);
    const i = f | 0;
    const t = f - i;
    const h = this.heading[i] + (this.heading[i + 1] - this.heading[i]) * t;
    const sinH = Math.sin(h);
    const cosH = Math.cos(h);
    const extra = s < 0 ? s : s > this.length ? s - this.length : 0;

    out.x = this.px[i] + (this.px[i + 1] - this.px[i]) * t + cosH * lateralOffset + sinH * extra;
    out.z = this.pz[i] + (this.pz[i + 1] - this.pz[i]) * t + sinH * lateralOffset - cosH * extra;
    out.y = this.py[i] + (this.py[i + 1] - this.py[i]) * t;
    out.heading = h;
    return out;
  }
}
