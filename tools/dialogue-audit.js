// bun tools/dialogue-audit.js check | list | show ID | snapshot | compare /outside/authorized.json
// The inventory is built with neutral names (see dialogue-audit/neutral-names.js): a name is
// recorded as the catalog entry it comes from, so editing the names catalog changes no row.
import { neutral } from './dialogue-audit/neutral-names.js'; // first: before any module of the game loads
import { mkdirSync, readFileSync, writeFileSync, renameSync, unlinkSync } from 'node:fs';
import { dirname } from 'node:path';
import { buildInventory, root, lockPath, tsv, differences } from './dialogue-audit/inventory.js';
import { loadReference, compare } from './dialogue-audit/reference.js';
const [action = 'check', arg, ...rest] = process.argv.slice(2);
try {
  if (
    rest.length ||
    !['check', 'list', 'show', 'snapshot', 'compare', 'stats'].includes(action) ||
    (!['show', 'compare'].includes(action) && arg)
  )
    throw Error('Use check, list, stats, show ID, snapshot, or compare /outside/authorized.json.');
  // Validate/open the external input first; never print it or place it in any output file.
  const ref = action === 'compare' ? loadReference(arg, root) : null;
  const { rows, stats } = buildInventory();
  if (action === 'check') {
    const changed = differences(readFileSync(lockPath, 'utf8'), tsv(rows));
    if (changed.length) {
      console.error(changed.slice(0, 50).join('\n'));
      console.error(
        `${changed.length} changes require editorial review. Use list and show; do not blindly replace the snapshot.`,
      );
      process.exitCode = 1;
    } else
      console.log(
        `${rows.length} candidate inventory rows checked; no additions, removals or content/binding changes. Not a comparison against the Game Boy script.`,
      );
  } else if (action === 'stats') {
    const count = (k) =>
      Object.fromEntries(
        [...new Set(rows.map((r) => r[k]))]
          .sort()
          .map((v) => [v, rows.filter((r) => r[k] === v).length]),
      );
    console.log(
      JSON.stringify(
        {
          ...stats,
          rows: rows.length,
          byKind: count('kind'),
          byForm: count('form'),
          groups: countByPrefix(rows),
        },
        null,
        2,
      ),
    );
  } else if (action === 'list') process.stdout.write(tsv(rows));
  else if (action === 'show') {
    const r = rows.find((r) => r.id === arg);
    if (!r) throw Error('Unknown candidate ID.');
    console.log(JSON.stringify(r, null, 2));
  } else if (action === 'snapshot') {
    if (!neutral) throw Error('A snapshot is made with neutral names: unset AUDIT_NAMES.');
    mkdirSync(dirname(lockPath), { recursive: true });
    const temp = lockPath + '.' + process.pid + '.tmp';
    try {
      writeFileSync(temp, tsv(rows), { flag: 'wx' });
      renameSync(temp, lockPath);
    } finally {
      try {
        unlinkSync(temp);
      } catch {}
    }
    console.log('Wrote candidate-only inventory: docs/dialogue/inventory.tsv');
  } else if (action === 'compare') {
    const { ok, stats, out } = compare(rows, ref);
    for (const msg of out) console.log(msg);
    console.log(JSON.stringify(stats));
    console.log(
      'Mapped bodies and sidecar speaker labels only. Untested candidates, template variants, absent original events, control codes, page breaks and scene timing are not certified.',
    );
    if (!ok) process.exitCode = 1;
  }
} catch (e) {
  console.error(e.message);
  process.exitCode = 2;
}
function countByPrefix(rows) {
  const groups = {};
  for (const r of rows) {
    const k = r.id.split('/')[0];
    groups[k] = (groups[k] ?? 0) + 1;
  }
  return groups;
}
