import { circle, clamp, ellipse, INK, poly, rand, snowflake, star, type Ctx } from './util';

export type ParticleKind = 'snow' | 'drop' | 'spark' | 'smoke' | 'shard' | 'confetti' | 'flake' | 'star' | 'ring' | 'text' | 'streak' | 'fire';

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  life: number;
  max: number;
  size: number;
  color: string;
  rot: number;
  spin: number;
  floor: number;
  text?: string;
  delay: number;
}

const LIMIT = 700;

export class Particles {
  private list: Particle[] = [];

  add(kind: ParticleKind, x: number, y: number, over: Partial<Particle> = {}): void {
    if (this.list.length >= LIMIT) this.list.shift();
    const life = over.life ?? 0.7;
    this.list.push({
      kind, x, y, vx: 0, vy: 0, g: 0, life, max: life, size: 5, color: '#fff', rot: rand(0, 6), spin: 0, floor: 1e9, delay: 0, ...over,
    });
  }

  burst(kind: ParticleKind, x: number, y: number, n: number, speed: number, over: Partial<Particle> = {}): void {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const v = rand(0.3, 1) * speed;
      const life = (over.life ?? 0.7) * rand(0.7, 1.2);
      this.add(kind, x, y, {
        ...over,
        vx: Math.cos(a) * v + (over.vx ?? 0),
        vy: Math.sin(a) * v * 0.8 + (over.vy ?? 0),
        size: (over.size ?? 5) * rand(0.6, 1.3),
        life,
        max: life,
        spin: rand(-8, 8),
      });
    }
  }

  text(x: number, y: number, text: string, color: string, size = 24, life = 1): void {
    this.add('text', x, y, { text, color, size, life, max: life, vy: -45, rot: 0 });
  }

  update(dt: number): void {
    for (const p of this.list) {
      if (p.delay > 0) {
        p.delay -= dt;
        continue;
      }
      p.life -= dt;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      if (p.y > p.floor) {
        p.y = p.floor;
        p.vy *= -0.3;
        p.vx *= 0.6;
      }
      if (p.kind === 'smoke' || p.kind === 'snow' || p.kind === 'text') {
        const drag = Math.exp(-2.4 * dt);
        p.vx *= drag;
        p.vy *= drag;
      }
    }
    this.list = this.list.filter((p) => p.life > 0);
  }

  draw(c: Ctx): void {
    for (const p of this.list) {
      if (p.delay > 0) continue;
      const k = clamp(p.life / p.max);
      c.globalAlpha = Math.min(1, k * 2);
      switch (p.kind) {
        case 'snow':
          circle(c, p.x, p.y, p.size * (0.4 + k * 0.6));
          c.fillStyle = p.color;
          c.fill();
          break;
        case 'smoke':
          c.globalAlpha = k * 0.5;
          circle(c, p.x, p.y, p.size * (2 - k));
          c.fillStyle = p.color;
          c.fill();
          break;
        case 'fire':
          circle(c, p.x, p.y, p.size * k);
          c.fillStyle = k > 0.6 ? '#fff0a8' : k > 0.3 ? '#ffae3a' : '#ff5a2b';
          c.fill();
          break;
        case 'drop':
          ellipse(c, p.x, p.y, p.size * 0.6, p.size, Math.atan2(p.vy, p.vx) + Math.PI / 2);
          c.fillStyle = p.color;
          c.fill();
          break;
        case 'spark':
          c.strokeStyle = p.color;
          c.lineWidth = p.size * 0.5 * k + 0.5;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(p.x, p.y);
          c.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
          c.stroke();
          break;
        case 'shard':
        case 'confetti':
          c.save();
          c.translate(p.x, p.y);
          c.rotate(p.rot);
          if (p.kind === 'shard') poly(c, [-p.size, p.size * 0.5, 0, -p.size, p.size * 0.8, p.size * 0.6]);
          else {
            c.scale(1, Math.cos(p.rot * 2));
            poly(c, [-p.size, -p.size * 0.5, p.size, -p.size * 0.5, p.size, p.size * 0.5, -p.size, p.size * 0.5]);
          }
          c.fillStyle = p.color;
          c.fill();
          if (p.kind === 'shard') {
            c.lineWidth = 1.2;
            c.strokeStyle = 'rgba(255,255,255,.9)';
            c.stroke();
          }
          c.restore();
          break;
        case 'flake':
          snowflake(c, p.x, p.y, p.size, p.color, p.size * 0.2, p.rot);
          break;
        case 'star':
          star(c, p.x, p.y, p.size * (0.4 + k), 0.4, 4, p.rot);
          c.fillStyle = p.color;
          c.fill();
          break;
        case 'ring':
          c.strokeStyle = p.color;
          c.lineWidth = 9 * k;
          ellipse(c, p.x, p.y, p.size * (1 - k * k), p.size * (1 - k * k) * 0.72);
          c.stroke();
          break;
        case 'streak':
          c.globalAlpha = Math.sin(k * Math.PI) * 0.75;
          c.strokeStyle = p.color;
          c.lineWidth = p.size;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(p.x, p.y);
          c.quadraticCurveTo(p.x + 24, p.y - 11 * Math.sin(p.rot), p.x + 50, p.y);
          c.stroke();
          break;
        case 'text': {
          const grow = Math.min(1, (p.max - p.life) * 9);
          c.font = `900 ${p.size * (0.6 + 0.4 * grow)}px Rubik, "Segoe UI", system-ui, sans-serif`;
          c.textAlign = 'center';
          c.lineJoin = 'round';
          c.lineWidth = p.size * 0.22;
          c.strokeStyle = INK;
          c.strokeText(p.text!, p.x, p.y);
          c.fillStyle = p.color;
          c.fillText(p.text!, p.x, p.y);
          break;
        }
      }
    }
    c.globalAlpha = 1;
  }

  clear(): void {
    this.list = [];
  }
}
