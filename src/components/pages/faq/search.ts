import type { FaqItem } from '../../../types';

const norm = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'");

const tokensOf = (q: string) => norm(q).split(/[^a-z0-9']+/).filter(Boolean);

/** An item matches when every word of the query appears in its question or answer. */
export const matchesQuery = (item: FaqItem, query: string) => {
  const words = tokensOf(query);
  if (!words.length) return true;
  const hay = norm(`${item.q} ${item.a}`);
  return words.every((w) => hay.includes(w));
};

export interface Segment {
  text: string;
  mark: boolean;
}

/**
 * Splits `text` into plain and highlighted runs for the query's words. A
 * trailing fragment still being typed (one letter) is left out, and runs of
 * matched words separated only by spaces merge into one highlight.
 */
export const highlight = (text: string, query: string): Segment[] => {
  const words = tokensOf(query);
  if (!words.length) return [{ text, mark: false }];
  const last = words.length - 1;
  const lower = norm(text);
  const mask = new Array<boolean>(text.length).fill(false);
  words.forEach((w, i) => {
    if (w.length < 2 && i === last) return;
    let at = lower.indexOf(w);
    while (at !== -1) {
      const before = at === 0 ? ' ' : lower[at - 1];
      if (!/[a-z0-9]/.test(before)) for (let k = at; k < at + w.length; k++) mask[k] = true;
      at = lower.indexOf(w, at + 1);
    }
  });
  // Bridge single spaces between highlighted words.
  for (let k = 1; k < text.length - 1; k++) if (text[k] === ' ' && mask[k - 1] && mask[k + 1]) mask[k] = true;
  const out: Segment[] = [];
  for (let k = 0; k < text.length; k++) {
    const prev = out[out.length - 1];
    if (prev && prev.mark === mask[k]) prev.text += text[k];
    else out.push({ text: text[k], mark: mask[k] });
  }
  return out;
};
