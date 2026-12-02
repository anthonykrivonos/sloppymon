// bun tools/scan-old-name.js             lists every place in a tracked text file, and every
//                                        tracked path, that still holds the old franchise word
//                                        outside the allowlist below. Clean = no output, exit 0.
// bun tools/scan-old-name.js --allowed   lists what each allowlist rule let through.
//
// The word is found by its stem, in any case, with or without the accent. The stem is put
// together from parts here, so that this file passes its own scan. docs/ID-MIGRATION.md has the
// history; tests/no-old-name.test.js runs the scan with the suite.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
const stem = ['p', 'o', 'k'].join('');
/** Every occurrence of the stem followed by e or é, in any case. */
export const oldName = () => new RegExp(`${stem}[eé]`, 'gi');

const slug = `pret/${stem}eyellow`; // the public disassembly's repository
/**
 * What may remain. A hit is allowed when it lies inside a match of `token` on its line, in a file
 * matching `files` (every file when absent). Each rule must still be needed: the test fails on a
 * rule that lets nothing through.
 */
export const ALLOWED = [
  {
    rule: 'address',
    why: 'the address of an external page cannot be renamed',
    token: /https?:\/\/[^\s)\]>"'`]+/g,
  },
  {
    rule: 'disassembly',
    why: 'the repository slug of the public disassembly the music is imported from',
    token: new RegExp(slug, 'g'),
  },
  {
    rule: 'importer',
    why: 'symbols and files of the disassembly, as data of the importer that reads them',
    files: /^tools\/music-import\.js$/,
    token: new RegExp(`'(SFX_P${stem.slice(1)}eflute|audio/sfx/${stem}eflute\\.asm)'|\\bMUSIC_${stem.toUpperCase()}E(CENTER|MON_TOWER)(?=: ')`, 'g'),
  },
  {
    rule: 'imported labels',
    why: 'the header label the importer recorded for each song it assembled',
    files: /^src\/music\/yellow\/data\.json$/,
    token: new RegExp(`"label":"(Music_P${stem.slice(1)}ecenter|Music_P${stem.slice(1)}emonTower|SFX_P${stem.slice(1)}eflute)"`, 'g'),
  },
  {
    rule: 'source maps',
    why: 'the map constant of the disassembly that each area’s music was checked against',
    files: /^docs\/yellow-area-cues\.tsv$/,
    token: new RegExp(`\\t[A-Z0-9_]*${stem.toUpperCase()}E(CENTER|MON_[A-Z0-9_]+)(?=\\thttps:)`, 'g'),
  },
  {
    rule: 'Slowpoke',
    why: 'a species whose name happens to hold the four letters',
    token: /slowpoke/gi,
  },
  {
    rule: 'English',
    why: 'ordinary words: spoke, spoken, bespoke, poked',
    token: /(?<![A-Za-z])(be)?spoken?(?![A-Za-z])|(?<![A-Za-z])poked(?![A-Za-z])/g,
  },
  {
    rule: 'data',
    why: 'base64 data in which the letters occur by chance',
    token: /(?=[A-Za-z+/=]*[0-9])(?=[a-z0-9+/=]*[A-Z])(?=[A-Z0-9+/=]*[a-z])[A-Za-z0-9+/=]{120,}/g,
  },
];

const binary = /\.(jpe?g|png|gif|webp|bmp|ico|woff2?|ttf|otf|glb|gltf|bin|mp3|ogg|wav|zip|pdf)$/i;
export const trackedFiles = (base = root) =>
  Bun.spawnSync(['git', 'ls-files', '-z'], { cwd: base }).stdout.toString().split('\0').filter(Boolean);

/** The hits of one text: [{ line, column, text, rule }], rule null when nothing allows it. */
export function scanText(text, file = '') {
  const rules = ALLOWED.filter((a) => !a.files || a.files.test(file)),
    hits = [];
  if (!oldName().test(text)) return hits;
  for (const [i, line] of text.split('\n').entries()) {
    const found = [...line.matchAll(oldName())];
    if (!found.length) continue;
    const spans = rules.map((a) => [...line.matchAll(a.token)].map((m) => [m.index, m.index + m[0].length]));
    for (const m of found) {
      const at = rules.findIndex((_, r) => spans[r].some(([from, to]) => m.index >= from && m.index + m[0].length <= to));
      hits.push({ line: i + 1, column: m.index + 1, text: line.slice(Math.max(0, m.index - 40), m.index + 50).trim(), rule: at < 0 ? null : rules[at].rule });
    }
  }
  return hits;
}

/** Whether a text holds the old name anywhere the allowlist does not cover. */
export const holdsOldName = (text, file = '') => scanText(text, file).some((hit) => hit.rule === null);

/** { found: hits nothing allows (file, line, text), allowed: { rule: count }, files: how many were read }. */
export function scanOldName(base = root, files = trackedFiles(base)) {
  const found = [],
    allowed = Object.fromEntries(ALLOWED.map((a) => [a.rule, 0])),
    examples = Object.fromEntries(ALLOWED.map((a) => [a.rule, []]));
  let read = 0;
  for (const file of files) {
    if (oldName().test(file)) found.push({ file, line: 0, text: 'the path itself' });
    if (binary.test(file)) continue;
    let text;
    try {
      text = readFileSync(join(base, file), 'utf8');
    } catch {
      continue; // tracked but deleted in the working tree
    }
    if (text.slice(0, 8192).includes('\0')) continue; // not text
    read++;
    for (const hit of scanText(text, file)) {
      if (hit.rule === null) found.push({ file, line: hit.line, text: hit.text });
      else {
        allowed[hit.rule]++;
        if (examples[hit.rule].length < 400) examples[hit.rule].push(`${file}:${hit.line}\t${hit.text}`);
      }
    }
  }
  return { found, allowed, examples, files: read };
}

if (import.meta.main) {
  const { found, allowed, examples, files } = scanOldName();
  if (process.argv.includes('--allowed')) {
    for (const a of ALLOWED) {
      console.log(`${a.rule}: ${allowed[a.rule]} (${a.why})`);
      for (const line of examples[a.rule]) console.log(`  ${line}`);
    }
  } else for (const f of found) console.log(`${f.file}:${f.line}\t${f.text}`);
  console.error(found.length ? `${found.length} places still hold the old name.` : `Clean: ${files} text files read.`);
  process.exitCode = found.length ? 1 : 0;
}
