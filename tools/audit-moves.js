// bun tools/audit-moves.js > move-coverage.csv. The reference fixture is factual data, not art.
import { readFileSync } from 'node:fs';
import { Group, Vector3 } from 'three';
import { MOVES } from '../src/core/content.js';
import { scoreFor, moveTiming } from '../src/moves/scores.js';
import { createEffects } from '../src/render/effects.js';
import { makeCase, learned, availability } from './move-cases.js';
const ref = readFileSync(new URL('../tests/fixtures/yellow-moves.tsv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1);
const csv = (s) => '"' + String(s ?? '').replaceAll('"', '""') + '"';
const emit = (r) => console.log(r.map(csv).join(','));
// The rules follow the original's table and effects (src/core/moves.js, docs/MOVES.md). What is
// said here is where a rule deliberately departs, or which of the original's slips it leaves out.
const special = {
  Struggle: 'Typeless here (Normal in Yellow), so that it can always end a fight. Recoil 1/2, as in Yellow.',
  'Focus Energy': 'Multiplies the critical-hit rate by 4, as intended; the cartridge divides it by 4.',
  Recover: 'Restores floor(maxHP/2). The cartridge’s failure at certain HP differences is not reproduced.',
  'Soft-Boiled': 'Restores floor(maxHP/2). Field use is not modeled.',
  Rest: 'Full HP, two turns of sleep. The cartridge’s failure at certain HP differences is not reproduced.',
  Substitute: 'Costs floor(maxHP/4) and needs more HP than that; the cartridge lets the user faint at exactly that HP.',
  Toxic: 'Grows by 1/16 a turn. The cartridge’s stacking with Leech Seed and Rest is not reproduced.',
  Psywave: '1 to floor(1.5 × level) − 1 for both sides; the cartridge lets the opponent’s deal 0.',
  Counter: 'Answers the last Normal or Fighting blow taken since the user last acted, doubled.',
  Mimic: 'Borrows one of the target’s moves at random for both sides (the cartridge lets the player choose).',
  Fly: 'Out of reach on the first turn; comes down if asleep, frozen or fully paralysed (the cartridge can leave it up).',
  Dig: 'Out of reach on the first turn; comes down if asleep, frozen or fully paralysed (the cartridge can leave it up).',
};
function note(n, m) {
  if (!m) return 'No rule here.';
  if (special[n]) return special[n];
  return 'As in the original: ' + m.family + (m.accuracy === 100 ? '. A 100% move never misses (the cartridge misses 1 time in 256).' : '.');
}
const stage = new Group(),
  fx = createEffects(stage),
  from = new Vector3(-1.54, 0.51, 0.66),
  to = new Vector3(1.68, 0.68, -0.67);
const counts = (beat, low = false) => {
  fx.clear();
  fx.play('move-score', {
    beat,
    low,
    from,
    to,
    size: 1.1,
    fromSize: 0.72,
    ground: 0,
    fromGround: 0,
  });
  return [stage.children[0].geometry.instanceCount, stage.children[2].geometry.instanceCount];
};
emit([
  'ID',
  'English Yellow label',
  'API slug',
  'Score / build display name',
  'Availability (build)',
  'Witness species / Lv / slot',
  'Yellow type',
  'Build type',
  'Yellow table power',
  'Build power',
  'Yellow accuracy',
  'Build accuracy',
  'Yellow PP',
  'Build PP',
  'Changed scalar fields (Yellow → build)',
  'Yellow effect code',
  'Build primary rule',
  'Rule observations (not full cartridge emulation)',
  'Actor take',
  'Path',
  'Ink silhouette',
  'Resolution',
  'Recovery / action description',
  'Recipient',
  'Anticipation s',
  'Travel s',
  'Recovery s',
  'Review result',
  'Normal sprites',
  'Normal solids',
  'Low sprites',
  'Low solids',
]);
for (const r of ref) {
  const [id, label, slug, eff, pow, type, acc, pp] = r.split('\t'),
    s = scoreFor(label),
    n = s.name,
    m = MOVES[n],
    w = learned.get(n),
    t = moveTiming({ move: n }),
    c = makeCase(n),
    beat = c.beats[c.index];
  const diffs = m
    ? [
        [type, m.type, 'type'],
        [pow, m.power, 'power'],
        [acc, m.accuracy, 'accuracy'],
        [pp, m.maxPp, 'PP'],
      ]
        .filter(([a, b]) => String(a) !== String(b))
        .map(([a, b, k]) => `${k} ${a}→${b}`)
        .join('; ')
    : '';
  emit([
    id,
    label,
    slug,
    n,
    availability(n),
    w ? `${w.sp} / ${w.l} / ${w.i + 1}` : '',
    type,
    m?.type,
    pow,
    m?.power,
    acc,
    m?.accuracy,
    pp,
    m?.maxPp,
    diffs,
    eff,
    m ? `${m.effect} (${m.family})` : '',
    note(n, m),
    s.take,
    s.path,
    s.mark,
    s.landing,
    s.description,
    s.target,
    t.wind,
    t.flight,
    t.tail,
    beat.result || beat.kind,
    ...counts(beat),
    ...counts(beat, true),
  ]);
}
fx.dispose();
