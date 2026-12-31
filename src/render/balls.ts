import type { BallId, RecipeId } from '../sim/types';
import { circle, ellipse, flame, INK, ink, line, poly, rgrad, rr, snowflake, sprite, star, TAU, type Ctx } from './util';

/** Main colours of a ball: light, middle, shade. */
const TONES: Record<BallId, [string, string, string]> = {
  roller: ['#ffffff', '#e6f0ff', '#a9c4ee'],
  flake: ['#ffffff', '#dfe0ff', '#a3a6ec'],
  ice: ['#e9fdff', '#8fdcf5', '#3f9fd6'],
  icicle: ['#f4ffff', '#bff0ea', '#5fb9bd'],
  cracker: ['#ff8c7d', '#e8394a', '#a01639'],
  mandarin: ['#ffd98a', '#ff9f2e', '#d9640f'],
  blizzard: ['#cfe3ff', '#6d9bf0', '#3357bd'],
  coal: ['#6b6680', '#3a364f', '#1f1b33'],
};

export const BALL_COLOR: Record<BallId, string> = Object.fromEntries(
  Object.entries(TONES).map(([k, v]) => [k, v[1]]),
) as Record<BallId, string>;

function paintBody(c: Ctx, type: BallId, wear: number): void {
  const r = 30;
  const [light, mid, shade] = TONES[type];
  const g = c.createRadialGradient(-9, -12, 3, 0, 0, r * 1.05);
  g.addColorStop(0, light);
  g.addColorStop(0.5, mid);
  g.addColorStop(1, shade);
  if (type === 'ice') {
    const pts: number[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 + TAU / 16;
      pts.push(Math.cos(a) * r * 1.03, Math.sin(a) * r * 1.03);
    }
    poly(c, pts);
    ink(c, g, 3);
    c.save();
    c.clip();
    c.globalAlpha = 0.55;
    poly(c, [-26, -14, -8, -28, 4, -28, -22, 8]);
    c.fillStyle = '#ffffff';
    c.fill();
    c.globalAlpha = 0.28;
    poly(c, [2, 28, 28, -6, 30, 12, 14, 30]);
    c.fill();
    c.restore();
  } else {
    circle(c, 0, 0, r);
    ink(c, g, 3);
  }
  c.save();
  circle(c, 0, 0, r - 1.5);
  c.clip();
  switch (type) {
    case 'roller':
      // Soft lumps make plain snow look hand rolled.
      c.fillStyle = 'rgba(140,170,220,.28)';
      for (const [x, y, q] of [[14, 12, 5], [-16, 8, 4], [4, 20, 4], [18, -8, 3]] as const) {
        ellipse(c, x, y, q, q * 0.6);
        c.fill();
      }
      break;
    case 'flake':
      c.globalAlpha = 0.9;
      snowflake(c, 0, 1, 19, '#7d7ff0', 4);
      snowflake(c, 0, 1, 19, '#ffffff', 1.6);
      break;
    case 'icicle':
      c.strokeStyle = 'rgba(40,130,140,.35)';
      c.lineWidth = 3;
      for (const y of [-14, 0, 14]) {
        c.beginPath();
        c.arc(0, y - 26, 40, 0.75, 2.4);
        c.stroke();
      }
      break;
    case 'cracker':
      c.fillStyle = '#ffd65c';
      for (let i = -3; i < 4; i++) {
        poly(c, [i * 18 - 4, -32, i * 18 + 4, -32, i * 18 + 24, 32, i * 18 + 16, 32]);
        c.fill();
      }
      c.fillStyle = rgrad(c, -10, -12, 40, 'rgba(255,255,255,.4)', 'rgba(255,255,255,0)', 'rgba(90,0,40,.35)');
      c.fillRect(-32, -32, 64, 64);
      break;
    case 'mandarin':
      c.fillStyle = 'rgba(190,80,0,.35)';
      for (let i = 0; i < 16; i++) {
        circle(c, Math.cos(i * 2.4) * (6 + i * 1.4), Math.sin(i * 2.4) * (6 + i * 1.4), 1.3);
        c.fill();
      }
      break;
    case 'blizzard':
      c.strokeStyle = 'rgba(255,255,255,.75)';
      c.lineWidth = 3.4;
      c.lineCap = 'round';
      for (const [q, a] of [[22, 0.4], [14, 2.2], [23, 3.4]] as const) {
        c.beginPath();
        c.arc(0, 2, q, a, a + 1.7);
        c.stroke();
      }
      break;
    case 'coal':
      c.fillStyle = 'rgba(255,255,255,.08)';
      poly(c, [-28, -8, -8, -28, 6, -10, -12, 4]);
      c.fill();
      poly(c, [8, 6, 26, -4, 24, 20, 8, 26]);
      c.fill();
      for (const [w, color] of [[5, '#ff5a1f'], [2, '#ffe08a']] as const) {
        line(c, [-26, 8, -12, 4, -4, 14, 10, 6, 16, 16, 28, 10], w, color);
        line(c, [-4, 14, -8, 28], w, color);
        line(c, [4, -28, 8, -14, 22, -16], w, color);
      }
      break;
    default:
  }
  if (wear > 0) {
    c.strokeStyle = type === 'ice' ? 'rgba(255,255,255,.95)' : 'rgba(70,100,170,.6)';
    c.lineWidth = 2;
    c.lineCap = 'round';
    const cracks = [
      [-4, -30, 2, -18, -6, -10, 1, -2],
      [28, 6, 16, 8, 12, 16, 3, 15],
      [-28, 12, -16, 12, -12, 20, -3, 22],
      [18, -22, 12, -12, 16, -4],
    ];
    for (const pts of cracks.slice(0, wear * 2)) {
      poly(c, pts, false);
      c.stroke();
    }
  }
  c.restore();
  // Rim light from the moon, top left.
  c.strokeStyle = 'rgba(255,255,255,.8)';
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, 0, r - 5, Math.PI * 1.08, Math.PI * 1.42);
  c.stroke();
}

