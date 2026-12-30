import type { EnemyId } from '../sim/types';
import { circle, ellipse, flame, hgrad, INK, ink, line, poly, rgrad, rr, TAU, vgrad, type Ctx } from './util';

export interface EnemyLook {
  type: EnemyId;
  /** Drives the walk; stops while the enemy stands. */
  walk: number;
  t: number;
  seed: number;
  health: number;
  attacking: boolean;
  boiling: boolean;
  frozen: boolean;
  /** 1 right after a bite or a throw. */
  kick: number;
}

/** Angry eyes that look left, at the snowmen. */
function eyes(c: Ctx, x: number, y: number, gap: number, r: number, o: EnemyLook, brow = INK): void {
  const blink = Math.sin(o.t * 1.1 + o.seed * 5) > 0.985 && !o.frozen ? 0.15 : 1;
  for (const s of [-1, 1]) {
    const ex = x + (s * gap) / 2;
    ellipse(c, ex, y, r, r * 1.15 * blink);
    ink(c, '#fffdf3', 1.8);
    if (blink === 1) {
      circle(c, ex - r * 0.35, y + r * 0.15, r * 0.5);
      c.fillStyle = INK;
      c.fill();
    }
    line(c, [ex - s * r * 1.1, y - r * 0.6, ex + s * r * 1.1, y - r * 1.65], r * 0.5, brow);
  }
}

function mouth(c: Ctx, x: number, y: number, w: number, o: EnemyLook): void {
  const open = o.attacking ? 0.5 + 0.5 * Math.sin(o.t * 14) : 0.15;
  c.beginPath();
  c.moveTo(x - w / 2, y);
  c.quadraticCurveTo(x, y - w * 0.18, x + w / 2, y);
  c.quadraticCurveTo(x, y + w * (0.3 + open * 0.6), x - w / 2, y);
  ink(c, '#5e1330', 2);
  c.fillStyle = '#fff';
  poly(c, [x - w * 0.25, y - 1, x - w * 0.05, y - 1, x - w * 0.15, y + w * 0.2]);
  c.fill();
  poly(c, [x + w * 0.05, y - 1, x + w * 0.25, y - 1, x + w * 0.15, y + w * 0.2]);
  c.fill();
}

function feet(c: Ctx, o: EnemyLook, gap: number, size: number, color: string, top = -12): void {
  for (const s of [-1, 1]) {
    const a = o.walk * 9 + (s > 0 ? Math.PI : 0);
    const lift = Math.max(0, Math.sin(a)) * size * 0.8;
    const x = s * gap + Math.cos(a) * size * 0.5;
    line(c, [s * gap * 0.8, top, x, -4 - lift], size * 0.45, INK);
    ellipse(c, x - size * 0.25, -size * 0.32 - lift, size * 0.72, size * 0.4);
    ink(c, color, 2);
  }
}

function shine(c: Ctx, x: number, y: number, h: number, w = 5): void {
  c.globalAlpha *= 0.65;
  line(c, [x, y, x, y + h], w, '#ffffff');
  c.globalAlpha /= 0.65;
}

function steam(c: Ctx, x: number, y: number, dir: number, o: EnemyLook, n = 3, size = 1): void {
  if (o.frozen) return;
  for (let i = 0; i < n; i++) {
    const k = (o.t * 1.3 + i / n + o.seed) % 1;
    c.globalAlpha = (1 - k) * 0.6;
    circle(c, x + dir * k * 34 * size + Math.sin(k * 6 + i) * 3, y - k * 26 * size, (4 + k * 9) * size);
    c.fillStyle = '#ffffff';
    c.fill();
  }
  c.globalAlpha = 1;
}

type Painter = (c: Ctx, o: EnemyLook) => void;

