import { describe, expect, it } from 'vitest';
import { DICTS, pickLang } from '../src/ui/i18n';

const texts = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];
  if (typeof value === 'function') return [String((value as (a: number, b: number) => string)(3, 8))];
  return Object.values(value as object).flatMap(texts);
};
const keys = (value: unknown, path = ''): string[] =>
  value && typeof value === 'object' ? Object.entries(value).flatMap(([k, v]) => keys(v, `${path}.${k}`)) : [path];

describe('texts', () => {
  it('has English, Belarusian and Ukrainian, no Russian', () => {
    expect(Object.keys(DICTS).sort()).toEqual(['be', 'en', 'uk']);
  });

  it('has the same texts in every language', () => {
    for (const d of [DICTS.be, DICTS.uk]) expect(keys(d).sort()).toEqual(keys(DICTS.en).sort());
  });

  it('uses only the letters of each language', () => {
    expect(texts(DICTS.be).filter((s) => /[ищъїєґ]/i.test(s))).toEqual([]);
    expect(texts(DICTS.uk).filter((s) => /[ыэёъў]/i.test(s))).toEqual([]);
    expect(texts(DICTS.en).filter((s) => /[а-яёіўїєґ]/i.test(s))).toEqual([]);
  });

  it('picks the language of the player, also over an old save', () => {
    expect(pickLang(null, 'uk-UA')).toBe('uk');
    expect(pickLang(null, 'be-BY')).toBe('be');
    expect(pickLang('ru', 'be')).toBe('be');
    expect(pickLang('ru', 'de-DE')).toBe('en');
    expect(pickLang('uk', 'en-US')).toBe('uk');
  });
});