export type Mood = 'calm' | 'fierce' | 'worried' | 'happy';

export interface BallLook {
  type: BallId;
  r: number;
  top: boolean;
  /** 1 = whole, 0 = about to melt. */
  health: number;
  mood: Mood;
  t: number;
  seed: number;
  /** 1 right after a shot, fades to 0. */
  kick: number;
  /** 0..1 how ready the flake is. */
  glow?: number;
}

/** One ball with its accessories, centre at the origin, looking right. */
export function drawBall(c: Ctx, o: BallLook): void {
  const k = o.r / 30;
  c.save();
  c.scale(k, k);
  if (o.type === 'icicle') drawIcicles(c, o.kick);
  if (o.type === 'flake') drawPetals(c, o);
  if (o.type === 'roller') drawArm(c, -1, o.kick);
  if (o.type === 'flake' && o.glow) {
    c.globalAlpha = o.glow * 0.6;
    circle(c, 0, 0, 54);
    c.fillStyle = rgrad(c, 0, 0, 54, '#ffffff', 'rgba(255,240,170,.7)', 'rgba(255,240,170,0)');
    c.fill();
    c.globalAlpha = 1;
  }
  const wear = o.health > 0.66 ? 0 : o.health > 0.33 ? 1 : 2;
  sprite(c, `ball-${o.type}-${wear}`, 36, (g) => paintBody(g, o.type, wear));
  if (o.type === 'coal') {
    c.globalAlpha = 0.25 + 0.2 * Math.sin(o.t * 5 + o.seed);
    circle(c, 0, 0, 38);
    c.fillStyle = rgrad(c, 0, 0, 38, '#ffb04a', 'rgba(255,90,30,0)');
    c.fill();
    c.globalAlpha = 1;
  }
  if (o.type === 'cracker') {
    line(c, [6, -28, 12, -38, 20, -40], 3, '#7a4a2b');
    flame(c, 20, -37, 12 + 3 * Math.sin(o.t * 20), o.t, o.seed);
  }
  if (o.type === 'mandarin') {
    ellipse(c, -10, -31, 10, 5, -0.5);
    ink(c, '#5fbf52', 2);
  }
  if (o.top) drawFace(c, o);
  else if (o.type === 'roller' || o.type === 'icicle' || o.type === 'blizzard') {
    for (const y of [-9, 6]) {
      circle(c, 9, y, 3.4);
      c.fillStyle = INK;
      c.fill();
    }
  }
  if (o.type === 'roller') drawArm(c, 1, o.kick);
  if (o.type === 'mandarin') {
    c.save();
    c.translate(24 + o.kick * 10, 8 - o.kick * 26);
    circle(c, 0, 0, 9);
    ink(c, rgrad(c, -3, -3, 12, '#ffd27a', '#ff9420'), 2);
    c.restore();
  }
  c.restore();
}

