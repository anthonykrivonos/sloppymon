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
const special = {
  Fly: 'One immediate damage beat here; no first-turn flight/invulnerability.',
  Dig: 'One immediate damage beat here; no first-turn underground/invulnerability.',
  'Double Kick': 'One combined damage beat; Yellow attacks twice.',
  Twineedle: 'One combined damage beat; Yellow has two strikes and a poison side effect.',
  'Pin Missile': 'One damage beat; Yellow rolls a 2–5 hit volley.',
  'Petal Dance': 'One free-standing damage beat; no multi-turn lock or end confusion.',
  Rage: 'Ordinary single damage here; no Rage lock or reactive attack boost.',
  'Hyper Beam': 'No recharge rule; also absent from each of the 151 natural kits.',
  'Dragon Rage': 'Uses ordinary power damage (60) here, not Yellow’s fixed 40 HP.',
  'Night Shade':
    'Level damage here, but checked for type immunity first (fails on Normal). Yellow ignores Normal’s immunity.',
  Barrier: 'Self Special +1 here; Yellow raises Defense by 2.',
  Struggle:
    'Typeless and recoil 1/4 of actual damage here; Yellow is Normal, with 1/2 recoil. Only when all PP are exhausted.',
  Submission: 'Actual recoil 1/4, separate hurt note if hit. Yellow recoil fraction also 1/4.',
  'Quick Attack': 'Priority +1 in both; speed/tie formulas are game-specific.',
  Swift:
    'Listed 100 accuracy here and never rolls a miss; no distinct evasion-bypass rule in this engine.',
  Transform:
    'Datamodel copies target stats (except HP), types, stages and 5-PP slots; original identity retained for Dex. Resolver rejects active form/target form/Ditto target.',
  Recover:
    'Restores min(missing, ceil(maxHP/2)); full HP reports 0. No Yellow cartridge healing bug.',
  'Soft-Boiled':
    'Restores min(missing, ceil(maxHP/2)); full HP reports 0. Field use is not modeled here.',
  Hypnosis: 'Applies simplified sleep (sleepTurns = 2).',
  Sing: 'Applies simplified sleep (sleepTurns = 2).',
  'Sleep Powder':
    'Sleep lasts 2 per engine; Grass or an existing major status prevents application here.',
  Spore: 'Sleep lasts 2 per engine; Grass or an existing major status prevents application here.',
  'Thunder Wave':
    'Existing status, Electric typing or a type immunity prevents application in this engine.',
  'Poison Powder': 'Prevented by existing status or Poison typing; residual uses maxHP/12 here.',
};
const famous = new Set(['Karate Chop', 'Razor Leaf', 'Crabhammer', 'Slash']);
function note(n, m, e) {
  if (!m) return 'No rule or battle slot here; reference-only visual study.';
  if (special[n]) return special[n];
  if (famous.has(n)) return 'High-critical move in Yellow; combat here has no critical rolls.';
  if (e.includes('SIDE_EFFECT'))
    return 'No secondary effect in this build; see the Yellow effect code.';
  if (m.drain)
    return 'After damage, actual half-drain (minimum 1, capped by missing HP); no return when at full HP.';
  if (m.effect) return 'Actual rule: ' + m.effect + '. Stages clamp to ±6.';
  return 'Single direct damage here. Per-move fields shown; generic accuracy/damage systems differ.';
}
const stage = new Group(),
  fx = createEffects(stage),
  from = new Vector3(-1.54, 0.51, 0.66),
  to = new Vector3(1.68, 0.68, -0.67);
const counts = (beat, low = false, reduced = false) => {
  fx.clear();
  fx.play('move-score', {
    beat,
    low,
    reduced,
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
  'PokéAPI slug',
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
  'Reduced sprites',
  'Reduced solids',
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
    m
      ? m.effect ||
        [
          m.fixed ? 'level damage' : 'damage',
          m.drain ? 'half drain' : '',
          m.recoil ? 'quarter recoil' : '',
          m.priority ? 'priority +1' : '',
        ]
          .filter(Boolean)
          .join('; ')
      : '',
    note(n, m, eff),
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
    ...counts(beat, true, true),
  ]);
}
fx.dispose();
