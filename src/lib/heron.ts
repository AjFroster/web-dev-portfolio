// The Citadel of Mist familiar: Halo Heron by day, Ash Heron at dusk.
// Ported from ClimbLab/spirits.js (spirit 1 only). Drawn on a canvas in local
// coordinates, roughly 300 × 220 units centred on the body, facing right.

type Ctx = CanvasRenderingContext2D;
const { sin, cos, PI, abs, max } = Math;

export function drawHeron(c: Ctx, dark: boolean, t: number) {
  c.save();
  const d = dark;
  const s = t * (d ? 3.6 : 2.65) + 1;
  const F = sin(s), B = cos(s * 0.55);
  const K = d ? '#220e25' : '#123558'; // outline
  const M = d ? '#65224a' : '#216595'; // main body
  const A = d ? '#fb6031' : '#4de8ff'; // accent
  const G = d ? '#ffbf54' : '#fff3a6'; // gems
  const W = d ? '#482038' : '#f2ffff'; // pale
  const L = d ? '#ff9851' : '#b8eaff'; // feather veins
  c.lineJoin = 'round';
  c.lineCap = 'round';

  const local = (x: number, y: number, a: number, fn: () => void, k = 1, h = k) => {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(k, h); fn(); c.restore();
  };
  const shape = (p: string, col: string | CanvasGradient | null, edge: string | null = K, width = 1.5) => {
    const path = new Path2D(p);
    if (col) { c.fillStyle = col; c.fill(path); }
    if (edge) { c.lineWidth = width; c.strokeStyle = edge; c.stroke(path); }
  };
  const oval = (x: number, y: number, w: number, h: number, col: string | CanvasGradient, angle = 0, edge: string | null = null) => {
    c.beginPath(); c.ellipse(x, y, w, h, angle, 0, 7); c.fillStyle = col; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = 1.5; c.stroke(); }
  };
  const gem = (x: number, y: number, r: number, col: string) =>
    local(x, y, 0, () => shape('M0 -1 L.32 -.25 1 0 .32 .25 0 1 -.32 .25 -1 0 -.32 -.25 Z', col, null), r);
  const halo = (x: number, y: number, w: number) => local(x, y, 0.14 * B, () => {
    c.beginPath(); c.ellipse(0, 0, w, w * 0.27, 0, 0, 7);
    c.strokeStyle = K; c.lineWidth = 4; c.stroke();
    c.lineWidth = 2; c.strokeStyle = G; c.stroke();
    gem(w, 0, 4, G);
  });

  c.translate(0, B * 4);
  c.scale(0.9, 0.9);

  // Drifting sparks behind the bird.
  for (let j = 0; j < 14; j++) {
    const u = (j * 0.618 + t * 0.24) % 1;
    c.globalAlpha = sin(PI * u);
    gem(58 - u * 198, 39 * sin(j * 17 + u * 3) + (d ? -1 : 1) * u * 37, 1.6 + (j % 4), j % 2 ? A : G);
  }
  c.globalAlpha = 1;

  const grad = c.createLinearGradient(0, -50, -5, 28);
  grad.addColorStop(0, W); grad.addColorStop(0.65, d ? M : '#bde9ff'); grad.addColorStop(1, M);

  const wing = (x: number, y: number, k: number, a = 0, back = false) => local(x, y, a + (back ? 0.27 : 0) + F * 0.28, () => {
    if (d) {
      shape('M0 0 Q-10 -71 -43 -83 L-39 -68 Q-78 -75 -107 -55 Q-75 -54 -78 -23 Q-54 -38 -43 -6 Q-26 -24 0 0', back ? K : M, K, 3);
      shape('M0 0 Q-18 -45 -39 -68 L-78 -23 M-39 -68 L-43 -6 M-105 -55 Q-78 -68 -39 -68 L-43 -83', null, A, 2);
      shape('M-16 -25 L-39 -66 -27 -36 -39 -21 Z', G, null);
    } else {
      for (let j = 0; j < 7; j++) local(-3 * j, 0, -j * 0.145, () => {
        const fx = -84 + 6 * j, fy = -82 + 7 * j;
        shape(`M0 0 Q-17 -38 ${fx} ${fy} Q-55 -6 0 0`, back ? L : j % 2 ? W : '#d4f6ff', M, 1.35);
        shape(`M0 0 L${fx * 0.8} ${fy * 0.8}`, null, L, 1);
      });
      shape('M0 0 Q-9 -40 -53 -47 Q-43 -17 -27 -19 Q-34 -7 0 0', back ? M : A, M);
    }
    gem(-27, -30, 7, G);
  }, k, k * (0.86 + 0.16 * B));

  const tails = (x: number, y: number, count: number, len: number, spread: number) => {
    for (let i = 0; i < count; i++) {
      const v = (i - (count - 1) / 2) / max(1, (count - 1) / 2);
      const e = -len * (1 - 0.22 * abs(v)), f = v * spread + sin(s * 0.8 + i) * 12;
      local(x, y, 0, () => {
        shape(`M0 -4 C-35 ${-14 + v * spread} ${e * 0.7} ${f + 25 * F} ${e} ${f} Q${e * 0.58} ${f - 20 * B} 0 6`, i % 2 ? M : W, K);
        gem(e, f, d ? 5 : 7, i % 2 ? G : A);
      });
    }
  };

  const face = (x: number, y: number, k: number) => local(x, y, 0, () => {
    if (d) for (let j = 0; j < 2; j++) local(-j * 8, -j * 4, 0, () => shape('M-8 -3 Q-29 -16 -27 -36 Q-12 -19 3 -14 L6 -7', K, A));
    else shape('M2 -8 Q-18 -14 -35 -24 Q-29 -8 -7 0', W, M);
    shape(d ? 'M4 -7 Q34 -5 26 16 L10 7' : 'M3 -5 L36 4 6 8', G);
    oval(0, 0, 18, 15, W, 0, K);
    shape('M-16 -6 L11 -2 15 -6 11 4 -6 7', K, null);
    oval(6, 0, 5, 2.8, d ? G : A, -0.25);
    gem(7, 0, 2, 'white');
    if (!d) halo(-3, -26, 16);
  }, k);

  const body = () => {
    oval(0, 8, 43, 21, grad, -0.15, K);
    shape('M-27 4 Q0 15 21 4 Q-1 24 -27 4', A, null);
    gem(8, 13, 8, G);
  };

  tails(-19, 12, 3, 106, 26);
  wing(12, 4, 0.86, 0.2, true);
  body();
  shape('M14 12 Q72 18 58 -29 Q55 -43 80 -40 L82 -57 Q36 -68 40 -23 Q47 -6 14 -7', W);
  face(81, -48, 0.95);
  wing(-9, 8, 0.95);
  c.restore();
}

