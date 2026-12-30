import type { Tile } from '../sim/types';
import { BOARD, STAGE } from './layout';
import { circle, clamp, ellipse, ink, line, poly, rgrad, rr, snowflake, star, TAU, vgrad, type Ctx } from './util';

interface Theme {
  sky: string[];
  far: string;
  near: string;
  ground: string[];
  tileA: string;
  tileB: string;
  edge: string;
  fir: string;
  firLit: string;
  house: string;
  window: string;
  turf: string;
  water: string;
  glow: number;
}

export const THEMES: Record<1 | 2 | 3, Theme> = {
  1: {
    sky: ['#2f3f8f', '#7a6cc0', '#f2a08c', '#ffd2a0'],
    far: '#8f86c9',
    near: '#6a72b8',
    ground: ['#d9e4ff', '#b9ccf4'],
    tileA: '#eaf1ff',
    tileB: '#d7e4fc',
    edge: '#a9bfec',
    fir: '#2f5d78',
    firLit: '#e6f0ff',
    house: '#8a4f5e',
    window: '#ffd46b',
    turf: '#7d9a5a',
    water: '#5aa0dc',
    glow: 0.5,
  },
  2: {
    sky: ['#0b1238', '#17265f', '#2d4b8f', '#5a7fc0'],
    far: '#25397a',
    near: '#1b2c63',
    ground: ['#8ea6da', '#6c86c4'],
    tileA: '#aec2ee',
    tileB: '#9bb2e4',
    edge: '#6f8bcb',
    fir: '#16345a',
    firLit: '#b9cdf5',
    house: '#4a3560',
    window: '#ffcb52',
    turf: '#5c7a5a',
    water: '#3f7fd0',
    glow: 0.85,
  },
  3: {
    sky: ['#58b6e8', '#9ad8f2', '#ffe9bd', '#ffdf9a'],
    far: '#9cc7d9',
    near: '#7fb58f',
    ground: ['#eef4ea', '#cfe0c0'],
    tileA: '#fbfdff',
    tileB: '#e9f1fb',
    edge: '#b5cbdc',
    fir: '#3d8a63',
    firLit: '#ffffff',
    house: '#b0604a',
    window: '#fff0b0',
    turf: '#83ad4f',
    water: '#62abd8',
    glow: 0.35,
  },
};

const HORIZON = 132;

/** Pseudo-random but stable numbers, so the scenery does not jump on resize. */
const noise = (i: number) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function fir(c: Ctx, x: number, y: number, h: number, th: Theme): void {
  rr(c, x - h * 0.05, y - h * 0.14, h * 0.1, h * 0.16, 1);
  c.fillStyle = '#4a3040';
  c.fill();
  for (let i = 0; i < 3; i++) {
    const top = y - h + i * h * 0.24;
    const w = h * (0.2 + i * 0.09);
    const bottom = top + h * 0.42;
    poly(c, [x, top, x + w, bottom, x, bottom - h * 0.05, x - w, bottom]);
    c.fillStyle = th.fir;
    c.fill();
    poly(c, [x, top, x + w * 0.45, top + h * 0.19, x + w * 0.1, top + h * 0.15, x - w * 0.2, top + h * 0.23, x - w * 0.45, top + h * 0.19]);
    c.fillStyle = th.firLit;
    c.fill();
  }
}

function cottage(c: Ctx, x: number, y: number, s: number, th: Theme, i: number): void {
  c.fillStyle = th.house;
  c.fillRect(x, y - 30 * s, 54 * s, 30 * s);
  poly(c, [x - 8 * s, y - 28 * s, x + 27 * s, y - 56 * s, x + 62 * s, y - 28 * s]);
  c.fillStyle = th.firLit;
  c.fill();
  c.fillRect(x + 38 * s, y - 58 * s, 9 * s, 18 * s);
  c.fillStyle = th.window;
  c.fillRect(x + 9 * s, y - 20 * s, 12 * s, 11 * s);
  if (noise(i) > 0.35) c.fillRect(x + 33 * s, y - 20 * s, 12 * s, 11 * s);
}

