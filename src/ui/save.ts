import type { UpgradeId } from '../sim/data';
import type { RecipeId } from '../sim/types';
import type { Lang } from './i18n';

export interface SaveData {
  version: 1;
  /** Number of finished campaign levels in a row. */
  done: number;
  stars: Record<string, number>;
  recipes: RecipeId[];
  upgrades: UpgradeId[];
  endlessBest: number;
  lang: Lang | null;
  /** Snowflakes fly to the counter without a touch. */
  autoCollect: boolean;
  sfx: boolean;
  music: boolean;
}

const KEY = 'dont-melt';

export const freshSave = (): SaveData => ({
  version: 1, done: 0, stars: {}, recipes: [], upgrades: [], endlessBest: 0, lang: null, autoCollect: true, sfx: true, music: true,
});

/** Storage may be blocked (private mode, sandboxed frame): the game must still run. */
export function loadSave(): SaveData {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<SaveData> | null;
    return raw?.version === 1 ? { ...freshSave(), ...raw } : freshSave();
  } catch {
    return freshSave();
  }
}

export function storeSave(data: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Nothing to do: progress lives until the tab is closed.
  }
}

export const totalStars = (s: SaveData): number => Object.values(s.stars).reduce((a, b) => a + b, 0);