/** Mid-transformation frame: the old form folds into a spark burst and the new one unfolds from it. */
export function drawMorph(c: Ctx, toDark: boolean, p: number, t: number) {
  const ease = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
  const out = 1 - ease;
  if (out > 0.02) {
    c.save(); c.globalAlpha = out; c.scale(0.55 + 0.45 * out, 0.55 + 0.45 * out); c.rotate(-0.6 * ease);
    drawHeron(c, !toDark, t); c.restore();
  }
  if (ease > 0.02) {
    c.save(); c.globalAlpha = ease; c.scale(0.55 + 0.45 * ease, 0.55 + 0.45 * ease); c.rotate(0.6 * out);
    drawHeron(c, toDark, t); c.restore();
  }
  // Ring of sparks that peaks halfway through.
  const burst = sin(PI * p);
  c.save();
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * PI * 2 + p * 2.4, r = 30 + 85 * p;
    c.globalAlpha = burst * (0.5 + 0.5 * ((i % 3) / 2));
    c.fillStyle = i % 2 ? (toDark ? '#ffbf54' : '#fff3a6') : (toDark ? '#fb6031' : '#4de8ff');
    c.beginPath(); c.arc(cos(a) * r, sin(a) * r * 0.7, 2 + (i % 3), 0, 7); c.fill();
  }
  c.restore();
}