/** Everything that does not move. `mx` and `my` are the margins outside the stage. */
export function paintBackdrop(c: Ctx, world: 1 | 2 | 3, mx: number, my: number): void {
  const th = THEMES[world];
  const x0 = -mx;
  const x1 = STAGE.w + mx;
  const w = x1 - x0;
  c.fillStyle = vgrad(c, -my, HORIZON + 10, ...th.sky);
  c.fillRect(x0, -my, w, HORIZON + my + 20);

  if (world === 2) {
    for (let i = 0; i < 120; i++) {
      c.globalAlpha = 0.3 + noise(i * 3) * 0.7;
      circle(c, x0 + noise(i) * w, -my + noise(i + 500) * (HORIZON + my - 30), 0.6 + noise(i + 90) * 1.4);
      c.fillStyle = '#fff';
      c.fill();
    }
    c.globalAlpha = 1;
    // Aurora.
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const [shift, tint, lift] of [[0, '90,255,190', 0], [90, '110,140,255', -16]] as const) {
      for (let i = 0; i < 190; i++) {
        const x = 260 + shift + i * 4;
        const y = 44 + lift + Math.sin(i * 0.06 + shift) * 20 + Math.sin(i * 0.021) * 14;
        const fade = Math.sin((i / 189) * Math.PI) * (0.65 + 0.35 * Math.sin(i * 0.33 + shift));
        c.fillStyle = vgrad(c, y - 70, y + 26, `rgba(${tint},0)`, `rgba(${tint},${0.1 * fade})`, `rgba(${tint},${0.34 * fade})`, `rgba(${tint},0)`);
        c.fillRect(x, y - 70, 4.5, 96);
      }
    }
    c.restore();
  }
  const sunX = world === 3 ? 1130 : 1040;
  const sunY = world === 1 ? 92 : 58;
  circle(c, sunX, sunY, 130);
  c.fillStyle = rgrad(c, sunX, sunY, 130, world === 2 ? 'rgba(220,235,255,.45)' : 'rgba(255,240,190,.75)', 'rgba(255,240,200,0)');
  c.fill();
  circle(c, sunX, sunY, world === 2 ? 25 : 31);
  c.fillStyle = world === 2 ? '#f3f7ff' : '#fff6cf';
  c.fill();
  if (world === 2) {
    c.fillStyle = 'rgba(150,170,215,.5)';
    for (const [dx, dy, q] of [[-8, -5, 5], [7, 6, 4], [4, -11, 2.5]] as const) {
      circle(c, sunX + dx, sunY + dy, q);
      c.fill();
    }
  }

  for (const [color, base, amp, freq] of [[th.far, 92, 26, 0.0062], [th.near, 114, 15, 0.0104]] as const) {
    c.beginPath();
    c.moveTo(x0, HORIZON + 12);
    for (let x = x0; x <= x1 + 12; x += 12) c.lineTo(x, base - Math.sin(x * freq + base) * amp - Math.sin(x * freq * 2.7) * amp * 0.3);
    c.lineTo(x1, HORIZON + 12);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }

  c.fillStyle = vgrad(c, HORIZON - 6, STAGE.h + my, ...th.ground);
  c.beginPath();
  c.moveTo(x0, HORIZON + 6);
  for (let x = x0; x <= x1 + 24; x += 24) c.lineTo(x, HORIZON + Math.sin(x * 0.013) * 4);
  c.lineTo(x1, STAGE.h + my);
  c.lineTo(x0, STAGE.h + my);
  c.closePath();
  c.fill();

  for (let i = 0; i < 6; i++) cottage(c, 330 + i * 160 + noise(i) * 60, HORIZON + 2, 0.78 + noise(i + 7) * 0.25, th, i);
  for (let i = 0; i < 34; i++) fir(c, x0 + (i + noise(i + 40)) * (w / 34), HORIZON + 4 + noise(i) * 5, 36 + noise(i + 11) * 34, th);

  // Fence behind the field.
  for (let x = Math.ceil(x0 / 30) * 30; x < x1; x += 30) {
    poly(c, [x - 6, 152, x - 6, 128, x, 121, x + 6, 128, x + 6, 152]);
    ink(c, world === 2 ? '#7a6a9a' : '#b98a72', 1.8, 'rgba(28,40,83,.6)');
    ellipse(c, x, 122, 7, 3.5);
    c.fillStyle = th.firLit;
    c.fill();
  }
  c.fillStyle = world === 2 ? '#6b5c8c' : '#a67862';
  c.fillRect(x0, 138, w, 5);

  // Drifts around the field.
  for (let i = 0; i < 46; i++) {
    const side = i % 3;
    const x = side === 0 ? x0 + noise(i) * (mx + 210) : side === 1 ? 1222 + noise(i) * (mx + 60) : x0 + noise(i) * w;
    const y = side === 2 ? 694 + noise(i + 3) * (26 + my) : 175 + noise(i + 3) * 520;
    ellipse(c, x, y, 26 + noise(i + 5) * 44, 7 + noise(i + 6) * 8);
    c.fillStyle = 'rgba(255,255,255,.28)';
    c.fill();
  }

  if (world === 3) {
    for (let i = 0; i < 90; i++) {
      const x = i % 2 ? x0 + noise(i) * w : 1218 + noise(i) * (mx + 60);
      const y = i % 2 ? 690 + noise(i + 3) * (30 + my) : 165 + noise(i + 3) * 540;
      c.strokeStyle = noise(i) > 0.5 ? '#7fae4a' : '#5f9440';
      c.lineWidth = 2.4;
      c.lineCap = 'round';
      c.beginPath();
      for (const d of [-5, 0, 5]) {
        c.moveTo(x + d * 0.4, y);
        c.quadraticCurveTo(x + d * 0.5, y - 7, x + d, y - 11);
      }
      c.stroke();
      if (i % 9 === 0) {
        circle(c, x, y - 13, 4);
        ink(c, i % 2 ? '#ffffff' : '#9f7bff', 1.4, 'rgba(28,40,83,.5)');
      }
    }
  }

  // Field frame: a packed snow bank.
  const { x, y, cw, ch } = BOARD;
  rr(c, x - 12, y - 8, cw * 9 + 24, ch * 5 + 20, 22);
  c.fillStyle = th.edge;
  c.fill();
  rr(c, x - 12, y - 11, cw * 9 + 24, ch * 5 + 17, 22);
  c.fillStyle = 'rgba(255,255,255,.35)';
  c.fill();

  paintHome(c, th, world, mx, my);
}

