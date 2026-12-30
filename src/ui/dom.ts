import type { Ctx } from '../render/util';

type Child = Node | string | null | false | undefined;

/** Tiny element builder: h('div.card.big', { onclick }, ...children). */
export function h(spec: string, props: Record<string, unknown> = {}, ...children: Child[]): HTMLElement {
  const [tag, ...classes] = spec.split('.');
  const el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'style') el.style.cssText = v as string;
    else if (typeof v === 'boolean') el.toggleAttribute(k, v);
    else el.setAttribute(k, String(v));
  }
  for (const c of children) if (c !== null && c !== false && c !== undefined) el.append(c);
  return el;
}

/** A picture drawn by code. Painted at double size to stay sharp on dense screens. */
export function icon(w: number, height: number, paint: (c: Ctx) => void): HTMLCanvasElement {
  const el = document.createElement('canvas');
  el.width = w * 2;
  el.height = height * 2;
  el.style.width = `${w}px`;
  el.style.height = `${height}px`;
  const c = el.getContext('2d')!;
  c.scale(2, 2);
  c.lineJoin = 'round';
  paint(c);
  return el;
}

/** Writes to the page only when the value has changed. */
export function setText(el: HTMLElement, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}
