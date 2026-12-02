// bun tools/copy-mentions.js [--tsv]
// Per source file: how much inline text is left, and how much of it mentions a name that is
// in the names catalog (so it must be written with $t(names:…)) or takes a value at run time
// (so it becomes a {{value}} message). Input for docs/copy-split.md.
import { lintAll } from './copy-lint.js';
import { listOf } from './copy-lists.js';
import { allMessages } from './copy-catalog.js';
import { i18n, locale } from '../src/locales/messages.js';

const plain = new Set(['Lift', 'Tea', 'Man', 'Boy', 'Girl', 'Fan', 'Guest', 'Cook', 'Clerk', 'Trainer', 'Gym', 'League', 'Badge', 'Leader', 'Champion', 'Normal', 'Bold', 'Calm']);
const words = [...new Set(allMessages().filter((m) => m.area === 'names' && !['statuses', 'types'].includes(m.group)).map((m) => i18n.t(m.key, { ns: 'names', lng: locale })))]
  .filter((w) => w.length >= 3 && !plain.has(w) && /^\p{Lu}/u.test(w))
  .sort((a, b) => b.length - a.length);
const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const mention = new RegExp(`(?<![\\p{L}\\p{N}])(${escaped.join('|')})(?![\\p{L}\\p{N}])`, 'u');
const rows = new Map();
for (const f of lintAll()) {
  const r = rows.get(f.file) || { list: listOf(f.file), findings: 0, names: 0, values: 0 };
  r.findings++;
  if (mention.test(f.text)) r.names++;
  if (f.text.includes('${…}')) r.values++;
  rows.set(f.file, r);
}
const sorted = [...rows].sort((a, b) => (a[1].list < b[1].list ? -1 : a[1].list > b[1].list ? 1 : b[1].findings - a[1].findings));
if (process.argv.includes('--tsv')) {
  console.log('list\tfile\tfindings\tmention a name\ttake a value');
  for (const [file, r] of sorted) console.log([r.list, file, r.findings, r.names, r.values].join('\t'));
} else {
  for (const list of ['a', 'b', 'c', 'd']) {
    const mine = sorted.filter(([, r]) => r.list === list);
    const sum = (k) => mine.reduce((a, [, r]) => a + r[k], 0);
    console.log(`\nList ${list.toUpperCase()}: ${mine.length} files, ${sum('findings')} findings, ${sum('names')} mention a name, ${sum('values')} take a value`);
    for (const [file, r] of mine) console.log(`  ${String(r.findings).padStart(4)} ${String(r.names).padStart(4)} ${String(r.values).padStart(4)}  ${file}`);
  }
}