export const TREE = { x: 84, y: 470, h: 262 };

function paintHome(c: Ctx, th: Theme, world: number, mx: number, my: number): void {
  const x0 = -mx - 10;
  // House wall with a lit window at the left edge.
  c.fillStyle = 'rgba(28,40,83,.16)';
  c.fillRect(x0, 168, mx + 44, 560 + my);
  const wall = 26;
  for (let y = 186; y < 640; y += 25) {
    rr(c, x0, y, mx + wall + 10 + (Math.round(y / 25) % 2 ? 9 : 0), 25, 6);
    ink(c, Math.round(y / 25) % 2 ? '#b8714f' : '#a7623f', 2, 'rgba(28,40,83,.65)');
  }
  poly(c, [x0, 100, wall + 2, 142, wall + 42, 196, wall + 22, 200, x0, 176]);
  ink(c, th.firLit, 3);
  if (mx > 70) {
    const wx = -mx / 2 - 40;
    rr(c, wx, 300, 80, 92, 6);
    ink(c, '#fff3d6', 3);
    rr(c, wx + 9, 309, 62, 74, 3);
    ink(c, rgrad(c, wx + 40, 346, 60, '#fff6c9', th.window), 2);
    line(c, [wx + 40, 309, wx + 40, 383], 4, '#fff3d6');
    line(c, [wx + 9, 344, wx + 71, 344], 4, '#fff3d6');
  }
  const { x, y, h } = TREE;
  // Warm pool of light under the tree.
  ellipse(c, x, y + 8, 135, 46);
  c.fillStyle = rgrad(c, x, y + 8, 135, 'rgba(255,214,120,.6)', 'rgba(255,214,120,0)');
  c.fill();
  ellipse(c, x, y + 6, 58, 13);
  c.fillStyle = 'rgba(28,40,83,.25)';
  c.fill();
  rr(c, x - 11, y - 34, 22, 40, 3);
  ink(c, '#7a4a35', 2.6);
  for (let i = 3; i >= 0; i--) {
    const top = y - h + i * h * 0.175;
    const half = h * (0.15 + i * 0.066);
    const bottom = top + h * 0.33;
    c.beginPath();
    c.moveTo(x, top);
    c.quadraticCurveTo(x + half * 0.45, bottom - h * 0.09, x + half, bottom);
    for (let j = 0; j < 4; j++) {
      const a = x + half - ((j + 0.5) * half) / 2;
      const b = x + half - ((j + 1) * half) / 2;
      c.quadraticCurveTo(a, bottom + 13, b, bottom);
    }
    c.quadraticCurveTo(x - half * 0.45, bottom - h * 0.09, x, top);
    ink(c, vgrad(c, top, bottom, '#3fa06b', '#23714f'), 3);
    c.beginPath();
    c.moveTo(x, top + 2);
    c.quadraticCurveTo(x - half * 0.36, bottom - h * 0.12, x - half * 0.75, bottom - 8);
    c.quadraticCurveTo(x - half * 0.3, bottom - h * 0.09, x - half * 0.05, top + h * 0.13);
    c.closePath();
    c.fillStyle = 'rgba(255,255,255,.75)';
    c.fill();
  }
  const gifts: [number, number, number, string, string][] = [
    [-60, 26, 32, '#e4404f', '#ffd65c'],
    [-22, 34, 26, '#4d7be0', '#ffffff'],
    [16, 28, 36, '#8a4fe0', '#ffd65c'],
  ];
  for (const [dx, dy, s, color, ribbon] of gifts) {
    rr(c, x + dx, y + dy - s, s, s, 4);
    ink(c, color, 2.6);
    c.fillStyle = ribbon;
    c.fillRect(x + dx + s * 0.4, y + dy - s + 1.5, s * 0.2, s - 3);
    for (const q of [-1, 1]) {
      ellipse(c, x + dx + s / 2 + q * 6, y + dy - s - 3, 6, 4, q * 0.4);
      ink(c, ribbon, 1.8);
    }
  }
  if (world === 2) snowflake(c, x + 90, y - 250, 9, 'rgba(255,255,255,.35)', 2);
}

