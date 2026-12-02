// A field notebook of rests. The two gestures in each entry overlap on different beats; neither
// is tied to the walking clock. All turns are local to the skeleton and return to zero.
const notes = `
bulbasaur scent leaf
ivysaur leaf brace
venusaur chest leaf
charmander look ember
charmeleon rake ember
charizard mantle ember
squirtle tuck look
wartortle listen fan
blastoise brace vent
caterpie feel rear
metapod rock tuck
butterfree fan probe
weedle rear feel
kakuna tuck rock
beedrill probe sting
pidgey preen listen
pidgeotto mantle preen
pidgeot fan scan
rattata scent wash
raticate gnaw scent
spearow peck scan
fearow scan jab
ekans coil flick
arbok rear coil
Ickatchu listen charge
raichu balance charge
sandshrew rake tuck
sandslash brace rake
nidoranf listen scent
nidorina scent stamp
nidoqueen guard rear
nidoranm scent listen
nidorino stamp probe
nidoking brace stamp
clefairy sway listen
clefable mantle sway
vulpix wash fan
ninetales fan scent
jigglypuff chest sing
wigglytuff listen chest
zubat scan fan
golbat gape mantle
oddish leaf sway
gloom drool leaf
vileplume bloom sway
paras forage feel
parasect brace bloom
venonat feel listen
venomoth fan feel
diglett burrow look
dugtrio look burrow
meowth wash gleam
persian stretch wash
psyduck headache sigh
golduck gleam fan
mankey scratch scent
primeape brace scratch
growlithe scent pant
arcanine pant guard
poliwag balance gulp
poliwhirl knead gulp
poliwrath brace knead
abra meditate tuck
kadabra spell listen
alakazam meditate spell
machop stretch brace
machoke brace stretch
machamp guard flex
bellsprout sway probe
weepinbell gulp sway
victreebel lure gulp
tentacool drift probe
tentacruel probe drift
geodude grind flex
graveler grind stamp
golem tuck grind
ponyta stamp ember
rapidash ember scan
slowpoke lag yawn
slowbro lag glance
magnemite orbit gleam
magneton pulse orbit
farfetchd guard preen
doduo glance scan
dodrio scan glance
seel wash bob
dewgong bob fan
grimer ooze drool
muk ooze gulp
shellder tuck lick
cloyster brace tuck
gastly drift flick
haunter reach drift
gengar grin glance
onix coil grind
drowzee scent sway
hypno pendulum meditate
krabby clack feel
kingler guard clack
voltorb rock pulse
electrode grin rock
exeggcute bob glance
exeggutor sway bloom
cubone glance guard
marowak guard jab
hitmonlee stretch stamp
hitmonchan jab guard
lickitung lick gulp
koffing vent bob
weezing vent lag
rhyhorn stamp grind
rhydon brace probe
chansey cradle bob
tangela sway rake
kangaskhan cradle guard
horsea bob gulp
seadra probe fan
goldeen fan bob
seaking jab fan
staryu pulse drift
starmie spin pulse
mrmime pane glance
scyther hone mantle
jynx sway sing
electabuzz charge flex
magmar ember vent
pinsir clack brace
tauros stamp lash
magikarp flop gulp
gyarados rear gape
lapras bob sing
ditto ooze grin
eevee listen scent
vaporeon fan drift
jolteon listen shiver
flareon bloom pant
porygon latch scan
omanyte probe tuck
omastar tuck gape
kabuto forage tuck
kabutops hone scan
aerodactyl mantle gape
snorlax yawn chest
articuno preen fan
zapdos shiver mantle
moltres ember mantle
dratini coil bob
dragonair drift coil
dragonite glance mantle
mewtwo meditate glance
mew bob balance`;
export const habits = Object.fromEntries(
  notes
    .trim()
    .split('\n')
    .map((l) => {
      const [name, a, b] = l.split(' ');
      return [name, [a, b]];
    }),
);
const T = Math.PI * 2,
  cap = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v)),
  frac = (v) => v - Math.floor(v),
  wave = (u, c, w) => {
    const x = (u - c) / w;
    return Math.abs(x) < 1 ? Math.cos(0.5 * Math.PI * x) ** 2 : 0;
  };
