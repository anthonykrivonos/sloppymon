// The share images (docs/SEO.md) are drawn from the game's 3D models by tools/og.js and
// committed under public/. A model, a name on a card or the card's design cannot change and
// ship with the old pictures: each picture's fingerprint is made of all three, and this test
// fails while a stored picture has another one. The cure is one command: bun run og.
import { afterEach, expect, test } from 'bun:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { overrideCopy } from '../src/locales/messages.js';
import { byId, dex, types } from '../src/site/facts.js';
import { jpegSize } from '../src/site/html.js';
import { HOME_ROTATION, PAGE_FACES, allCards, faceOfType } from '../src/site/share.js';
import { POSE, actorDigest, modelDigest, posed, readManifest, root, staleImages, wanted } from '../tools/og-fingerprint.js';
import { composites } from './composites.js';

let undo = [];
afterEach(() => {
  for (const f of undo.splice(0).reverse()) f();
});
const pub = (file) => path.join(root, 'public', file);

test('every stored share image is of the models, the names and the design as they are now', () => {
  const stale = staleImages();
  // A failure here means: run "bun run og" (about ten seconds) and commit public/ and
  // src/site/share-images.json. `bun run deploy` does the drawing by itself.
  expect(stale.map((s) => `${s.kind} ${s.key}: ${s.why}. Run "bun run og"`)).toEqual([]);
}, 30000);

test('there is a card for each of the 151, for each page and for each of the home rotation, and nothing left over', () => {
  const manifest = readManifest(),
    want = wanted();
  expect(Object.keys(manifest.cards).sort()).toEqual(Object.keys(want.cards).sort());
  expect(Object.keys(manifest.cards)).toHaveLength(151 + HOME_ROTATION.length + Object.keys(PAGE_FACES).length + types.length);
  expect(Object.keys(manifest.portraits).sort()).toEqual(dex.map((mon) => mon.nnn));
  let total = 0;
  for (const [key, card] of Object.entries(manifest.cards)) {
    // The address holds the fingerprint, so it changes exactly when the picture does.
    expect(card.file, key).toBe(`og/${key}.${card.fp.slice(0, 8)}.jpg`);
    const bytes = readFileSync(pub(card.file));
    expect(jpegSize(bytes), key).toEqual({ width: 1200, height: 630 });
    expect(bytes.length, key).toBeLessThan(160_000);
    expect(bytes.length, key).toBeGreaterThan(20_000);
    total += bytes.length;
  }
  for (const [key, picture] of Object.entries(manifest.portraits))
    for (const file of [picture.file, picture.thumb]) {
      const bytes = readFileSync(pub(file));
      expect(bytes.subarray(0, 4).toString('latin1') + bytes.subarray(8, 12).toString('latin1'), `${key} ${file}`).toBe('RIFFWEBP');
      expect(file, key).toContain(`.${picture.fp.slice(0, 8)}.webp`);
      total += bytes.length;
    }
  for (const icon of Object.values(manifest.icons)) {
    const bytes = readFileSync(pub(icon.file));
    expect(bytes.subarray(1, 4).toString('latin1'), icon.file).toBe('PNG');
    total += bytes.length;
  }
  // What is committed stays a size one can live with (16 MB when this was written).
  expect(total).toBeLessThan(20_000_000);
  const named = new Set(Object.values(manifest).flatMap((group) => Object.values(group).flatMap((e) => [e.file, e.thumb])));
  for (const dir of ['og', 'img/mon', 'icons']) for (const name of readdirSync(pub(dir))) expect(named.has(`${dir}/${name}`), `${dir}/${name} is nobody's picture`).toBe(true);
});

test('the fingerprint moves with the model, with the words on the card and with nothing else', () => {
  // The model: the same twice, another for another SloppyMon, another when one corner of it moves.
  expect(modelDigest('Pikachu')).toBe(modelDigest('Pikachu'));
  expect(modelDigest('Pikachu')).not.toBe(modelDigest('Raichu'));
  const build = () => posed('Pikachu');
  // However many actors the process has made before (the game gives each a phase of its own).
  const actor = build();
  expect(actorDigest(actor)).toBe(modelDigest('Pikachu'));
  let mesh;
  actor.traverse((part) => (mesh ??= part.geometry ? part : undefined));
  mesh.geometry.attributes.position.array[0] += 0.01;
  expect(actorDigest(actor)).not.toBe(modelDigest('Pikachu'));
  const painted = build();
  let material;
  painted.traverse((part) => (material ??= part.material ? [part.material].flat()[0] : undefined));
  material.color.offsetHSL(0.2, 0, 0);
  expect(actorDigest(painted)).not.toBe(modelDigest('Pikachu'));
  // The words: a rename moves the cards that show the name, and no other.
  const before = wanted();
  undo.push(overrideCopy({ ...composites, 'names:species.pikachu': 'Sparky' }));
  const after = wanted();
  const moved = Object.keys(before.cards).filter((key) => before.cards[key].fp !== after.cards[key].fp);
  expect(moved.sort()).toEqual(['home-025', 'mon-025']);
  expect(after.cards['mon-025'].card.name).toBe('Sparky');
  expect(after.cards['mon-025'].file).not.toBe(before.cards['mon-025'].file);
  // A portrait has no words on it.
  expect(after.portraits).toEqual(before.portraits);
});

test('who stands on a card: the rotation of the home page and a face for each page and type', () => {
  expect(HOME_ROTATION).toHaveLength(24);
  for (const id of [...HOME_ROTATION, ...Object.values(PAGE_FACES)]) expect(byId[id], id).toBeDefined();
  for (const type of types) expect(faceOfType(type).types, type).toContain(type);
  const cards = allCards();
  for (const [key, card] of Object.entries(cards)) {
    expect(card.name.length, key).toBeGreaterThan(1);
    expect(card.stats, key).toHaveLength(5);
    expect(card.address, key).toMatch(/^sloppymon\.com(\/[a-z0-9/]+)?$/);
    expect(JSON.stringify(card), key).not.toMatch(/undefined|\$t\(|\{\{/);
  }
  expect(existsSync(pub('fieldmark.svg'))).toBe(true);
  // The page that draws the pictures stands every model at the moment the fingerprint is of.
  const page = readFileSync(path.join(root, 'tools/og-page.js'), 'utf8');
  expect(page).toContain(`actor.userData.phase = ${POSE.phase};\n  animateActor(actor, ${POSE.time}, 0, 'idle');`);
});
