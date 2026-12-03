// Small helpers for writing the public pages (docs/SEO.md) as strings.
import { ORIGIN } from './facts.js';

export const esc = (text) =>
  String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** The public address of a path: absolute('/dex/025'). */
export const absolute = (path) => `${ORIGIN}${path === '/' ? '/' : path}`;
/** JSON inside a script element: no way out of the element, whatever a name holds. */
export const jsonScript = (data) => JSON.stringify(data).replace(/</g, '\\u003c');
export const join = (parts, between = '') => parts.filter((part) => part !== null && part !== undefined && part !== false).join(between);
/** Cuts a text at a word so that it fits `most` characters, with an ellipsis. */
export function clip(text, most) {
  if (text.length <= most) return text;
  const cut = text.slice(0, most - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), most >> 1)).replace(/[\s,;:.]+$/, '')}…`;
}
/** Width and height of a JPEG, from its frame header. */
export function jpegSize(bytes) {
  for (let i = 2; i + 9 < bytes.length; ) {
    if (bytes[i] !== 0xff) throw new Error('not a JPEG');
    const marker = bytes[i + 1],
      length = (bytes[i + 2] << 8) | bytes[i + 3];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
      return { width: (bytes[i + 7] << 8) | bytes[i + 8], height: (bytes[i + 5] << 8) | bytes[i + 6] };
    i += 2 + length;
  }
  throw new Error('JPEG without a frame');
}
