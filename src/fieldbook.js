import { sites, querySite } from './expeditions.js';
import { readInduction } from './hall-record.js';
import { hideoutHint } from './core/hideout.js';
import { readSurvey } from './trail-survey.js';
import { copy } from './locales/ui/index.js';
const bools = [
  'moonRevived',
  'oldAmber',
  'amberRevived',
  'cut',
  'groveCleared',
  'ssTicket',
  'anneBoarded',
  'silphScope',
  'towerQuiet',
  'thankedFuji',
];
export function fieldBook(raw) {
  const f = { bond: 90, discoveries: [], survey: readSurvey(raw?.survey) };
  if (!raw || typeof raw !== 'object') return f;
  for (const k of bools) if (raw[k] === true) f[k] = true;
  if ([2, 3, 6].includes(raw.hideoutLiftFrom)) f.hideoutLiftFrom = raw.hideoutLiftFrom;
  const induction = readInduction(raw.induction);
  if (induction) f.induction = induction;
  if (['helix', 'dome'].includes(raw.moonFossil)) f.moonFossil = raw.moonFossil;
  if (Number.isFinite(raw.bond)) f.bond = Math.max(0, Math.min(255, Math.floor(raw.bond)));
  const ids = new Set(sites.map((s) => s.id));
  if (Array.isArray(raw.discoveries))
    f.discoveries = [...new Set(raw.discoveries.filter((x) => ids.has(x)))];
  return f;
}
export function studyList(g, f) {
  const legend = sites.filter((s) => s.species),
    marked = legend.filter((s) => g.flags[s.flag] || g.dex.caught.includes(s.species)).length;
  return [
    [
      copy('fieldbook.fossilTitle'),
      f.moonRevived
        ? copy('fieldbook.fossilRevived')
        : f.moonFossil
          ? copy('fieldbook.fossilCarry')
          : copy('fieldbook.fossilLook'),
      !!f.moonRevived,
    ],
    [
      copy('fieldbook.favourTitle'),
      f.amberRevived
        ? copy('fieldbook.amberRestored')
        : f.oldAmber
          ? copy('fieldbook.amberTake')
          : f.groveCleared
            ? copy('fieldbook.amberUncovered')
            : f.cut
              ? copy('fieldbook.useCut')
              : f.anneBoarded
                ? copy('fieldbook.captainWaiting')
                : f.ssTicket
                  ? copy('fieldbook.takeTicket')
                  : copy('fieldbook.visitBill'),
      !!f.amberRevived,
    ],
    [
      copy('fieldbook.towerTitle'),
      g.flags.fujiHome
        ? g.flags.flute ? copy('fieldbook.playFlute') : copy('fieldbook.fujiAtHome')
        : g.flags.towerRockets ? copy('fieldbook.fujiAtMemorial')
        : g.flags.towerSpirit || f.towerQuiet ? copy('fieldbook.southStair')
        : f.silphScope ? copy('fieldbook.takeScope')
        : hideoutHint(g),
      !!(g.flags.fujiHome && g.flags.flute),
    ],
    [
      copy('fieldbook.perchesTitle'),
      marked === 4
        ? copy('fieldbook.perchesDone')
        : copy('fieldbook.perchesProgress', { recorded: marked }),
      marked === 4,
    ],
  ];
}
export function noteDiscovery(g, f, x, z) {
  let changed = false;
  for (const s of sites)
    if (
      Math.hypot(x - s.x, z - s.z) < 6.4 &&
      !f.discoveries.includes(s.id) &&
      querySite(g, f, s).visible
    ) {
      f.discoveries.push(s.id);
      changed = true;
    }
  return changed;
}
export function pikaNote(g, f, location) {
  const p = g.party.find((m) => m.species === 'Pikachu');
  if (!p) return '';
  if (p.hp < p.maxHp / 3)
    return copy('fieldbook.pikaTired');
  if (f.bond > 174)
    return copy('fieldbook.pikaHome');
  if (g.badges.length > 3) return copy('fieldbook.pikaBadges');
  if (location === 'Viridian Forest')
    return copy('fieldbook.pikaForest');
  if (/Cinnabar|Seafoam|coast|Route 2[01]/i.test(location))
    return copy('fieldbook.pikaSea');
  if (f.bond > 111)
    return copy('fieldbook.pikaFond');
  return copy('fieldbook.pikaStep');
}
