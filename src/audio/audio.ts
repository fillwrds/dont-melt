/** All sounds and music are synthesised here: the game ships without a single audio file. */

export type Sfx =
  | 'pick' | 'place' | 'deny' | 'flake' | 'throw' | 'icicle' | 'lob' | 'splat' | 'bite' | 'lost' | 'boom' | 'burst' | 'die'
  | 'shatter' | 'snap' | 'ready' | 'recipe' | 'wave' | 'boss' | 'whistle' | 'mower' | 'win' | 'lose' | 'click' | 'broom' | 'gift'
  | 'warn' | 'fire' | 'wind' | 'star';

type Track = 'menu' | 'yard' | 'night' | 'thaw' | 'boss';

/** Shortest pause between two equal sounds, seconds. */
const GAP: Partial<Record<Sfx, number>> = { throw: 0.07, splat: 0.06, icicle: 0.07, bite: 0.14, wind: 0.45, die: 0.05, lob: 0.08, shatter: 0.05, flake: 0.04 };

const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 'A4' or 'G#3' to Hz. */
const hz = (name: string): number => {
  const sharp = name.includes('#') ? 1 : 0;
  const semitone = NOTE[name[0]!]! + sharp + (Number(name[name.length - 1]) + 1) * 12;
  return 440 * 2 ** ((semitone - 69) / 12);
};

interface Song {
  bpm: number;
  /** One chord per bar: bass note and three voices. */
  chords: string[][];
  /** 8 steps per bar, '-' is a rest. */
  tune: string[];
  swing: number;
}