const BULBS = ['#ff5a6e', '#ffd65c', '#6be0ff', '#b98aff', '#7df09a'];

/** Garland on the tree; `alarm` makes it blink faster. */
export function drawTreeLights(c: Ctx, t: number, alarm: boolean): void {
  const { x, y, h } = TREE;
  for (let i = 0; i < 22; i++) {
    const k = i / 21;
    const spread = h * (0.05 + k * 0.24);
    const bx = x + Math.sin(i * 2.4) * spread;
    const by = y - h * 0.9 + k * h * 0.78;
    const on = Math.sin(t * (alarm ? 11 : 2.4) + i * 1.9) > -0.25;
    const color = BULBS[i % BULBS.length]!;
    if (on) {
      c.globalAlpha = 0.45;
      circle(c, bx, by, 12);
      c.fillStyle = color;
      c.fill();
      c.globalAlpha = 1;
    }
    circle(c, bx, by, 4.6);
    ink(c, on ? color : '#4a5a7a', 1.6);
  }
  const pulse = 1 + Math.sin(t * 3) * 0.06;
  circle(c, x, y - h - 3, 32 * pulse);
  c.fillStyle = rgrad(c, x, y - h - 3, 32 * pulse, 'rgba(255,240,160,.9)', 'rgba(255,220,100,0)');
  c.fill();
  star(c, x, y - h - 3, 17 * pulse);
  ink(c, '#ffd65c', 2.6);
}

/** Outline of an uneven puddle inside a cell. */
function blob(c: Ctx, cx: number, cy: number, rx: number, ry: number, seed: number): void {
  c.beginPath();
  const n = 9;
  const at = (i: number): [number, number] => {
    const a = (i * TAU) / n;
    const q = 0.88 + noise(seed + (i % n) * 7) * 0.22;
    return [cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q];
  };
  for (let i = 0; i < n; i++) {
    const [ax, ay] = at(i);
    const [bx, by] = at(i + 1);
    if (i === 0) c.moveTo((ax + bx) / 2, (ay + by) / 2);
    const [dx, dy] = at(i + 2);
    c.quadraticCurveTo(bx, by, (bx + dx) / 2, (by + dy) / 2);
  }
  c.closePath();
}

