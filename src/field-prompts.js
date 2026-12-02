// What can Red interact with? Static anchors are filed into every grid square their reach
// overlaps, in author order. Narrow-phase checks, priorities, plot flags and living actors stay live.
const empty = Object.freeze({ people: [], buildings: [], sites: [], signs: [], ferries: [] });
const cell = (v) => Math.floor(v / 8);

// The button tells the player what E will do. Between drawing it and the press a resident
// can move ahead of a trainer, or a target can leave range. Never spend that press on a
// different action. Author order breaks ties just as it did in the stable distance sort.
export function pickFieldPrompt(candidates, offered) {
  let closest = null,
    confirmed = null;
  for (const c of candidates) {
    if (!closest || c.d < closest.d) closest = c;
    if (offered && c.kind === offered.kind && c.v === offered.v && c.prompt === offered.prompt)
      confirmed = c;
  }
  return { shown: confirmed || closest, confirmed };
}
export function indexFieldPrompts(people, buildings, sites, props, ferries) {
  const grid = new Map();
  const add = (kind, item, x, z, r) => {
    for (let i = cell(x - r); i <= cell(x + r); i++) {
      let ys = grid.get(i);
      if (!ys) grid.set(i, (ys = new Map()));
      for (let j = cell(z - r); j <= cell(z + r); j++) {
        let bin = ys.get(j);
        if (!bin)
          ys.set(j, (bin = { people: [], buildings: [], sites: [], signs: [], ferries: [] }));
        bin[kind].push(item);
      }
    }
  };
  for (const p of people) add('people', p, p.x, p.z, p.species && !p.sleepFlag ? 4.2 : 2.8);
  for (const b of buildings) add('buildings', b, b.door.x, b.door.z, 2.28);
  for (const s of sites) add('sites', s, s.x, s.z, 2.35);
  for (const s of props) if (s.kind === 'sign') add('signs', s, s.x, s.z, 1.65);
  for (const f of ferries) add('ferries', f, f.x, f.z, 2.35);
  return (x, z) => grid.get(cell(x))?.get(cell(z)) || empty;
}