const candle: Painter = (c, o) => {
  feet(c, o, 9, 13, '#e2574c');
  const melt = (1 - o.health) * 16;
  const h = 58 - melt;
  c.save();
  c.translate(0, -8);
  rr(c, -18, -h, 36, h, [10, 10, 12, 12]);
  ink(c, hgrad(c, -18, 18, '#ffb39c', '#ff7d6b', '#d94f55'), 2.6);
  c.beginPath();
  c.moveTo(-19, -h + 8);
  c.quadraticCurveTo(-18, -h - 5, 0, -h - 5);
  c.quadraticCurveTo(18, -h - 5, 19, -h + 8);
  c.lineTo(19, -h + 17);
  c.arc(14, -h + 17, 5, 0, Math.PI);
  c.lineTo(9, -h + 11);
  c.arc(3, -h + 13, 6, 0, Math.PI);
  c.lineTo(-3, -h + 24);
  c.arc(-8, -h + 24, 5, 0, Math.PI);
  c.lineTo(-13, -h + 13);
  c.arc(-16, -h + 13, 3, 0, Math.PI);
  c.closePath();
  ink(c, '#ffe3cf', 2.4);
  line(c, [0, -h - 4, 1, -h - 12], 3, INK);
  if (!o.frozen) flame(c, 1, -h - 7, 30 + o.kick * 10, o.t, o.seed);
  eyes(c, -4, -h + 32 + melt * 0.3, 14, 5, o);
  mouth(c, -5, -h + 42 + melt * 0.3, 14, o);
  c.restore();
};

const match: Painter = (c, o) => {
  c.save();
  c.rotate(-0.2);
  feet(c, o, 6, 11, '#9c6b3f', -16);
  rr(c, -5.5, -56, 11, 46, 3);
  ink(c, hgrad(c, -6, 6, '#f7dca8', '#dcae6a'), 2.4);
  line(c, [-5, -30, -20, -26 + Math.sin(o.walk * 9) * 8], 3.5, '#9c6b3f');
  line(c, [5, -30, 18, -30 - Math.sin(o.walk * 9) * 8], 3.5, '#9c6b3f');
  if (!o.frozen) flame(c, 2, -58, 48, o.t * 1.4, o.seed);
  circle(c, 0, -63, 16);
  ink(c, rgrad(c, -4, -69, 22, '#ff8a6b', '#d9263e'), 2.6);
  eyes(c, -4, -65, 13, 4.8, o);
  mouth(c, -5, -56, 12, { ...o, attacking: true });
  c.restore();
};

const kettle: Painter = (c, o) => {
  const shake = o.boiling && !o.frozen ? Math.sin(o.t * 50) * 1.6 : 0;
  feet(c, o, 17, 15, '#7a2036');
  c.save();
  c.translate(shake, -10);
  c.beginPath();
  c.arc(3, -48, 27, Math.PI * 1.12, Math.PI * 1.88);
  c.lineWidth = 9;
  c.strokeStyle = INK;
  c.stroke();
  c.lineWidth = 4.5;
  c.strokeStyle = '#8a5a3a';
  c.stroke();
  c.beginPath();
  c.moveTo(-26, -20);
  c.quadraticCurveTo(-44, -24, -47, -48);
  c.lineTo(-37, -52);
  c.quadraticCurveTo(-34, -38, -22, -38);
  c.closePath();
  ink(c, '#c92f45', 2.6);
  c.beginPath();
  c.moveTo(-22, -52);
  c.bezierCurveTo(-42, -34, -38, -2, -22, 0);
  c.lineTo(26, 0);
  c.bezierCurveTo(42, -4, 44, -34, 26, -52);
  c.closePath();
  ink(c, rgrad(c, -10, -36, 56, o.boiling ? '#ffb08a' : '#ff8f8a', o.boiling ? '#ff4a2b' : '#e03a4c', '#9c1f3c'), 2.8);
  c.fillStyle = 'rgba(255,255,255,.85)';
  for (const [x, y] of [[26, -38], [32, -20], [18, -10], [-26, -14], [20, -26]] as const) {
    circle(c, x, y, 3);
    c.fill();
  }
  const lid = o.boiling && !o.frozen ? Math.abs(Math.sin(o.t * 24)) * 6 : 0;
  ellipse(c, 2, -53 - lid, 24, 6);
  ink(c, '#ffd9c9', 2.4);
  circle(c, 2, -62 - lid, 5.5);
  ink(c, '#33304f', 2);
  eyes(c, -9, -32, 19, 6.5, o);
  mouth(c, -10, -17, 18, o);
  steam(c, -44, -54, -1, o, o.boiling ? 5 : 2, o.boiling ? 1.2 : 0.7);
  c.restore();
};

