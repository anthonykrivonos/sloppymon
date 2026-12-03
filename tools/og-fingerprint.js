// What the share images (docs/SEO.md) are made of, as fingerprints, so that a picture is drawn
// again exactly when something it shows has changed:
//   the model    every mesh, joint and material of the SloppyMon as src/art builds it, in the
//                pose the card uses. Built here without a browser, so the test can check it.
//   the words    what src/site/share.js puts on the card (names come from the catalogs).
//   the design   the files that draw the card: tools/og-page.js, the wordmark, the menu face,
//                the specimen light, and how the file is encoded.
// Not in it: the game's daylight and tone curve (src/render), which many things edit for other
// reasons. After a change there that shows on a card, raise VERSION or run `bun run og -- --all`.
// tools/og.js draws what is stale; tests/share-images.test.js fails while anything is.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeCreature, animateActor } from '../src/art/actors.js';
import { dex } from '../src/site/facts.js';
import { allCards } from '../src/site/share.js';

export const root = fileURLToPath(new URL('../', import.meta.url)).replace(/\/$/, '');
export const manifestPath = path.join(root, 'src/site/share-images.json');
/** Raise by hand for a change no file below shows (say, the game's daylight). */
const VERSION = 1;
const DESIGN_FILES = ['tools/og-page.js', 'src/ui/brand-logo.js', 'src/ui/pocket-font.css', 'src/studio-light.js'];
/** How the pictures are written. A card is a JPEG, which every chat app and crawler reads; a
 * picture on a page is a WebP, a tenth of the size. Part of the fingerprint, like the design. */
export const JPEG = { quality: 76, progressive: true },
  WEBP = { quality: 80 };
const ICON_FILES = ['public/fieldmark.svg'];
const hash = (...parts) => {
  const h = createHash('sha256');
  for (const part of parts) h.update(typeof part === 'string' ? part : part).update('\0');
  return h.digest('hex').slice(0, 16);
};
const filesDigest = (files) => hash(String(VERSION), JSON.stringify([JPEG, WEBP]), ...files.map((file) => readFileSync(path.join(root, file))));
const bytes = (array) => new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
const round = (list) => new Float32Array(Array.from(list, (v) => Math.round(v * 1e4) / 1e4));

/** The moment of the idle animation every picture is taken at. */
export const POSE = { phase: 0.5, time: 0.6 };
/**
 * A SloppyMon standing as on its card. An actor's idle sway starts at a phase of its own (the
 * game counts them as they are made); a picture is of one fixed moment instead, so that the
 * same model always gives the same picture and the same fingerprint.
 */
export function posed(species) {
  const actor = makeCreature(species);
  actor.userData.phase = POSE.phase;
  animateActor(actor, POSE.time, 0, 'idle');
  return actor;
}
const digests = new Map();
/** The SloppyMon as the card sees it: geometry, where each part stands, and how it is painted. */
export function modelDigest(species) {
  if (digests.has(species)) return digests.get(species);
  const digest = actorDigest(posed(species));
  digests.set(species, digest);
  return digest;
}
/** The same of any built model: every part, its place, its geometry and its paint. */
export function actorDigest(actor) {
  actor.updateMatrixWorld(true);
  const h = createHash('sha256');
  actor.traverse((part) => {
    h.update(part.type).update(String(part.visible)).update(bytes(round(part.matrixWorld.elements)));
    if (part.geometry) {
      for (const [name, attribute] of Object.entries(part.geometry.attributes)) h.update(name).update(bytes(attribute.array));
      if (part.geometry.index) h.update(bytes(part.geometry.index.array));
    }
    for (const m of [part.material].flat().filter(Boolean)) {
      const paint = {};
      for (const [key, value] of Object.entries(m)) {
        if (key === 'uuid' || key === 'id' || key === 'version' || key === 'userData') continue;
        if (value?.isColor) paint[key] = value.getHexString();
        else if (value?.isTexture) paint[key] = [value.image?.width, value.image?.height, value.image?.data ? hash(bytes(value.image.data)) : value.name];
        else if (value === null || ['number', 'string', 'boolean'].includes(typeof value)) paint[key] = value;
      }
      if (m.onBeforeCompile) paint.onBeforeCompile = String(m.onBeforeCompile);
      h.update(JSON.stringify(paint));
    }
  });
  return h.digest('hex').slice(0, 16);
}

const ICONS = [
  ['icons/favicon-96.png', 96, 0],
  ['icons/apple-touch-icon.png', 180, 0],
  ['icons/icon-192.png', 192, 0],
  ['icons/icon-512.png', 512, 0],
  ['icons/icon-maskable-512.png', 512, 0.1],
];
/** Everything that should exist: { cards, portraits, icons }, each entry with its fingerprint and file. */
export function wanted() {
  const design = filesDigest(DESIGN_FILES),
    cards = {},
    portraits = {},
    icons = {};
  for (const [key, card] of Object.entries(allCards())) {
    const fp = hash(design, modelDigest(card.species), JSON.stringify(card));
    cards[key] = { fp, file: `og/${key}.${fp.slice(0, 8)}.jpg`, card };
  }
  for (const mon of dex) {
    const fp = hash(design, modelDigest(mon.id));
    portraits[mon.nnn] = { fp, file: `img/mon/${mon.nnn}.${fp.slice(0, 8)}.webp`, thumb: `img/mon/${mon.nnn}-t.${fp.slice(0, 8)}.webp`, species: mon.id };
  }
  const iconFp = hash(design, filesDigest(ICON_FILES));
  for (const [file, size, inset] of ICONS) icons[file] = { fp: iconFp, file, size, inset };
  return { cards, portraits, icons };
}
export const readManifest = () => (existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { cards: {}, portraits: {}, icons: {} });
/**
 * What is not as it should be: [{ kind, key, why }]. `why` is 'missing' (never drawn),
 * 'changed' (the model, the words or the design moved on) or 'file' (the picture is gone).
 */
export function staleImages(manifest = readManifest(), want = wanted()) {
  const stale = [];
  for (const kind of ['cards', 'portraits', 'icons'])
    for (const [key, entry] of Object.entries(want[kind])) {
      const have = manifest[kind]?.[key];
      const files = [entry.file, entry.thumb].filter(Boolean);
      if (!have) stale.push({ kind, key, why: 'missing' });
      else if (have.fp !== entry.fp) stale.push({ kind, key, why: 'changed' });
      else if (!files.every((file) => existsSync(path.join(root, 'public', file)))) stale.push({ kind, key, why: 'file' });
    }
  return stale;
}