/** Golden petals: the ball that makes snowflakes must read as a sunflower. */
function drawPetals(c: Ctx, o: BallLook): void {
  const grow = 1 + (o.glow ?? 0) * 0.1 + o.kick * 0.15;
  c.save();
  c.rotate(Math.sin(o.t * 1.4 + o.seed) * 0.09);
  c.scale(grow, grow);
  sprite(c, 'petals', 48, (g) => {
    for (const [n, shift, len, color] of [[12, 0.5, 44, '#f0a21e'], [12, 0, 42, '#ffd23f']] as const)
      for (let i = 0; i < n; i++) {
        g.save();
        g.rotate(((i + shift) * TAU) / n);
        ellipse(g, len - 13, 0, 13, 6.6);
        ink(g, color, 2.2);
        g.restore();
      }
  });
  c.restore();
}

function drawArm(c: Ctx, side: number, kick: number): void {
  const swing = side > 0 ? -kick * 1.5 : kick * 0.5;
  c.save();
  c.translate(side * 21, 6);
  c.rotate(side > 0 ? swing : 0.6 + swing);
  line(c, [0, 0, side * 14, 2], 5, '#7a5238');
  circle(c, side * 18, 1, 7.5);
  ink(c, '#e4404f', 2.2);
  if (side > 0 && kick < 0.35) {
    circle(c, 25, -7, 8);
    ink(c, '#ffffff', 2);
  }
  c.restore();
}

function drawIcicles(c: Ctx, kick: number): void {
  c.save();
  c.translate(-kick * 8, 0);
  for (const [y, len, a] of [[-13, 21, -0.22], [0, 28, 0], [13, 21, 0.22]] as const) {
    c.save();
    c.translate(21, y);
    c.rotate(a);
    poly(c, [0, -6.5, len, 0, 0, 6.5]);
    ink(c, '#d9fbff', 2.2);
    line(c, [2, -2, len * 0.6, -0.5], 1.6, '#ffffff');
    c.restore();
  }
  c.restore();
}

