// bun tools/copy-digest.js [--base <rev>] [--list] [--map <file.json>]
// Proof that moving text into the catalogs changed no wording. Rebuilds the dialogue inventory
// (tools/dialogue-audit) from the working tree and compares it, id by id, with the inventory
// committed at the base revision (default: the tag `pre-locales`).
//   Delivered rows (line, sample, fragment, prompt, panel, guard, indirect, transition, dormant)
//   hold the English a player reads: their id, speaker and digest must all be identical.
//   Code rows (source, binding) hash the source expression or the governing function itself, so
//   they change whenever that code is edited; they are counted and listed, not failed.
//   --map names a JSON list of [from, to] pairs. After a rename of internal IDs, each pair is
//   applied to the id, speaker and context of the base rows, so that the comparison shows that
//   only the IDs moved and every digest of delivered English is the same.
// The inventory is built with neutral names (tools/dialogue-audit/neutral-names.js), so a base
// from before that (commits up to the ID migration) cannot be compared with the tree any more.
// Exit code 1 when any delivered row was added, removed or changed.
import './dialogue-audit/neutral-names.js'; // first: the inventory is built with neutral names
import { readFileSync } from 'node:fs';
import { buildInventory } from './dialogue-audit/inventory.js';
import { root } from './copy-catalog.js';

const args = process.argv.slice(2);
const base = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'pre-locales';
const list = args.includes('--list');
const code = new Set(['source', 'binding']);
const pairs = args.includes('--map') ? JSON.parse(readFileSync(args[args.indexOf('--map') + 1], 'utf8')) : [];
const mapped = (text) => pairs.reduce((t, [from, to]) => t.replaceAll(from, to), text);
const git = Bun.spawnSync(['git', 'show', `${base}:docs/dialogue/inventory.tsv`], { cwd: root });
if (git.exitCode) {
  console.error(`Cannot read docs/dialogue/inventory.tsv at ${base}: ${git.stderr.toString().trim()}`);
  process.exit(2);
}
const before = new Map(
  git.stdout
    .toString()
    .trimEnd()
    .split('\n')
    .slice(1)
    .map((line) => line.split('\t'))
    .map(([id, kind, form, speaker, context, source, digest]) => [
      mapped(id),
      { kind, form, speaker: mapped(speaker), context: mapped(context), file: source.replace(/:\d+(?=;|$)/g, ''), digest },
    ]),
);
const after = new Map(
  buildInventory().rows.map((r) => [
    r.id,
    {
      kind: r.kind,
      form: r.form,
      speaker: r.speaker,
      context: r.context.replaceAll('\t', '\\t').replaceAll('\n', '\\n'),
      file: r.source.replace(/:\d+(?=;|$)/g, ''),
      digest: r.digest,
    },
  ]),
);
const tally = { delivered: { same: 0, changed: [], added: [], removed: [], moved: [] }, code: { same: 0, changed: [], added: [], removed: [], moved: [] } };
const side = (row) => tally[code.has(row.form) ? 'code' : 'delivered'];
for (const [id, a] of after) {
  const b = before.get(id);
  if (!b) side(a).added.push(id);
  else if (a.digest !== b.digest || a.speaker !== b.speaker || a.kind !== b.kind || a.form !== b.form)
    side(a).changed.push(id);
  else {
    side(a).same++;
    if (a.context !== b.context || a.file !== b.file) side(a).moved.push(id);
  }
}
for (const [id, b] of before) if (!after.has(id)) side(b).removed.push(id);
const show = (label, ids) => {
  if (!ids.length) return;
  console.log(`  ${label}: ${ids.length}`);
  if (list || label.startsWith('!')) for (const id of ids.slice(0, list ? Infinity : 40)) console.log(`    ${id}`);
};
const d = tally.delivered,
  c = tally.code;
console.log(`Dialogue inventory against ${base}: ${before.size} rows then, ${after.size} now.`);
console.log(`Delivered text rows: ${d.same} identical (id, speaker, digest).`);
show('! changed', d.changed);
show('! added', d.added);
show('! removed', d.removed);
show('same words, context or source file differs', d.moved);
console.log(`Code rows (source expressions, governing functions): ${c.same} identical.`);
show('changed (the code was edited)', c.changed);
show('added', c.added);
show('removed', c.removed);
const failed = d.changed.length + d.added.length + d.removed.length;
console.log(failed ? `FAILED: ${failed} delivered rows differ.` : 'OK: every delivered row is identical.');
process.exit(failed ? 1 : 0);