// [joint/key, axis, angle in radians (or squash about the resting body; jaw is a blend weight)].
// * is a pair moved symmetrically; near/far pick the side the individual favours this time.
const phrases = {
  scent: [
    ['head', 'x', -0.12],
    ['earNear', 'z', 0.09],
    ['jaw', 'open', 0.11],
  ],
  leaf: [
    ['crest', 'x', 0.14],
    ['head', 'z', 0.043],
  ],
  brace: [
    ['arm*', 'x', -0.12],
    ['head', 'x', 0.065],
  ],
  chest: [
    ['breath', 'rise', 0.68],
    ['head', 'x', -0.055],
  ],
  look: [
    ['head', 'y', 0.24],
    ['earFar', 'x', -0.08],
  ],
  ember: [
    ['tail', 'y', 0.22],
    ['crest', 'z', 0.1],
    ['head', 'x', -0.055],
  ],
  rake: [
    ['armNear', 'x', -0.34],
    ['legNear', 'x', -0.055],
  ],
  mantle: [
    ['wing*', 'z', 0.22],
    ['head', 'x', -0.071],
  ],
  tuck: [
    ['head', 'x', 0.15],
    ['arm*', 'x', 0.09],
    ['body', 's', -0.023],
  ],
  listen: [
    ['earNear', 'z', 0.24],
    ['earFar', 'x', -0.13],
    ['head', 'y', 0.12],
  ],
  fan: [
    ['wing*', 'y', 0.18],
    ['tail', 'y', 0.24],
  ],
  vent: [
    ['breath', 'rise', 0.61],
    ['head', 'x', -0.14],
    ['jaw', 'open', 0.36],
  ],
  feel: [
    ['crest', 'z', 0.18],
    ['head', 'y', 0.14],
    ['armNear', 'x', -0.12],
  ],
  rear: [
    ['body', 'x', -0.045],
    ['head', 'x', -0.19],
    ['coil', 'y', 0.11],
  ],
  rock: [['body', 'z', 0.071]],
  probe: [
    ['head', 'x', 0.16],
    ['armNear', 'x', -0.23],
  ],
  sting: [
    ['tail', 'x', -0.25],
    ['arm*', 'z', 0.08],
  ],
  preen: [
    ['head', 'y', 0.53],
    ['head', 'x', 0.17],
    ['wingNear', 'z', 0.16],
  ],
  scan: [
    ['head', 'y', 0.28],
    ['crest', 'y', -0.07],
  ],
  wash: [
    ['armNear', 'x', -0.55],
    ['head', 'x', 0.21],
    ['head', 'z', 0.1],
  ],
  gnaw: [
    ['jaw', 'open', 0.35],
    ['head', 'x', 0.08],
  ],
  peck: [
    ['head', 'x', 0.36],
    ['body', 'x', 0.052],
  ],
  jab: [
    ['armNear', 'x', -0.36],
    ['head', 'x', 0.14],
  ],
  coil: [
    ['coil', 'y', 0.12],
    ['body', 'y', 0.12],
    ['tail', 'y', 0.18],
  ],
  flick: [
    ['jaw', 'open', 0.3],
    ['head', 'x', 0.09],
    ['tail', 'z', 0.12],
  ],
  charge: [
    ['cheek', 'pulse', 0.86],
    ['ear*', 'x', -0.11],
    ['arm*', 'z', 0.09],
  ],
  balance: [
    ['tail', 'z', 0.21],
    ['head', 'z', -0.07],
  ],
  stamp: [
    ['legNear', 'x', -0.12],
    ['head', 'x', 0.085],
  ],
  guard: [
    ['armNear', 'x', -0.28],
    ['head', 'y', 0.13],
  ],
  sway: [
    ['body', 'z', 0.042],
    ['head', 'z', -0.12],
  ],
  sing: [
    ['jaw', 'open', 0.53],
    ['head', 'x', -0.13],
    ['breath', 'rise', 0.4],
  ],
  drool: [
    ['jaw', 'open', 0.31],
    ['head', 'x', 0.17],
  ],
  bloom: [
    ['crest', 'x', 0.12],
    ['body', 's', 0.015],
    ['tail', 'y', 0.08],
  ],
  forage: [
    ['head', 'x', 0.22],
    ['armNear', 'x', -0.19],
  ],
  burrow: [
    ['body', 's', -0.11],
    ['head', 'z', 0.08],
  ],
  gleam: [
    ['head', 'y', -0.17],
    ['body', 'z', 0.044],
  ],
  stretch: [
    ['arm*', 'x', -0.29],
    ['head', 'x', -0.1],
    ['tail', 'x', -0.12],
  ],
  headache: [
    ['arm*', 'x', -0.25],
    ['head', 'z', 0.16],
    ['head', 'x', 0.13],
  ],
  sigh: [
    ['breath', 'rise', -0.56],
    ['head', 'x', 0.09],
  ],
  scratch: [
    ['armNear', 'x', -0.62],
    ['head', 'z', 0.13],
  ],
  pant: [
    ['jaw', 'open', 0.43],
    ['breath', 'rise', 0.45],
  ],
  gulp: [
    ['jaw', 'open', 0.58],
    ['head', 'x', -0.12],
  ],
  knead: [
    ['armNear', 'x', -0.26],
    ['armFar', 'x', 0.19],
  ],
  meditate: [
    ['head', 'x', 0.09],
    ['arm*', 'z', 0.13],
    ['lid', 'shut', 0.7],
  ],
  spell: [
    ['armNear', 'x', -0.45],
    ['head', 'y', 0.15],
  ],
  flex: [
    ['arm*', 'z', 0.23],
    ['armBack*', 'x', -0.26],
    ['breath', 'rise', 0.24],
  ],
  lure: [
    ['tail', 'x', 0.22],
    ['jaw', 'open', 0.3],
  ],
  drift: [
    ['body', 'z', 0.063],
    ['arm*', 'x', -0.11],
  ],
  grind: [
    ['head', 'y', 0.13],
    ['armNear', 'z', 0.09],
  ],
  lag: [
    ['tail', 'y', 0.29],
    ['head', 'y', -0.14],
  ],
  yawn: [
    ['jaw', 'open', 0.92],
    ['head', 'x', -0.18],
    ['lid', 'shut', 0.78],
  ],
  glance: [
    ['head', 'y', 0.23],
    ['crest', 'y', -0.17],
  ],
  orbit: [
    ['body', 'y', 0.25],
    ['crest', 'z', 0.12],
  ],
  pulse: [
    ['body', 's', 0.022],
    ['body', 'y', 0.11],
  ],
  bob: [
    ['head', 'x', 0.12],
    ['tail', 'x', -0.1],
  ],
  ooze: [
    ['body', 's', -0.07],
    ['head', 'z', 0.08],
    ['arm*', 'z', 0.18],
  ],
  lick: [
    ['jaw', 'open', 0.7],
    ['crest', 'x', 0.27],
  ],
  reach: [
    ['armNear', 'x', -0.43],
    ['head', 'z', 0.1],
  ],
  grin: [
    ['jaw', 'open', 0.5],
    ['lid', 'shut', 0.24],
  ],
  pendulum: [
    ['armNear', 'z', 0.2],
    ['head', 'y', -0.1],
  ],
  clack: [
    ['arm*', 'x', -0.25],
    ['ear*', 'z', 0.1],
    ['jaw', 'open', 0.41],
  ],
  cradle: [
    ['arm*', 'x', -0.3],
    ['head', 'x', 0.21],
    ['crest', 'y', 0.14],
  ],
  pane: [
    ['arm*', 'x', -0.37],
    ['armNear', 'z', 0.16],
  ],
  hone: [
    ['arm*', 'x', -0.37],
    ['arm*', 'z', -0.12],
  ],
  lash: [
    ['tail', 'y', 0.43],
    ['earNear', 'x', -0.08],
  ],
  flop: [
    ['body', 'z', 0.6],
    ['tail', 'y', 0.53],
    ['wing*', 'z', 0.35],
    ['jaw', 'open', 0.57],
  ],
  spin: [
    ['head', 'z', 0.37],
    ['body', 'y', 0.17],
  ],
  shiver: [
    ['crest', 'z', 0.15],
    ['ear*', 'x', 0.17],
    ['wing*', 'y', 0.15],
  ],
  latch: [
    ['head', 'y', 0.23],
    ['head', 'x', -0.12],
    ['tail', 'y', -0.11],
  ],
  gape: [
    ['jaw', 'open', 0.7],
    ['head', 'x', -0.18],
  ],
};
export function lifeRig(p, name, phase) {
  const genes = habits[name] || ['look', 'scent'],
    by = {};
  for (const [o, n] of p) (by[n] ||= []).push(o);
  const prefix = (s) => p.filter((e) => e[1].startsWith(s)).map((e) => e[0]);
  const motions = genes.map((key, i) =>
    phrases[key].map(([joint, axis, amount]) => {
      const near = joint.endsWith('Near'),
        far = joint.endsWith('Far'),
        pair = joint.endsWith('*'),
        base = joint.replace(/(Near|Far|\*)$/, '');
      let objs = [];
      if (['lid', 'jaw', 'breath', 'cheek'].includes(base)) return { signal: base, amount };
      if (near || far || pair || base === 'crest' || base === 'coil') objs = prefix(base);
      else objs = by[joint] || [];
      return { objs, axis, amount, near, far, pair, i };
    }),
  );
  let hash = 0;
  for (const c of name || '') hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return {
    motions,
    span: 5.7 + (hash % 431) / 100,
    seed: phase * 1.71 + (hash % 87) * 0.013,
    side: hash % 2 ? 1 : -1,
    breathRate: name === 'snorlax' ? 1.26 : 1.65 + (hash % 103) * 0.009,
    tail: prefix('tail'),
    ears: prefix('ear'),
    last: -1,
    turn: 0,
    lag: 0,
    lift: 0,
    pace: 0,
    lid: 0,
    jaw: 0,
    breath: 0,
    cheek: 0,
    active: false,
  };
}
/** Called after resetting the neutral pose, before floor contact. Input yaw is read, never written. */
export function restLife(R, t, amp, key, yaw) {
  R.lid = R.jaw = R.breath = R.cheek = 0;
  R.active = false;
  const dt = t - R.last;
  if (R.last >= 0 && dt > 0 && dt < 0.25) {
    const twist = Math.atan2(Math.sin(yaw - R.turn), Math.cos(yaw - R.turn)) / dt,
      k = 1 - Math.exp(-dt * 8);
    R.lag += (cap(-0.06 * twist, -0.25, 0.25) - R.lag) * k;
    R.lift += (cap(((amp - R.pace) / dt) * 0.035, -0.11, 0.11) - R.lift) * k;
  } else if (dt !== 0) {
    R.lag = R.lift = 0;
  }
  R.turn = yaw;
  R.last = t;
  R.pace = amp;
  if (!key && Math.abs(R.lag) + Math.abs(R.lift) > 0.001) {
    for (const o of R.tail) {
      o.rotation.y += R.lag;
      o.rotation.x += R.lift;
    }
    for (const o of R.ears) {
      o.rotation.y += R.lag * 0.24;
      o.rotation.x -= R.lift * 0.58;
    }
  }
  if (key || amp >= 0.35) return;
  const clock = t + R.seed * 2.19,
    slot = Math.floor(clock / R.span),
    u0 = frac(clock / R.span) * R.span,
    jitter = frac(Math.sin(slot * 2.41 + R.seed * 4.2) * 387.41),
    start = 0.35 + jitter * (R.span - 2.65),
    u = (u0 - start) / (1.02 + 0.91 * jitter);
  if (u <= 0 || u >= 1) return;
  const active = 1 - amp / 0.35,
    side = (jitter < 0.45 ? -1 : 1) * R.side;
  const w = [
    (wave(u, 0.4, 0.4) + 0.21 * wave(u, 0.78, 0.19)) * active,
    wave(u, 0.57, 0.36) * active,
  ];
  R.active = true;
  R.motions.forEach((set, i) => {
    for (const op of set) {
      const a = op.amount * w[i];
      if (op.signal) {
        R[op.signal] += a;
        continue;
      }
      for (const o of op.objs) {
        const d = o.name.endsWith('L') ? -1 : o.name.endsWith('R') ? 1 : 0;
        if ((op.near && d && d !== side) || (op.far && d && d === side)) continue;
        const s =
          d && (op.pair || op.far || op.near) && op.axis === 'z'
            ? d
            : !d && (op.axis === 'y' || op.axis === 'z')
              ? side
              : 1;
        if (op.axis === 's') o.scale.y *= 1 + a;
        else o.rotation[op.axis] += a * s;
      }
    }
  });
}
