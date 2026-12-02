// Keep the exposure tagged with MODEL units; resolve field metres from this very checkout's
// fitter, at BUILD time. Changing the size policy needs no rebake or runtime 3D context.
import { fieldActorTemplate } from '../src/art/actors.js';
import { fitCreature } from '../src/scale.js';
import { SPECIES } from '../src/core/content.js';
export function measuredPlates(plates) {
  const rows = {};
  for (const [name, p] of Object.entries(plates)) {
    if (!Object.hasOwn(SPECIES, name)) throw Error('Unknown evolution plate: ' + name);
    const neutral = fieldActorTemplate(name, false, 1).clone(true),
      k = fitCreature(neutral, name, 'field').scale;
    // Left, top, width, height of the cropped image relative to the projected foot origin, and
    // one projected body centre: now in metres, the same units for BOTH sides of a scene.
    const scaled = (xs) => xs.map((x) => +(x * k).toFixed(6));
    rows[name] = { box: scaled(p.box), at: scaled(p.at), webp: p.webp };
  }
  return rows;
}
// Valid JSON as a whole; ranges address one complete value in UTF-8 bytes, not characters.
export function packPlateBook(rows) {
  const pieces = ['{'],
    ranges = {};
  let cursor = 1;
  for (const [name, row] of Object.entries(rows)) {
    const head = (cursor > 1 ? ',' : '') + JSON.stringify(name) + ':',
      text = JSON.stringify({ ...row, name });
    cursor += Buffer.byteLength(head);
    const length = Buffer.byteLength(text);
    ranges[name] = [cursor, cursor + length - 1];
    cursor += length;
    pieces.push(head, text);
  }
  pieces.push('}');
  return { text: pieces.join(''), ranges };
}