export function drawTile(c: Ctx, tile: Tile, row: number, col: number, open: boolean, world: 1 | 2 | 3, t: number): void {
  const th = THEMES[world];
  const { cw, ch } = BOARD;
  const x = BOARD.x + col * cw;
  const y = BOARD.y + row * ch;
  const cx = x + cw / 2;
  const cy = y + ch / 2;
  const seed = row * 31 + col * 17;
  rr(c, x + 1.5, y + 1.5, cw - 3, ch - 3, 13);
  c.fillStyle = (row + col) % 2 ? th.tileA : th.tileB;
  if (!open) c.globalAlpha = 0.4;
  c.fill();
  c.globalAlpha = 1;
  if (!open) {
    // Closed lanes are full of small firs.
    if ((row * 3 + col) % 2 === 0) fir(c, cx, cy + 34, 66, th);
    return;
  }
  if (tile.kind === 'snow') {
    c.fillStyle = 'rgba(255,255,255,.55)';
    ellipse(c, x + 26 + noise(seed) * 50, y + 22 + noise(seed + 1) * 55, 13, 4);
    c.fill();
    if (tile.warmth > 0.05) {
      c.globalAlpha = clamp(tile.warmth) * 0.75;
      blob(c, cx, cy + 4, cw * 0.46 * (0.45 + tile.warmth * 0.5), ch * 0.42 * (0.45 + tile.warmth * 0.5), seed);
      c.fillStyle = '#8fb0d6';
      c.fill();
      c.globalAlpha = 1;
    }
    return;
  }
  if (tile.kind === 'puddle') {
    const k = clamp(tile.timer / 5, 0.35, 1);
    blob(c, cx, cy + 2, cw * 0.51 * k, ch * 0.49 * k, seed);
    c.fillStyle = th.turf;
    c.fill();
    blob(c, cx, cy + 3, cw * 0.46 * k, ch * 0.42 * k, seed + 3);
    c.fillStyle = th.water;
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = 'rgba(28,40,83,.25)';
    c.stroke();
    c.save();
    c.clip();
    c.globalAlpha = 0.5;
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2.4;
    c.lineCap = 'round';
    const shift = Math.sin(t * 1.4 + seed) * 5;
    c.beginPath();
    c.moveTo(cx - 24 + shift, cy - 9);
    c.quadraticCurveTo(cx - 8 + shift, cy - 15, cx + 9 + shift, cy - 9);
    c.moveTo(cx - 4 - shift, cy + 14);
    c.quadraticCurveTo(cx + 10 - shift, cy + 9, cx + 24 - shift, cy + 14);
    c.stroke();
    const ring = (t * 0.7 + noise(seed)) % 1;
    c.globalAlpha = (1 - ring) * 0.5;
    ellipse(c, cx - 14 + noise(seed + 9) * 30, cy + 8, ring * 20, ring * 9);
    c.stroke();
    c.restore();
    return;
  }
  rr(c, x + 3, y + 3, cw - 6, ch - 6, 13);
  c.fillStyle = vgrad(c, y, y + ch, '#c9f4ff', '#7fcdf0', '#a9e6fa');
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = 'rgba(255,255,255,.9)';
  c.stroke();
  c.save();
  c.clip();
  c.globalAlpha = 0.6;
  line(c, [x + 14, y + 62, x + 52, y + 16], 6, '#ffffff');
  line(c, [x + 32, y + 72, x + 78, y + 18], 3, '#ffffff');
  c.globalAlpha = 0.5;
  line(c, [x + 60, y + 92, x + 74, y + 74, x + 70, y + 62, x + 90, y + 50], 1.6, '#4f9ccc');
  line(c, [x + 74, y + 74, x + 94, y + 80], 1.6, '#4f9ccc');
  c.restore();
}
