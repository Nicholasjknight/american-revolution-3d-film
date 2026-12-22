/**
 * Deterministic math, seeded PRNG, 2D noise, FBM, and geometric signed-distance helpers
 * for procedural painterly 18th-century regional 3D dioramas.
 */

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

export function hash2(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function valueNoise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uz);
}

export function fbm2D(x, z, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += (valueNoise2D(x * freq, z * freq) * 2 - 1) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / (norm || 1);
}

/** Distance from point (px, pz) to line segment (ax, az)-(bx, bz). */
export function distToSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  let t = lenSq > 1e-8 ? (wx * vx + wz * vz) / lenSq : 0;
  t = clamp(t, 0, 1);
  const dx = px - (ax + vx * t);
  const dz = pz - (az + vz * t);
  return Math.hypot(dx, dz);
}

/** Distance from point (px, pz) to a polyline [[x, z], ...]. */
export function distToPolyline(px, pz, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = distToSegment(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    if (d < best) best = d;
  }
  return best;
}

/** Distance and local width interpolation along a variable-width river/channel polyline [[x, z, halfWidth], ...]. */
export function channelSignedDist(px, pz, pts) {
  let bestSigned = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const vx = b[0] - a[0];
    const vz = b[1] - a[1];
    const lenSq = vx * vx + vz * vz;
    let t = lenSq > 1e-8 ? ((px - a[0]) * vx + (pz - a[1]) * vz) / lenSq : 0;
    t = clamp(t, 0, 1);
    const dx = px - (a[0] + vx * t);
    const dz = pz - (a[1] + vz * t);
    const d = Math.hypot(dx, dz);
    const hw = lerp(a[2], b[2], t);
    const signed = d - hw; // < 0 means inside water channel
    if (signed < bestSigned) bestSigned = signed;
  }
  return bestSigned;
}

/** Point-in-polygon + signed distance (positive inside, negative outside). */
export function polygonSignedDist(px, pz, poly) {
  let inside = false;
  let minDistSq = Infinity;
  const n = poly.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    const intersect = (zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-12) + xi;
    if (intersect) inside = !inside;

    const vx = xj - xi;
    const vz = zj - zi;
    const lenSq = vx * vx + vz * vz;
    let t = lenSq > 1e-8 ? ((px - xi) * vx + (pz - zi) * vz) / lenSq : 0;
    t = clamp(t, 0, 1);
    const dx = px - (xi + vx * t);
    const dz = pz - (zi + vz * t);
    const dSq = dx * dx + dz * dz;
    if (dSq < minDistSq) minDistSq = dSq;
  }
  const dist = Math.sqrt(minDistSq);
  return inside ? dist : -dist;
}

/** Smooth Gaussian hill contribution. */
export function hill(px, pz, cx, cz, rx, rz, height, angle = 0) {
  const dx = px - cx;
  const dz = pz - cz;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const lx = (dx * c - dz * s) / rx;
  const lz = (dx * s + dz * c) / rz;
  const r2 = lx * lx + lz * lz;
  if (r2 > 9) return 0;
  return height * Math.exp(-r2);
}

/** Evaluate a Catmull-Rom curve over 2D/3D points at normalized t in [0, 1]. */
export function evalPolyline2D(pts, t) {
  if (!pts || pts.length === 0) return { x: 0, z: 0, dx: 0, dz: 1 };
  if (pts.length === 1) return { x: pts[0][0], z: pts[0][1], dx: 0, dz: 1 };
  const segLens = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    segLens.push(l);
    total += l;
  }
  const target = clamp(t, 0, 1) * (total || 1);
  let acc = 0;
  for (let i = 0; i < segLens.length; i++) {
    if (acc + segLens[i] >= target || i === segLens.length - 1) {
      const localT = segLens[i] > 1e-6 ? clamp((target - acc) / segLens[i], 0, 1) : 0;
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const t2 = localT * localT;
      const t3 = t2 * localT;
      const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * localT + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const z = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * localT + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      const dx = 0.5 * ((-p0[0] + p2[0]) + 2 * (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * localT + 3 * (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t2);
      const dz = 0.5 * ((-p0[1] + p2[1]) + 2 * (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * localT + 3 * (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t2);
      const mag = Math.hypot(dx, dz) || 1;
      return { x, z, dx: dx / mag, dz: dz / mag };
    }
    acc += segLens[i];
  }
  const last = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  const mag = Math.hypot(last[0] - prev[0], last[1] - prev[1]) || 1;
  return { x: last[0], z: last[1], dx: (last[0] - prev[0]) / mag, dz: (last[1] - prev[1]) / mag };
}