const SONGS: Record<Track, Song> = {
  menu: {
    bpm: 92,
    swing: 0.12,
    chords: [['A2', 'A3', 'C4', 'E4'], ['F2', 'A3', 'C4', 'F4'], ['C3', 'G3', 'C4', 'E4'], ['G2', 'G3', 'B3', 'D4']],
    tune: ['E5 - A5 - B5 - C6 -', 'A5 - - F5 - - E5 -', 'G5 - E5 - C5 - D5 -', 'B4 - D5 - G5 - - -'],
  },
  yard: {
    bpm: 112,
    swing: 0.14,
    chords: [
      ['C3', 'G3', 'C4', 'E4'], ['A2', 'A3', 'C4', 'E4'], ['F2', 'A3', 'C4', 'F4'], ['G2', 'G3', 'B3', 'D4'],
      ['C3', 'G3', 'C4', 'E4'], ['E3', 'G#3', 'B3', 'E4'], ['A2', 'A3', 'C4', 'E4'], ['G2', 'G3', 'B3', 'F4'],
    ],
    tune: [
      'G5 - E5 G5 - C6 - -', 'A5 - G5 E5 - - - -', 'F5 - A5 C6 - A5 - F5', 'G5 - - D5 - E5 F5 -',
      'E5 - G5 C6 - E6 - -', 'D6 - B5 G#5 - - - -', 'A5 B5 C6 - A5 - E5 -', 'D5 - F5 - B4 - - -',
    ],
  },
  night: {
    bpm: 100,
    swing: 0.1,
    chords: [
      ['A2', 'A3', 'C4', 'E4'], ['D3', 'A3', 'D4', 'F4'], ['E3', 'G#3', 'B3', 'E4'], ['A2', 'A3', 'C4', 'E4'],
      ['F2', 'A3', 'C4', 'F4'], ['C3', 'G3', 'C4', 'E4'], ['D3', 'A3', 'D4', 'F4'], ['E3', 'G#3', 'B3', 'D4'],
    ],
    tune: [
      'A5 - - E5 A5 - C6 -', 'B5 - A5 - F5 - - -', 'E5 - G#5 - B5 - D6 -', 'C6 - - A5 - - - -',
      'C6 - A5 F5 - A5 - -', 'G5 - E5 C5 - E5 - -', 'F5 - A5 - D6 - C6 -', 'B5 - G#5 - E5 - - -',
    ],
  },
  thaw: {
    bpm: 122,
    swing: 0.08,
    chords: [
      ['D3', 'A3', 'D4', 'F#4'], ['B2', 'B3', 'D4', 'F#4'], ['G2', 'B3', 'D4', 'G4'], ['A2', 'A3', 'C#4', 'E4'],
      ['D3', 'A3', 'D4', 'F#4'], ['F#2', 'A3', 'C#4', 'F#4'], ['G2', 'B3', 'D4', 'G4'], ['A2', 'A3', 'C#4', 'G4'],
    ],
    tune: [
      'D5 F#5 A5 - F#5 - A5 -', 'B5 - A5 F#5 - - D5 -', 'G5 - B5 - D6 - B5 -', 'A5 - - E5 - F#5 G5 -',
      'F#5 A5 D6 - A5 - - -', 'C#6 - A5 - F#5 - - -', 'B5 - D6 B5 G5 - - -', 'E5 - G5 - C#5 - - -',
    ],
  },
  boss: {
    bpm: 144,
    swing: 0,
    chords: [
      ['D2', 'A3', 'D4', 'F4'], ['D2', 'A3', 'D4', 'F4'], ['A#2', 'A#3', 'D4', 'F4'], ['A2', 'A3', 'C#4', 'E4'],
      ['D2', 'A3', 'D4', 'F4'], ['G2', 'A#3', 'D4', 'G4'], ['A2', 'A3', 'C#4', 'E4'], ['A2', 'G3', 'C#4', 'E4'],
    ],
    tune: [
      'D5 - D5 F5 - D5 A5 -', 'G#5 A5 - F5 - D5 - -', 'D5 - F5 A#5 - A5 F5 -', 'E5 - - C#5 E5 - A4 -',
      'D5 - F5 A5 - D6 - A5', 'A#5 - G5 - D5 - G5 -', 'A5 - C#6 - E6 - C#6 -', 'A5 G5 F5 E5 C#5 - - -',
    ],
  },
};

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private echo!: GainNode;
  private noiseBuffer!: AudioBuffer;
  private last: Partial<Record<Sfx, number>> = {};
  private track: Track | null = null;
  private step = 0;
  private nextTime = 0;
  private timer = 0;
  /** 0..1, how many layers of the song play. */
  intensity = 0;
  sfxOn = true;
  musicOn = true;

  /** Browsers allow sound only after a click, so this is called from one. */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      this.ctx = new AudioContext();
    } catch {
      return;
    }
    const ctx = this.ctx;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 5;
    this.master = ctx.createGain();
    this.master.gain.value = 0.75;
    this.master.connect(limiter).connect(ctx.destination);
    this.sfxBus = ctx.createGain();
    this.musicBus = ctx.createGain();
    this.sfxBus.connect(this.master);
    this.musicBus.connect(this.master);
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.29;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.32;
    this.echo = ctx.createGain();
    this.echo.gain.value = 0.35;
    this.echo.connect(delay);
    delay.connect(feedback).connect(delay);
    delay.connect(this.musicBus);
    const length = ctx.sampleRate;
    this.noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    this.apply();
    this.timer = window.setInterval(() => this.schedule(), 40);
  }

  apply(): void {
    if (!this.ctx) return;
    this.sfxBus.gain.setTargetAtTime(this.sfxOn ? 0.9 : 0, this.ctx.currentTime, 0.02);
    this.musicBus.gain.setTargetAtTime(this.musicOn ? 0.42 : 0, this.ctx.currentTime, 0.05);
  }

  pause(on: boolean): void {
    if (!this.ctx) return;
    this.musicBus.gain.setTargetAtTime(on || !this.musicOn ? (this.musicOn ? 0.12 : 0) : 0.42, this.ctx.currentTime, 0.1);
  }

  hidden(on: boolean): void {
    if (!this.ctx) return;
    void (on ? this.ctx.suspend() : this.ctx.resume());
  }

  play(track: Track): void {
    if (this.track === track) return;
    this.track = track;
    this.step = 0;
    if (this.ctx) this.nextTime = this.ctx.currentTime + 0.15;
  }

  // ---------------------------------------------------------------- voices

  private tone(at: number, freq: number, dur: number, gain: number, type: OscillatorType = 'sine', to = freq, bus: AudioNode = this.sfxBus, attack = 0.004): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    if (to !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(bus);
    o.start(at);
    o.stop(at + dur + 0.03);
  }

  private noise(at: number, dur: number, gain: number, filter: BiquadFilterType, freq: number, to = freq, q = 0.8, bus: AudioNode = this.sfxBus): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, at);
    if (to !== freq) f.frequency.exponentialRampToValueAtTime(to, at + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gain, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f).connect(g).connect(bus);
    src.start(at, Math.random() * 0.8);
    src.stop(at + dur + 0.03);
  }

  sfx(id: Sfx): void {
    if (!this.ctx || !this.sfxOn || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    if (t - (this.last[id] ?? -9) < (GAP[id] ?? 0.03)) return;
    this.last[id] = t;
    const v = 0.94 + Math.random() * 0.12;
    const arp = (notes: string[], gap: number, dur: number, gain: number, type: OscillatorType = 'triangle') =>
      notes.forEach((n, i) => this.tone(t + i * gap, hz(n), dur, gain, type));
    switch (id) {
      case 'click': this.tone(t, 660, 0.06, 0.16, 'triangle', 880); break;
      case 'pick': this.tone(t, 520, 0.09, 0.2, 'triangle', 780); break;
      case 'deny': this.tone(t, 190, 0.14, 0.2, 'square', 140); break;
      case 'place':
        this.noise(t, 0.16, 0.5, 'lowpass', 1500, 320);
        this.tone(t, 210 * v, 0.14, 0.4, 'sine', 95);
        break;
      case 'broom': this.noise(t, 0.24, 0.35, 'bandpass', 1400, 3800, 1.2); break;
      case 'flake': {
        const n = ['E6', 'G6', 'A6', 'C7'][Math.floor(Math.random() * 4)]!;
        this.tone(t, hz(n), 0.3, 0.17);
        this.tone(t + 0.05, hz(n) * 1.5, 0.26, 0.09);
        break;
      }
      case 'throw': this.noise(t, 0.1, 0.42, 'bandpass', 700 * v, 1700, 1.4); break;
      case 'icicle': this.tone(t, 1900 * v, 0.09, 0.07, 'triangle', 3100); break;
      case 'lob': this.tone(t, 260 * v, 0.2, 0.13, 'sine', 560); break;
      case 'splat': this.noise(t, 0.11, 0.24, 'lowpass', 1800 * v, 420); break;
      case 'bite': this.noise(t, 0.16, 0.12, 'highpass', 2600, 5200); break;
      case 'wind': this.noise(t, 0.55, 0.26, 'bandpass', 520, 1300, 2.2); break;
      case 'lost':
        this.noise(t, 0.32, 0.4, 'lowpass', 1300, 170);
        this.tone(t, 420, 0.3, 0.17, 'triangle', 140);
        break;
      case 'die':
        this.noise(t, 0.3, 0.17, 'highpass', 1800, 5200);
        this.tone(t, 330 * v, 0.17, 0.13, 'triangle', 110);
        break;
      case 'shatter':
        for (let i = 0; i < 5; i++) this.tone(t + i * 0.022, 2100 + Math.random() * 2600, 0.2, 0.08, 'triangle');
        this.noise(t, 0.2, 0.28, 'highpass', 3200);
        break;
      case 'burst': this.noise(t, 0.4, 0.45, 'bandpass', 900, 220, 0.6); break;
      case 'boom':
        this.noise(t, 0.6, 0.85, 'lowpass', 1500, 90);
        this.tone(t, 150, 0.5, 0.75, 'sine', 38);
        arp(['C6', 'E6', 'G6'], 0.05, 0.25, 0.08);
        break;
      case 'mower':
        this.noise(t, 1.5, 0.6, 'lowpass', 260, 620);
        this.tone(t, 70, 1.4, 0.4, 'sine', 48);
        break;
      case 'snap':
        this.noise(t, 1.3, 0.45, 'highpass', 900, 7500);
        arp(['A6', 'E6', 'C6', 'A5', 'E5'], 0.055, 0.8, 0.15, 'sine');
        this.tone(t, 110, 0.7, 0.45, 'sine', 45);
        break;
      case 'ready': arp(['E5', 'A5', 'E6'], 0.08, 0.35, 0.16); break;
      case 'recipe': arp(['C5', 'E5', 'G5', 'C6', 'E6'], 0.07, 0.4, 0.19); break;
      case 'gift': arp(['G5', 'C6', 'E6'], 0.06, 0.35, 0.13); break;
      case 'star': arp(['C6', 'G6'], 0.07, 0.5, 0.2); break;
      case 'wave':
        this.tone(t, hz('A3'), 0.6, 0.26, 'sawtooth');
        this.tone(t + 0.22, hz('E4'), 0.8, 0.26, 'sawtooth');
        break;
      case 'boss':
        for (const [i, n] of ['D3', 'F3', 'G#2'].entries()) this.tone(t + i * 0.28, hz(n), i === 2 ? 1.5 : 0.35, 0.32, 'sawtooth');
        this.noise(t, 1.6, 0.35, 'lowpass', 190, 90);
        break;
      case 'whistle':
        this.tone(t, 1300, 0.9, 0.11, 'sine', 2300);
        this.noise(t, 0.9, 0.09, 'bandpass', 2300, 4200, 3);
        break;
      case 'warn': for (const d of [0, 0.17]) this.tone(t + d, 740, 0.12, 0.13, 'square', 690); break;
      case 'fire': this.noise(t, 1, 0.75, 'bandpass', 260, 1100, 0.5); break;
      case 'win': arp(['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6'], 0.12, 0.55, 0.22); break;
      case 'lose': arp(['E4', 'D#4', 'D4', 'C#4', 'A3'], 0.24, 0.6, 0.24); break;
    }
  }

  // ---------------------------------------------------------------- music

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || !this.track || ctx.state !== 'running') return;
    const song = SONGS[this.track];
    const eighth = 30 / song.bpm;
    if (this.nextTime < ctx.currentTime - 0.3) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + 0.16) {
      const late = this.step % 2 ? eighth * song.swing : 0;
      if (this.musicOn) this.playStep(song, this.step, this.nextTime + late, eighth);
      this.step++;
      this.nextTime += eighth;
    }
  }

  private playStep(song: Song, step: number, at: number, eighth: number): void {
    const bar = Math.floor(step / 8);
    const i = step % 8;
    const chord = song.chords[bar % song.chords.length]!;
    const hot = this.track === 'boss' ? 1 : this.intensity;
    // Music box: chord tones up and down.
    const order = [1, 2, 3, 2, 1, 3, 2, 3];
    const bell = hz(chord[order[i]!]!) * 2;
    this.tone(at, bell, 0.5, 0.075, 'sine', bell, this.musicBus);
    this.tone(at, bell * 3, 0.13, 0.017, 'sine', bell * 3, this.musicBus);
    if (i === 0 || i === 4 || (hot > 0.5 && i % 2 === 1)) this.tone(at, hz(chord[0]!), eighth * 1.7, 0.24, 'triangle', hz(chord[0]!), this.musicBus);
    if (i === 0) for (const n of chord.slice(1)) this.tone(at, hz(n), eighth * 7.6, 0.036, 'sawtooth', hz(n), this.musicBus, 0.15);
    // The tune rests every third round, so that it does not wear out.
    const round = Math.floor(bar / song.chords.length) % 3;
    const note = song.tune[bar % song.tune.length]!.split(' ')[i];
    if (note && note !== '-' && (round !== 2 || hot > 0.6)) {
      const f = hz(note);
      this.tone(at, f, 0.55, 0.12, 'triangle', f, this.musicBus);
      this.tone(at, f, 0.55, 0.07, 'triangle', f, this.echo);
    }
    if (this.track === 'menu') return;
    // Sleigh bells always, drums when it gets hot.
    this.noise(at, 0.05, i % 2 ? 0.022 : 0.042, 'highpass', 7800, 7800, 0.8, this.musicBus);
    if (hot > 0.3 && (i === 0 || i === 4 || (hot > 0.75 && i === 3))) this.tone(at, 125, 0.17, 0.42, 'sine', 42, this.musicBus);
    if (hot > 0.45 && (i === 2 || i === 6)) this.noise(at, 0.13, 0.15, 'bandpass', 1900, 1300, 0.7, this.musicBus);
  }

  dispose(): void {
    clearInterval(this.timer);
    void this.ctx?.close();
    this.ctx = null;
  }
}