const toaster: Painter = (c, o) => {
  feet(c, o, 20, 14, '#4b5375');
  c.save();
  c.translate(0, -10);
  const pop = o.kick * 16;
  for (const x of [-14, 10]) {
    rr(c, x - 9, -68 - pop, 22, 26, 6);
    ink(c, '#e8a95c', 2.4);
    rr(c, x - 5, -64 - pop, 14, 18, 4);
    c.fillStyle = '#ffd79a';
    c.fill();
  }
  rr(c, -36, -52, 72, 52, [16, 16, 9, 9]);
  ink(c, vgrad(c, -52, 0, '#f4f6ff', '#b9c3e0', '#7f8bb5'), 2.8);
  c.fillStyle = '#ff7a2b';
  rr(c, -26, -52, 52, 5, 2);
  c.fill();
  rr(c, -36, -13, 72, 7, 0);
  c.fillStyle = 'rgba(228,64,79,.85)';
  c.fill();
  rr(c, 32, -36 + pop, 9, 8, 2);
  ink(c, '#33304f', 2);
  shine(c, 24, -42, 18);
  eyes(c, -9, -33, 20, 7, o);
  mouth(c, -10, -20, 20, o);
  c.restore();
};

const dryer: Painter = (c, o) => {
  const hop = Math.abs(Math.sin(o.walk * 7)) * 9;
  c.save();
  c.translate(0, -hop);
  poly(c, [-3, -34, 19, -34, 15, -3, 1, -3]);
  ink(c, '#b03a86', 2.6);
  rr(c, -4, -9, 24, 9, 4);
  ink(c, '#33304f', 2.4);
  c.translate(4, -48);
  c.rotate(Math.sin(o.t * 5) * 0.05);
  poly(c, [-20, -15, -42, -19, -42, 19, -20, 15]);
  ink(c, '#5b4a7f', 2.6);
  ellipse(c, -42, 0, 5, 18);
  ink(c, o.frozen ? '#8a93b5' : rgrad(c, -42, 0, 18, '#fff1a8', '#ff7a2b'), 2.4);
  circle(c, 0, 0, 25);
  ink(c, rgrad(c, -7, -9, 34, '#ffa6da', '#ee5fb0', '#a8327f'), 2.8);
  circle(c, 14, 4, 7);
  ink(c, '#7c2a66', 2);
  eyes(c, -7, -5, 17, 6, o);
  mouth(c, -8, 8, 14, o);
  if (!o.frozen) {
    for (let i = 0; i < 4; i++) {
      const k = (o.t * 1.6 + i / 4) % 1;
      c.globalAlpha = (1 - k) * 0.7;
      const y = (i - 1.5) * 13;
      const x = -52 - k * 90;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x - 12, y - 7, x - 24, y);
      c.lineWidth = 3;
      c.strokeStyle = '#ffd9a8';
      c.lineCap = 'round';
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  c.restore();
};

const iron: Painter = (c, o) => {
  c.save();
  c.translate(Math.sin(o.walk * 5) * 3 - o.kick * 12, -4);
  c.rotate(o.attacking ? -o.kick * 0.25 : 0);
  if (!o.frozen) {
    c.globalAlpha = 0.5 + 0.2 * Math.sin(o.t * 6);
    ellipse(c, 0, 0, 58, 10);
    c.fillStyle = rgrad(c, 0, 0, 58, '#ffb04a', 'rgba(255,90,30,0)');
    c.fill();
    c.globalAlpha = 1;
  }
  c.beginPath();
  c.moveTo(-54, -4);
  c.quadraticCurveTo(-36, -12, 40, -12);
  c.lineTo(42, 0);
  c.lineTo(-50, 0);
  c.closePath();
  ink(c, o.frozen ? '#9fb4d9' : hgrad(c, -54, 42, '#ffe28a', '#ff8a2b', '#d9402b'), 2.6);
  c.beginPath();
  c.moveTo(-50, -12);
  c.quadraticCurveTo(-28, -50, 8, -52);
  c.lineTo(40, -52);
  c.quadraticCurveTo(44, -30, 40, -12);
  c.closePath();
  ink(c, vgrad(c, -52, -10, '#b79cff', '#7a56dd', '#4a319c'), 2.8);
  c.beginPath();
  c.moveTo(-12, -47);
  c.bezierCurveTo(-24, -84, 34, -84, 36, -52);
  c.lineWidth = 14;
  c.strokeStyle = INK;
  c.stroke();
  c.lineWidth = 8.5;
  c.strokeStyle = '#3f3a66';
  c.stroke();
  circle(c, 28, -36, 7);
  ink(c, '#ffd65c', 2);
  line(c, [28, -36, 31, -40], 2.4, INK);
  c.beginPath();
  c.moveTo(40, -44);
  c.bezierCurveTo(64, -50, 50, -80, 68, -84 + Math.sin(o.t * 4) * 4);
  c.lineWidth = 4;
  c.strokeStyle = '#33304f';
  c.stroke();
  eyes(c, -10, -32, 19, 6.5, o);
  mouth(c, -14, -18, 18, o);
  steam(c, 20, -14, 1, o, 2, 0.6);
  c.restore();
};

const heater: Painter = (c, o) => {
  c.save();
  if (!o.frozen)
    for (let i = 0; i < 3; i++) {
      const k = (o.t * 0.6 + i / 3) % 1;
      c.globalAlpha = (1 - k) * 0.35;
      ellipse(c, 0, -34, 45 + k * 85, 38 + k * 48);
      c.lineWidth = 6;
      c.strokeStyle = '#ff9a4a';
      c.stroke();
    }
  c.globalAlpha = 1;
  for (const x of [-26, 26]) {
    circle(c, x, -6, 7);
    ink(c, '#33304f', 2.4);
    line(c, [x, -6, x + Math.cos(-o.walk * 8) * 5, -6 + Math.sin(-o.walk * 8) * 5], 2, '#aab4dd');
  }
  rr(c, -36, -18, 72, 8, 3);
  ink(c, '#5b6187', 2.4);
  for (let i = 4; i >= 0; i--) {
    const x = -34 + i * 14;
    rr(c, x, -74 - Math.sin(o.walk * 8 + i) * 1.5, 14, 60, 7);
    ink(c, hgrad(c, x, x + 14, '#ffd0a0', o.frozen ? '#9fb4d9' : '#ff8f45', '#c94a1f'), 2.6);
  }
  rr(c, -26, -52, 46, 34, 10);
  ink(c, '#ffe9d2', 2.4);
  eyes(c, -5, -39, 19, 6.5, o);
  mouth(c, -6, -28, 18, o);
  c.restore();
};

const lantern: Painter = (c, o) => {
  c.save();
  c.translate(0, -92 + Math.sin(o.t * 2.2 + o.seed) * 5);
  c.rotate(Math.sin(o.t * 1.7 + o.seed) * 0.08);
  circle(c, 0, 0, 62);
  c.fillStyle = rgrad(c, 0, 0, 62, 'rgba(255,200,90,.55)', 'rgba(255,150,60,0)');
  c.fill();
  c.beginPath();
  c.moveTo(-19, 27);
  c.bezierCurveTo(-38, -6, -34, -40, 0, -41);
  c.bezierCurveTo(34, -40, 38, -6, 19, 27);
  c.closePath();
  ink(c, vgrad(c, -40, 27, '#ff9a5c', '#ffc56b', '#fff2b8'), 2.6);
  c.strokeStyle = 'rgba(200,80,30,.45)';
  c.lineWidth = 2;
  for (const x of [-13, 13]) {
    c.beginPath();
    c.moveTo(x * 0.5, -40);
    c.quadraticCurveTo(x * 2, -8, x * 0.9, 26);
    c.stroke();
  }
  ellipse(c, 0, 27, 19, 4.5);
  ink(c, '#a85a2b', 2.2);
  if (!o.frozen) flame(c, 0, 38, 17, o.t, o.seed);
  eyes(c, -4, -10, 19, 6, o);
  mouth(c, -5, 3, 14, o);
  c.restore();
};

const samovar: Painter = (c, o) => {
  const rage = o.health < 0.5;
  const breathe = Math.sin(o.t * 2.4) * 2;
  const gold = (y0: number, y1: number) => vgrad(c, y0, y1, '#fff0b0', '#f5b83d', '#b86a1c');
  c.save();
  c.translate(Math.sin(o.t * 1.6) * 3 - o.kick * 14, 0);
  for (const s of [-1, 1]) {
    line(c, [s * 34, -28, s * 46, -4 - Math.max(0, Math.sin(o.t * 4 + s)) * 6], 13, INK);
    ellipse(c, s * 50 - 4, -5 - Math.max(0, Math.sin(o.t * 4 + s)) * 6, 20, 9);
    ink(c, gold(-14, 4), 3);
  }
  rr(c, -52, -48, 104, 22, 8);
  ink(c, gold(-48, -26), 3.4);
  rr(c, -30, -66, 60, 22, 4);
  ink(c, '#b86a1c', 3);
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 76, -160 + breathe);
    c.rotate(s * (0.25 + Math.sin(o.t * 3) * 0.12 + o.kick * 0.5));
    c.beginPath();
    c.ellipse(s * 13, 0, 20, 27, 0, 0, TAU);
    c.lineWidth = 15;
    c.strokeStyle = INK;
    c.stroke();
    c.lineWidth = 9;
    c.strokeStyle = '#f0a934';
    c.stroke();
    c.restore();
  }
  c.beginPath();
  c.moveTo(-64, -222 + breathe);
  c.bezierCurveTo(-98, -176, -74, -86, -34, -62);
  c.lineTo(34, -62);
  c.bezierCurveTo(74, -86, 98, -176, 64, -222 + breathe);
  c.closePath();
  ink(c, hgrad(c, -84, 84, '#ffe79a', rage ? '#ff9a3d' : '#ffc94d', '#e08a24', '#a85a1a'), 4);
  c.save();
  c.clip();
  c.globalAlpha = 0.55;
  ellipse(c, -46, -160, 11, 46, 0.14);
  c.fillStyle = '#ffffff';
  c.fill();
  c.globalAlpha = 0.25;
  c.fillStyle = '#7a3512';
  for (let i = 0; i < 6; i++) c.fillRect(-50 + i * 20, -100, 7, 50);
  c.restore();
  rr(c, -72, -238 + breathe, 144, 19, 9);
  ink(c, gold(-238, -219), 3.4);
  poly(c, [-44, -238 + breathe, -32, -262 + breathe, 32, -262 + breathe, 44, -238 + breathe]);
  ink(c, '#d98a26', 3.2);
  // Teapot instead of a hat.
  c.save();
  c.translate(4, -262 + breathe);
  c.rotate(Math.sin(o.t * 3.2) * 0.06);
  c.beginPath();
  c.moveTo(-24, -10);
  c.quadraticCurveTo(-44, -12, -46, -32);
  c.lineTo(-37, -34);
  c.quadraticCurveTo(-34, -24, -22, -26);
  ink(c, '#ffffff', 3);
  c.beginPath();
  c.ellipse(32, -20, 12, 12, 0, 0, TAU);
  c.lineWidth = 5;
  c.strokeStyle = INK;
  c.stroke();
  ellipse(c, 2, -20, 32, 22);
  ink(c, rgrad(c, -8, -30, 40, '#ffffff', '#dfe8ff'), 3);
  for (const [x, y] of [[-10, -16], [6, -12], [18, -20]] as const) {
    circle(c, x, y, 4.5);
    c.fillStyle = '#e4404f';
    c.fill();
    circle(c, x, y, 1.7);
    c.fillStyle = '#ffd65c';
    c.fill();
  }
  ellipse(c, 2, -39, 14, 5);
  ink(c, '#ffffff', 2.6);
  circle(c, 2, -46, 4.5);
  ink(c, '#e4404f', 2.2);
  c.restore();
  eyes(c, -14, -184 + breathe, 52, 16, o, rage ? '#c92020' : INK);
  mouth(c, -10, -112 + breathe, 48, { ...o, attacking: rage || o.attacking });
  // The tap is its nose.
  line(c, [-16, -139, -50, -139], 16, INK);
  line(c, [-16, -139, -50, -139], 10, '#d98a26');
  line(c, [-50, -139, -50, -121], 13, INK);
  line(c, [-50, -139, -50, -123], 7.5, '#d98a26');
  line(c, [-34, -147, -34, -153], 5, INK);
  line(c, [-44, -154, -24, -154], 7, INK);
  if (!o.frozen) {
    const drip = (o.t * 0.9) % 1;
    circle(c, -50, -114 + drip * 90, 4 * (1 - drip * 0.4));
    c.fillStyle = '#d9743a';
    c.fill();
  }
  steam(c, -42, -300, -1, o, rage ? 6 : 3, rage ? 1.7 : 1.1);
  c.restore();
};

