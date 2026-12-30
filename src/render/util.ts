export type Ctx = CanvasRenderingContext2D;

export const TAU = Math.PI * 2;
export const INK = '#1c2853';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Frame-rate independent approach to a goal. */
export const damp = (a: number, b: number, rate: number, dt: number) => lerp(a, b, 1 - Math.exp(-rate * dt));
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const easeOutBack = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

export function circle(c: Ctx, x: number, y: number, r: number): void {
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, TAU);
}

export function ellipse(c: Ctx, x: number, y: number, rx: number, ry: number, rot = 0): void {
  c.beginPath();
  c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU);
}

export function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number | number[]): void {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

export function poly(c: Ctx, pts: readonly number[], close = true): void {
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) {
    if (i) c.lineTo(pts[i]!, pts[i + 1]!);
    else c.moveTo(pts[0]!, pts[1]!);
  }
  if (close) c.closePath();
}

/** Fills the current path and draws the common dark outline. */
export function ink(c: Ctx, fill: string | CanvasGradient, width = 2.5, stroke: string = INK): void {
  c.fillStyle = fill;
  c.fill();
  if (width <= 0) return;
  c.lineWidth = width;
  c.strokeStyle = stroke;
  c.lineJoin = 'round';
  c.stroke();
}

export function line(c: Ctx, pts: readonly number[], width: number, color: string): void {
  poly(c, pts, false);
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = color;
  c.stroke();
}

export function vgrad(c: Ctx, y0: number, y1: number, ...stops: string[]): CanvasGradient {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / Math.max(1, stops.length - 1), s));
  return g;
}

export function hgrad(c: Ctx, x0: number, x1: number, ...stops: string[]): CanvasGradient {
  const g = c.createLinearGradient(x0, 0, x1, 0);
  stops.forEach((s, i) => g.addColorStop(i / Math.max(1, stops.length - 1), s));
  return g;
}

export function rgrad(c: Ctx, x: number, y: number, r: number, ...stops: string[]): CanvasGradient {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach((s, i) => g.addColorStop(i / Math.max(1, stops.length - 1), s));
  return g;
}

export function snowflake(c: Ctx, x: number, y: number, r: number, color: string, width = 2, rot = 0): void {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    const cx = Math.cos(a);
    const sy = Math.sin(a);
    c.moveTo(0, 0);
    c.lineTo(cx * r, sy * r);
    for (const side of [-0.55, 0.55]) {
      c.moveTo(cx * r * 0.55, sy * r * 0.55);
      c.lineTo(cx * r * 0.55 + Math.cos(a + side) * r * 0.36, sy * r * 0.55 + Math.sin(a + side) * r * 0.36);
    }
  }
  c.stroke();
  c.restore();
}

export function star(c: Ctx, x: number, y: number, r: number, inner = 0.45, points = 5, rot = -Math.PI / 2): void {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot + (i * Math.PI) / points;
    const q = i % 2 ? r * inner : r;
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
}

/** A living flame: base at (x, y), grows up. */
export function flame(c: Ctx, x: number, y: number, h: number, t: number, seed = 0, cold = false): void {
  const layers: [number, string][] = cold
    ? [[1, '#7fb4ff'], [0.65, '#c5e2ff'], [0.35, '#ffffff']]
    : [[1, '#ff6a2b'], [0.7, '#ffb52e'], [0.4, '#fff3b0']];
  for (const [k, color] of layers) {
    const hh = h * k * (1 + 0.1 * Math.sin(t * 13 + seed * 3 + k * 5));
    const w = h * 0.36 * k;
    const sway = Math.sin(t * 8 + seed + k * 2) * h * 0.08;
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x - w * 1.5, y - hh * 0.1, x - w * 0.9, y - hh * 0.55, x + sway, y - hh);
    c.bezierCurveTo(x + w * 0.9, y - hh * 0.55, x + w * 1.5, y - hh * 0.1, x, y);
    c.fillStyle = color;
    c.fill();
  }
}

const sprites = new Map<string, HTMLCanvasElement>();
let spriteScale = 2;

/** Called on resize; cached pictures are redrawn for the new pixel density. */
export function setSpriteScale(scale: number): void {
  const next = clamp(Math.ceil(scale * 2) / 2, 1, 4);
  if (next === spriteScale) return;
  spriteScale = next;
  sprites.clear();
}

/** Draws a picture that never changes once, then reuses it. The origin is in the middle of the box. */
export function sprite(c: Ctx, key: string, half: number, paint: (c: Ctx) => void): void {
  let img = sprites.get(key);
  if (!img) {
    img = document.createElement('canvas');
    img.width = img.height = Math.ceil(half * 2 * spriteScale);
    const g = img.getContext('2d')!;
    g.scale(spriteScale, spriteScale);
    g.translate(half, half);
    paint(g);
    sprites.set(key, img);
  }
  c.drawImage(img, -half, -half, half * 2, half * 2);
}
