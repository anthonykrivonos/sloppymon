// The old franchise word is in no tracked file and in no tracked path, outside a short
// allowlist (tools/scan-old-name.js, docs/ID-MIGRATION.md): addresses of external pages, the
// names of the public disassembly where they are data, the species Slowpoke, ordinary English
// words, and base64 data. The save migration builds its old strings from parts and needs no
// entry. The stem is built from parts here too.
import { expect, test } from 'bun:test';
import { ALLOWED, oldName, scanOldName, scanText } from '../tools/scan-old-name.js';

const stem = ['p', 'o', 'k'].join(''),
  Stem = 'P' + stem.slice(1),
  mon = `${Stem}émon`;

test('no tracked file or path holds the old franchise word outside the allowlist', () => {
  const { found, allowed, files } = scanOldName();
  expect(found.map((f) => `${f.file}:${f.line} ${f.text}`)).toEqual([]);
  expect(files).toBeGreaterThan(400);
  // Every rule of the allowlist is still needed, and none has grown into a loophole.
  expect(Object.keys(allowed)).toEqual(['address', 'disassembly', 'importer', 'imported labels', 'source maps', 'Slowpoke', 'English', 'data']);
  for (const rule of Object.keys(allowed)) expect(allowed[rule], rule).toBeGreaterThan(0);
  expect(allowed.importer).toBe(4);
  expect(allowed['imported labels']).toBe(3);
  expect(allowed['source maps']).toBe(20);
  expect(allowed.disassembly).toBeLessThanOrEqual(6);
  expect(allowed.data).toBeLessThanOrEqual(12);
  for (const a of ALLOWED) expect(a.why.length, a.rule).toBeGreaterThan(20);
});

test('the scan finds the word in every case and form, and in a path', () => {
  const hit = (text, file) => scanText(text, file).filter((h) => h.rule === null).length;
  for (const text of [
    mon,
    `${stem}emon`,
    `${stem.toUpperCase()}EMON`,
    `${stem.toUpperCase()}éMON`,
    `${stem.toUpperCase()}ÉMON`,
    `${Stem}é Ball`,
    `terms.${stem}eBall`,
    `{{${stem}emon}}`,
    `MUSIC_${stem.toUpperCase()}ECENTER`,
    `'${stem}emon-lab'`,
    `const ${stem}edexHeight = 1;`,
    `a spoken ${mon}`,
    `Slowpoke the ${mon}`,
    `'SFX_${Stem}eflute'`, // the importer's symbol is allowed in the importer only
  ])
    expect(hit(text, 'src/example.js'), text).toBe(1);
  expect(hit(`${mon} and ${mon}\n${Stem}édex`, 'docs/x.md')).toBe(3);
  expect(oldName().test(`src/locales/ui/${stem}edex.en.json`)).toBe(true);
  expect(scanOldName(undefined, [`src/${stem}emon/missing-file.js`]).found).toEqual([
    { file: `src/${stem}emon/missing-file.js`, line: 0, text: 'the path itself' },
  ]);
});

test('the allowlist lets through only what it names', () => {
  const rule = (text, file = 'docs/x.md') => scanText(text, file).map((h) => h.rule);
  expect(rule(`[source](https://github.com/pret/${stem}eyellow/blob/abc/data/maps/objects/${Stem}emonTower1F.asm)`)).toEqual(['address', 'address']);
  expect(rule(`read from pret/${stem}eyellow at one commit`)).toEqual(['disassembly']);
  expect(rule('Slowpoke, slowpoke slowbro, fuchsiaSlowpokeWatcher')).toEqual(['Slowpoke', 'Slowpoke', 'Slowpoke']);
  expect(rule('It was spoken, bespoke, and poked; she spoke.')).toEqual(['English', 'English', 'English', 'English']);
  expect(rule(`out${'spoken'}${Stem}emon`)).toEqual([null, null]); // neither is a word of its own
  expect(rule(`x${'Ab1+'.repeat(20)}p${'O'}K${'E'}${'Zz9/'.repeat(20)}`)).toEqual(['data']);
  expect(rule(`${'ab'.repeat(70)}${stem}e`)).toEqual([null]); // long, but not base64 data
  expect(rule(`  ['SFX_FLUTE', 'SFX_${Stem}eflute', 'audio/sfx/${stem}eflute.asm'],`, 'tools/music-import.js')).toEqual(['importer', 'importer']);
  expect(rule(`"MUSIC_CENTER": {"label":"Music_${Stem}ecenter","channels":[]}`, 'src/music/yellow/data.json')).toEqual(['imported labels']);
  expect(rule(`"MUSIC_${stem.toUpperCase()}ECENTER": {"label":"Music_${Stem}ecenter"}`, 'src/music/yellow/data.json')).toEqual([null, 'imported labels']);
  expect(rule(`interior\tcenter-pewter\t1\tSloppyMon Center\tMUSIC_CENTER\tdocumented\tPEWTER_${stem.toUpperCase()}ECENTER\thttps://example.org/x`, 'docs/yellow-area-cues.tsv')).toEqual(['source maps']);
  expect(rule(`interior\tcenter-pewter\t1\t${mon} Center\tMUSIC_${stem.toUpperCase()}ECENTER\tdocumented\tPEWTER_MART\thttps://example.org/x`, 'docs/yellow-area-cues.tsv')).toEqual([null, null]);
});
