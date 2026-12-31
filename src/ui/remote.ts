export type RemoteKey = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'pause' | 'speed' | 'snap';
export type Direction = 'up' | 'down' | 'left' | 'right';

const BY_NAME: Record<string, RemoteKey> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  Enter: 'ok', Select: 'ok', Accept: 'ok',
  Escape: 'back', GoBack: 'back', BrowserBack: 'back',
  MediaPlayPause: 'pause', MediaPlay: 'pause', MediaPause: 'pause',
  MediaFastForward: 'speed', MediaTrackNext: 'speed', ColorF3Blue: 'snap',
};
/** TV browsers often send only the number; 461 is Back and 406 the blue button on LG. */
const BY_CODE: Record<number, RemoteKey> = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'ok', 461: 'back', 406: 'snap' };

export const remoteKey = (e: { key: string; code: string; keyCode: number }): RemoteKey | null =>
  BY_NAME[e.key] ?? BY_CODE[e.keyCode] ?? null;

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Index of the box the focus moves to, or -1. A box in line with the current one always wins. */
export function nearest(from: Box, all: readonly Box[], dir: Direction): number {
  const flat = dir === 'left' || dir === 'right';
  const sign = dir === 'right' || dir === 'down' ? 1 : -1;
  const mid = (b: Box, x: boolean) => (x ? b.left + b.right : b.top + b.bottom) / 2;
  let best = -1;
  let low = Infinity;
  all.forEach((b, i) => {
    const ahead = (mid(b, flat) - mid(from, flat)) * sign;
    if (ahead < 4) return;
    const gap = flat ? Math.max(b.top - from.bottom, from.top - b.bottom) : Math.max(b.left - from.right, from.left - b.right);
    const aside = Math.abs(mid(b, !flat) - mid(from, !flat));
    const score = ahead + aside * 0.3 + (gap > 0 ? 1000 + gap * 3 : 0);
    if (score < low) [low, best] = [score, i];
  });
  return best;
}