const stove: Painter = (c, o) => {
  const rage = o.health < 0.5;
  c.save();
  c.translate(-o.kick * 10, 0);
  // Chicken legs, borrowed from a well-known hut.
  for (const s of [-1, 1]) {
    const lift = Math.max(0, Math.sin(o.t * 3 + (s > 0 ? Math.PI : 0))) * 9;
    const x = s * 44;
    line(c, [x, -62, x + 10, -32 - lift, x - 4, -6 - lift], 13, INK);
    line(c, [x, -62, x + 10, -32 - lift, x - 4, -6 - lift], 7.5, '#ffb52e');
    for (const d of [-22, -8, 9]) {
      line(c, [x - 4, -8 - lift, x + d - 4, -1 - lift], 9, INK);
      line(c, [x - 4, -8 - lift, x + d - 4, -1 - lift], 4.5, '#ffb52e');
    }
  }
  const sway = Math.sin(o.t * 1.5) * 0.015;
  c.translate(0, -58);
  c.rotate(sway);
  rr(c, 14, -286, 46, 82, 3);
  ink(c, '#f3e6d8', 3.6);
  rr(c, 7, -294, 60, 15, 4);
  ink(c, '#c9583f', 3.4);
  for (let i = 0; i < 4 && !o.frozen; i++) {
    const k = (o.t * 0.45 + i / 4) % 1;
    c.globalAlpha = (1 - k) * 0.55;
    circle(c, 38 + Math.sin(k * 5 + i) * 13, -300 - k * 62, 9 + k * 20);
    c.fillStyle = rage ? '#7b4a4a' : '#98a0ba';
    c.fill();
  }
  c.globalAlpha = 1;
  poly(c, [-74, -214, -60, -238, 60, -238, 74, -214]);
  ink(c, '#fffaf0', 4);
  rr(c, -86, -216, 172, 216, [10, 10, 6, 6]);
  ink(c, hgrad(c, -86, 86, '#ffffff', '#fbf1e2', '#d9c6b4'), 4);
  rr(c, -92, -22, 184, 24, 6);
  ink(c, '#c9583f', 3.6);
  // Painted tiles.
  for (let i = 0; i < 6; i++) {
    const x = -72 + i * 25;
    rr(c, x, -208, 20, 18, 3);
    ink(c, '#3f6fd1', 1.8);
    circle(c, x + 10, -199, 4.4);
    c.fillStyle = '#ffffff';
    c.fill();
    circle(c, x + 10, -199, 1.8);
    c.fillStyle = '#ffb52e';
    c.fill();
  }
  if (rage) {
    line(c, [58, -180, 46, -150, 62, -128, 50, -100], 3, '#8f7a6b');
    line(c, [-78, -120, -66, -104, -76, -84], 3, '#8f7a6b');
  }
  // The mouth of the stove is a real mouth.
  const glow = 0.8 + 0.2 * Math.sin(o.t * 7);
  c.beginPath();
  c.moveTo(-62, -30);
  c.lineTo(-62, -78);
  c.bezierCurveTo(-60, -130, 34, -130, 36, -78);
  c.lineTo(36, -30);
  c.closePath();
  ink(c, '#a8432f', 4);
  c.beginPath();
  c.moveTo(-52, -32);
  c.lineTo(-52, -76);
  c.bezierCurveTo(-50, -118, 24, -118, 26, -76);
  c.lineTo(26, -32);
  c.closePath();
  ink(c, o.frozen ? '#4a5a8a' : rgrad(c, -12, -44, 80 * glow, '#fff2a8', '#ff8a2b', '#a51f2b'), 3);
  if (!o.frozen) {
    c.save();
    c.clip();
    for (let i = 0; i < 4; i++) flame(c, -40 + i * 18, -30, 52 + (i % 2) * 14 + o.kick * 24, o.t, i * 2);
    c.restore();
  }
  c.fillStyle = '#fffaf0';
  for (let i = 0; i < 4; i++) {
    poly(c, [-44 + i * 17, -101 - (i % 3 ? 5 : 0), -30 + i * 17, -101 - (i % 3 ? 5 : 0), -37 + i * 17, -84]);
    ink(c, '#fffaf0', 2);
  }
  rr(c, -54, -36, 82, 10, 5);
  ink(c, '#7a4a2b', 2.6);
  eyes(c, -14, -154, 56, 17, o, rage ? '#c92020' : INK);
  c.restore();
};

const PAINTERS: Record<EnemyId, Painter> = { candle, match, kettle, toaster, lantern, dryer, iron, heater, samovar, stove };

/** Height above the ground, for health bars and pop-ups. */
export const ENEMY_HEIGHT: Record<EnemyId, number> = {
  candle: 84, match: 92, kettle: 86, toaster: 74, lantern: 138, dryer: 82, iron: 84, heater: 84, samovar: 320, stove: 340,
};
export const ENEMY_WIDTH: Record<EnemyId, number> = {
  candle: 42, match: 36, kettle: 88, toaster: 80, lantern: 68, dryer: 84, iron: 98, heater: 78, samovar: 190, stove: 200,
};

/** Origin: ground under the enemy. Enemies look left. */
export function drawEnemy(c: Ctx, o: EnemyLook): void {
  PAINTERS[o.type](c, o);
}
