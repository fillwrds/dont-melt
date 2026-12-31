import { describe, expect, it } from 'vitest';
import { nearest, remoteKey } from '../src/ui/remote';
import { QualityGuard } from '../src/ui/quality';

const key = (key: string, code = '', keyCode = 0) => remoteKey({ key, code, keyCode });

describe('TV remote keys', () => {
  it('knows arrows and OK, also without a key code name', () => {
    expect(key('ArrowUp')).toBe('up');
    expect(key('Enter')).toBe('ok');
    expect(key('Unidentified', '', 39)).toBe('right');
    expect(key('Unidentified', '', 23)).toBe(null);
  });

  it('knows Back of Android, of LG TVs and Escape', () => {
    expect(key('GoBack')).toBe('back');
    expect(key('BrowserBack')).toBe('back');
    expect(key('Unidentified', '', 461)).toBe('back');
    expect(key('Escape', 'Escape', 27)).toBe('back');
  });

  it('leaves other keys alone', () => {
    expect(key('a', 'KeyA', 65)).toBe(null);
    expect(key('AudioVolumeUp')).toBe(null);
  });
});

describe('moving the focus', () => {
  const box = (x: number, y: number, w = 100, h = 40) => ({ left: x, top: y, right: x + w, bottom: y + h });
  const menu = [box(0, 0), box(0, 60), box(0, 120, 45), box(55, 120, 45)];

  it('goes to the closest button in the direction of the key', () => {
    expect(nearest(menu[0]!, menu, 'down')).toBe(1);
    expect(nearest(menu[2]!, menu, 'right')).toBe(3);
    expect(nearest(menu[3]!, menu, 'up')).toBe(1);
  });

  it('stays when there is nothing on that side', () => {
    expect(nearest(menu[0]!, menu, 'up')).toBe(-1);
    expect(nearest(menu[3]!, menu, 'right')).toBe(-1);
  });

  it('prefers a button in the same row over a closer one in another row', () => {
    const row = [box(0, 0), box(300, 0), box(110, 60)];
    expect(nearest(row[0]!, row, 'right')).toBe(1);
  });
});

describe('picture quality', () => {
  const feed = (g: QualityGuard, ms: (level: number) => number, frames = 1500) => {
    for (let i = 0; i < frames; i++) g.push(ms(g.level));
    return g.level;
  };

  it('stays sharp on a fast device', () => expect(feed(new QualityGuard(), () => 17)).toBe(1));
  it('goes down until a slow device keeps up', () => expect(feed(new QualityGuard(), (l) => 34 * l)).toBe(0.5));
  it('goes back to sharp when a smaller picture does not help', () => expect(feed(new QualityGuard(), () => 33)).toBe(1));
  it('ignores a pause of a hidden page', () => {
    const g = new QualityGuard();
    expect(feed(g, () => 5000, 400)).toBe(1);
  });
});
