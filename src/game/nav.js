// Street routing for the city: a coarse walkability grid built once from the game's own collision test, then A* + line-of-sight smoothing.
// Pure functions, no three.js: main.js supplies `blocked(x,z)` and the bounds.
const CELL = 2.5;

export function buildGrid(blocked, b) {
  const nx = Math.ceil((b.x1 - b.x0) / CELL), nz = Math.ceil((b.z1 - b.z0) / CELL), open = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) open[j * nx + i] = blocked(b.x0 + (i + .5) * CELL, b.z0 + (j + .5) * CELL) ? 0 : 1;
  return { nx, nz, open, x0: b.x0, z0: b.z0 };
}
const cx = (g, x) => Math.min(g.nx - 1, Math.max(0, Math.floor((x - g.x0) / CELL))), cz = (g, z) => Math.min(g.nz - 1, Math.max(0, Math.floor((z - g.z0) / CELL)));
const wx = (g, i) => g.x0 + (i + .5) * CELL, wz = (g, j) => g.z0 + (j + .5) * CELL;

/** nearest open cell to a world point (ring search) */
function snap(g, x, z) {
  const i0 = cx(g, x), j0 = cz(g, z); if (g.open[j0 * g.nx + i0]) return [i0, j0];
  for (let r = 1; r < 30; r++) { let best = null, bd = 1e9; for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) { if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) !== r || i < 0 || j < 0 || i >= g.nx || j >= g.nz || !g.open[j * g.nx + i]) continue; const d = (i - i0) ** 2 + (j - j0) ** 2; if (d < bd) { bd = d; best = [i, j]; } } if (best) return best; }
  return null;
}
function los(g, ax, az, bx, bz) { // can we walk the straight line between two cells?
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d * 1.5);
  for (let k = 1; k < n; k++) { const t = k / n, i = Math.round(ax + (bx - ax) * t), j = Math.round(az + (bz - az) * t); if (!g.open[j * g.nx + i]) return false; }
  return true;
}

class Heap { constructor() { this.a = []; } get size() { return this.a.length; }
  push(k, v) { const a = this.a; a.push([k, v]); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top[1]; } }

/** Route from (fx,fz) to (tx,tz). Returns { pts: [[x,z],...], len } or null when no way through. */
export function findPath(g, fx, fz, tx, tz) {
  const s = snap(g, fx, fz), e = snap(g, tx, tz); if (!s || !e) return null;
  const N = g.nx * g.nz, gs = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N), h = new Heap(), si = s[1] * g.nx + s[0], ei = e[1] * g.nx + e[0];
  const H = (i, j) => { const dx = Math.abs(i - e[0]), dz = Math.abs(j - e[1]); return (dx + dz) + (Math.SQRT2 - 2) * Math.min(dx, dz); };
  gs[si] = 0; h.push(H(s[0], s[1]), si);
  while (h.size) {
    const cur = h.pop(); if (closed[cur]) continue; closed[cur] = 1; if (cur === ei) break;
    const ci = cur % g.nx, cj = (cur / g.nx) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const ni = ci + di, nj = cj + dj; if (ni < 0 || nj < 0 || ni >= g.nx || nj >= g.nz) continue; const n = nj * g.nx + ni; if (!g.open[n] || closed[n]) continue;
      if (di && dj && (!g.open[cj * g.nx + ni] || !g.open[nj * g.nx + ci])) continue; // no cutting corners
      const ng = gs[cur] + (di && dj ? Math.SQRT2 : 1); if (ng < gs[n]) { gs[n] = ng; from[n] = cur; h.push(ng + H(ni, nj), n); }
    }
  }
  let end = ei;
  if (!closed[ei]) { // the goal sits in a sealed pocket (fenced yard): lead to the reachable cell nearest to it instead
    let bd = 1e9; end = -1; for (let c = 0; c < N; c++) if (closed[c]) { const d = (c % g.nx - e[0]) ** 2 + (((c / g.nx) | 0) - e[1]) ** 2; if (d < bd) { bd = d; end = c; } }
    if (end < 0) return null;
  }
  const cells = []; for (let c = end; c !== -1; c = from[c]) cells.push([c % g.nx, (c / g.nx) | 0]); cells.reverse();
  // string-pull: keep only the corners we cannot see past
  const keep = [cells[0]]; let a = 0; while (a < cells.length - 1) { let b = cells.length - 1; while (b > a + 1 && !los(g, cells[a][0], cells[a][1], cells[b][0], cells[b][1])) b--; keep.push(cells[b]); a = b; }
  const pts = [[fx, fz]]; keep.slice(1, -1).forEach(c => pts.push([wx(g, c[0]), wz(g, c[1])])); pts.push([tx, tz]);
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return { pts, len };
}

/** Where along the route are we: the nearest point on it, how far is left, and a point `ahead` metres further on. */
export function progress(route, px, pz, ahead = 10) {
  const P = route.pts; let bi = 0, bd = 1e9, bt = 0;
  for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)), d = Math.hypot(px - (ax + dx * t), pz - (az + dz * t)); if (d < bd) { bd = d; bi = i; bt = t; } }
  const segL = i => Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
  let left = segL(bi) * (1 - bt); for (let i = bi + 1; i < P.length - 1; i++) left += segL(i);
  let rem = ahead, i = bi, t = bt, x = 0, z = 0; for (;;) { const l = segL(i) * (1 - t); if (rem <= l || i >= P.length - 2) { const u = Math.min(1, t + rem / (segL(i) || 1)); x = P[i][0] + (P[i + 1][0] - P[i][0]) * u; z = P[i][1] + (P[i + 1][1] - P[i][1]) * u; break; } rem -= l; i++; t = 0; }
  return { off: bd, left, ahead: [x, z], seg: bi };
}

/** Points every `step` metres along the rest of the route, starting `from` metres ahead of the player: [{x,z,a,d}] (a = heading, d = metres ahead). */
export function sample(route, px, pz, step, count, phase = 0, from = 3) {
  const P = route.pts, pr = progress(route, px, pz, 0), out = []; let next = from + phase, walked = 0;
  for (let i = pr.seg; i < P.length - 1 && out.length < count; i++) {
    const ax = P[i][0], az = P[i][1], bx = P[i + 1][0], bz = P[i + 1][1], L = Math.hypot(bx - ax, bz - az) || 1, a = Math.atan2(-(bx - ax), -(bz - az));
    let s0 = 0; if (i === pr.seg) s0 = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (pz - az) * (bz - az)) / (L * L))) * L;
    for (let s = s0; ; ) { const at = s + (next - walked); if (at > L || out.length >= count) { walked += L - s; break; } out.push({ x: ax + (bx - ax) * at / L, z: az + (bz - az) * at / L, a, d: next }); walked += at - s; s = at; next += step; }
  }
  return out;
}