function drawFace(c: Ctx, o: BallLook): void {
  const blink = Math.sin(o.t * 0.9 + o.seed * 7) > 0.985 ? 0.15 : 1;
  const dark = o.type === 'coal';
  const eye = dark ? '#ffcf5e' : INK;
  const worried = o.mood === 'worried';
  const happy = o.mood === 'happy' || (o.type === 'flake' && o.mood === 'calm');
  const ex = 5;
  c.lineCap = 'round';
  for (const x of [ex - 9, ex + 9]) {
    if (happy) {
      c.beginPath();
      c.arc(x, -5, 4.2, Math.PI * 1.1, Math.PI * 1.9);
      c.lineWidth = 3;
      c.strokeStyle = eye;
      c.stroke();
      continue;
    }
    ellipse(c, x, -6, worried ? 4.6 : 3.9, (worried ? 5.6 : 4.8) * blink);
    c.fillStyle = eye;
    c.fill();
    if (blink === 1) {
      circle(c, x + 1.4, -8, 1.5);
      c.fillStyle = '#fff';
      c.fill();
    }
  }
  if (!happy) {
    const tilt = worried ? 3 : o.mood === 'fierce' || o.type === 'ice' ? -3.4 : 0;
    if (tilt) {
      line(c, [ex - 14, -14 + tilt * -0.6 + 1, ex - 5, -14 - tilt * 0.6], 2.6, dark ? '#ffcf5e' : INK);
      line(c, [ex + 5, -14 - tilt * 0.6, ex + 14, -13 + tilt * -0.6 + 1], 2.6, dark ? '#ffcf5e' : INK);
    }
  }
  // Mouth first, so the carrot stays over it.
  c.strokeStyle = eye;
  c.lineWidth = 2.6;
  if (o.type === 'blizzard' || o.kick > 0.3) {
    ellipse(c, ex + 5, 13, 3.5 + o.kick * 2, 3.5 + o.kick * 3);
    c.fillStyle = dark ? '#ff8a3d' : '#27376e';
    c.fill();
  } else {
    c.beginPath();
    if (worried) c.arc(ex + 2, 17, 6, Math.PI * 1.2, Math.PI * 1.8);
    else c.arc(ex + 2, 7, happy ? 9 : 7, Math.PI * 0.2, Math.PI * 0.8);
    c.stroke();
  }
  if (!dark) {
    c.globalAlpha = 0.45;
    for (const x of [ex - 15, ex + 15]) {
      ellipse(c, x, 4, 4.5, 3);
      c.fillStyle = '#ff8fa8';
      c.fill();
    }
    c.globalAlpha = 1;
  }
  c.beginPath();
  c.moveTo(ex, -2);
  c.quadraticCurveTo(ex + 14, -3, ex + 24, 3);
  c.quadraticCurveTo(ex + 12, 7, ex, 6);
  c.quadraticCurveTo(ex - 4, 2, ex, -2);
  ink(c, '#ff8a2b', 2.2);
}

