import { sites, querySite } from './expeditions.js';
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
  const f = { bond: 90, discoveries: [] };
  if (!raw || typeof raw !== 'object') return f;
  for (const k of bools) if (raw[k] === true) f[k] = true;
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
      'Fossil restoration',
      f.moonRevived
        ? 'Specimen revived at Cinnabar Lab.'
        : f.moonFossil
          ? 'Carry your fossil to the revival station in Cinnabar’s square.'
          : 'Look for a pair of shell impressions between the arches in Mt. Moon.',
      !!f.moonRevived,
    ],
    [
      'The captain’s favour',
      f.amberRevived
        ? 'Old Amber restored as Aerodactyl.'
        : f.oldAmber
          ? 'Take Old Amber to Cinnabar’s revival station.'
          : f.groveCleared
            ? 'The museum’s amber tray is uncovered.'
            : f.cut
              ? 'Use Cut at the east wall of Pewter Museum.'
              : f.anneBoarded
                ? 'The captain is waiting at the brass wheel on the gangway.'
                : f.ssTicket
                  ? 'Take Bill’s ticket to the S.S. Anne berth in Vermilion.'
                  : 'North of Cerulean, cross Nugget Bridge and visit Bill’s cape.',
      !!f.amberRevived,
    ],
    [
      'The Lavender bell',
      f.thankedFuji
        ? 'Cubone is at peace. Mr. Fuji recorded your visit.'
        : f.towerQuiet
          ? 'Visit Mr. Fuji’s garden, southwest of the tower bell.'
          : f.silphScope
            ? 'Use the Silph Scope at the bell outside Sloppymon Tower.'
            : 'Investigate the loose Game Corner poster on Celadon’s east side.',
      !!f.thankedFuji,
    ],
    [
      'Legendary perches',
      marked === 4
        ? 'All four encounters are recorded.'
        : `${marked} of 4 recorded. Follow the Power Plant spur, Seafoam crossing and Victory Road. A fourth seal opens to a Champion.`,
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
  const p = g.party.find((m) => m.species === 'Ickatchu');
  if (!p) return '';
  if (p.hp < p.maxHp / 3)
    return 'Ickatchu leans against your boot. A stop at the Sloppymon Center would do you both good.';
  if (f.bond > 174)
    return 'Ickatchu taps your hand with its paw and rests its forehead against yours. It knows it’s home, even this far from Pallet.';
  if (g.badges.length > 3) return 'Ickatchu looks up at your badge case, then beams at you.';
  if (location === 'Viridian Forest')
    return 'Ickatchu freezes. One ear follows the sound of wings overhead; the other stays pointed at you.';
  if (/Cinnabar|Seafoam|coast|Route 2[01]/i.test(location))
    return 'Sea spray catches on Ickatchu’s whiskers. It blinks, shakes itself dry, and points at the waves.';
  if (f.bond > 111)
    return 'Ickatchu circles you once and offers a paw. Its red cheeks give a soft, contented crackle.';
  return 'Ickatchu’s ears tilt toward you. It gives a bright “pika!” and falls into step at your side.';
}