/** Hat of a full snowman; the origin is the top of the head, head radius is 20. */
export function drawHat(c: Ctx, recipe: RecipeId | null, t: number): void {
  c.save();
  switch (recipe) {
    case null:
      c.rotate(-0.16);
      poly(c, [-15, 3, -11, -17, 11, -17, 15, 3]);
      ink(c, '#93a3bd', 2.5);
      line(c, [-13, -5, 13, -5], 2, '#6d7d9b');
      break;
    case 'classic':
      c.rotate(-0.1);
      rr(c, -13, -26, 26, 27, 3);
      ink(c, '#2d2b45', 2.5);
      c.fillStyle = '#e4404f';
      c.fillRect(-12, -8, 24, 6);
      ellipse(c, 0, 2, 23, 5);
      ink(c, '#2d2b45', 2.5);
      circle(c, 8, -5, 3);
      ink(c, '#5fbf52', 1.5);
      break;
    case 'avalanche':
      rr(c, -20, -12, 40, 17, 8);
      ink(c, '#8a5a3a', 2.5);
      rr(c, -17, -21, 34, 14, 7);
      ink(c, '#a87048', 2.5);
      for (const s of [-1, 1]) {
        ellipse(c, s * 20, 9, 6, 11);
        ink(c, '#8a5a3a', 2.5);
      }
      star(c, 0, -5, 6);
      ink(c, '#ffd65c', 1.5);
      break;
    case 'queen':
      poly(c, [-17, 3, -20, -18, -10, -7, 0, -26, 10, -7, 20, -18, 17, 3]);
      ink(c, '#bfeaff', 2.5);
      for (const x of [-20, 0, 20]) {
        circle(c, x, x ? -19 : -27, 3.2);
        ink(c, '#ffffff', 1.6);
      }
      circle(c, 0, -5, 3.6);
      ink(c, '#a06bff', 1.6);
      break;
    case 'fortress':
      poly(c, [-20, 4, -20, -20, -11, -20, -11, -13, -5, -13, -5, -20, 5, -20, 5, -13, 11, -13, 11, -20, 20, -20, 20, 4]);
      ink(c, '#7fd3f2', 2.5);
      line(c, [-19, -5, 19, -5], 2, '#3f9fd6');
      line(c, [-7, -5, -7, 3], 2, '#3f9fd6');
      line(c, [7, -12, 7, -5], 2, '#3f9fd6');
      break;
    case 'porcupine':
      for (let i = -3; i <= 3; i++) {
        c.save();
        c.rotate(i * 0.32);
        poly(c, [-5, -1, 0, -25 + Math.abs(i) * 2, 5, -1]);
        ink(c, i % 2 ? '#d9fbff' : '#8fe3e8', 2.2);
        c.restore();
      }
      break;
    case 'matryoshka':
      c.beginPath();
      c.arc(0, 14, 25, Math.PI * 0.98, Math.PI * 2.02);
      c.quadraticCurveTo(0, -8, -25, 14);
      ink(c, '#e4404f', 2.5);
      for (const [x, y] of [[-13, -3], [0, -7], [13, -3]] as const) {
        circle(c, x, y, 2.8);
        c.fillStyle = '#ffd65c';
        c.fill();
      }
      break;
    case 'salute':
      c.rotate(0.12);
      poly(c, [-15, 4, 0, -34, 15, 4]);
      ink(c, '#8a4fe0', 2.5);
      line(c, [-10, -5, 7, -12], 3.5, '#ffd65c');
      line(c, [-5, -17, 3, -21], 3, '#ff7a9a');
      star(c, 0, -35, 7, 0.45, 5, t * 2);
      ink(c, '#ffd65c', 1.6);
      break;
    case 'ded':
      c.beginPath();
      c.moveTo(-19, 1);
      c.bezierCurveTo(-18, -28, 6, -34, 24, -14 + Math.sin(t * 3) * 1.5);
      c.bezierCurveTo(14, -14, 18, -6, 19, 1);
      ink(c, '#e4404f', 2.5);
      rr(c, -22, -4, 44, 10, 5);
      ink(c, '#ffffff', 2.5);
      circle(c, 25, -12 + Math.sin(t * 3) * 1.5, 5.5);
      ink(c, '#ffffff', 2.2);
      // Beard hangs under the nose.
      c.beginPath();
      c.moveTo(-13, 26);
      c.bezierCurveTo(-12, 52, 18, 54, 24, 27);
      c.quadraticCurveTo(14, 33, 5, 28);
      c.quadraticCurveTo(-4, 33, -13, 26);
      ink(c, '#ffffff', 2.2);
      break;
    case 'frost':
      poly(c, [-18, 2, -14, -22, 0, -29, 14, -22, 18, 2]);
      ink(c, '#4d7be0', 2.5);
      snowflake(c, 0, -13, 8, '#ffffff', 2);
      rr(c, -21, -4, 42, 9, 4.5);
      ink(c, '#eef5ff', 2.5);
      break;
    case 'stoker':
      c.beginPath();
      c.arc(0, 2, 19, Math.PI, 0);
      ink(c, '#ff7a2b', 2.5);
      rr(c, -22, -1, 46, 6, 3);
      ink(c, '#d9551a', 2.5);
      circle(c, 9, -8, 6);
      ink(c, rgrad(c, 9, -8, 7, '#ffffff', '#ffe37a'), 2);
      break;
    case 'walrus':
      c.beginPath();
      c.arc(0, 6, 21, Math.PI * 1.04, Math.PI * 1.96);
      c.quadraticCurveTo(0, -4, -20, 3);
      ink(c, '#ff7ab8', 2.5);
      for (const [x, y] of [[-9, -7], [0, -10], [9, -7]] as const) {
        circle(c, x, y, 2);
        c.fillStyle = '#fff';
        c.fill();
      }
      for (const x of [2, 12]) {
        poly(c, [x - 3, 29, x + 3, 29, x + 1, 42]);
        ink(c, '#fffbe8', 2);
      }
      break;
    case 'sniper':
      c.beginPath();
      c.moveTo(-18, 2);
      c.quadraticCurveTo(-10, -20, 8, -16);
      c.quadraticCurveTo(16, -12, 28, 3);
      c.closePath();
      ink(c, '#3f8f5b', 2.5);
      c.beginPath();
      c.moveTo(-8, -8);
      c.quadraticCurveTo(-24, -20, -28, -33);
      c.quadraticCurveTo(-10, -26, -5, -11);
      ink(c, '#ff5a5a', 2.2);
      break;
    default:
  }
  c.restore();
}
