// Functional anatomical variations. Slots and cups dilate differently from hinged jaws; omit
// a mouth rather than giving a star core, a magnet, a cocoon or a covered face a human smile.
import { Float32BufferAttribute, Box3, Vector3 } from 'three';
import { SURF } from '../../render/surfaces.js';
const table = () => Object.create(null),
  seam = table(),
  nose = table(),
  scales = table(),
  maw = table();
const add = (map, names, rule) => {
  for (const s of names.split(' ')) map[s] = rule;
};
add(seam, 'rattata raticate', [0.52, -0.46, 0.07]);
add(seam, 'mankey primeape', [0.3, -0.31, 0.034]);
add(seam, 'sandshrew sandslash', [0.47, -0.42, 0.07]);
add(seam, 'drowzee hypno', [0.41, -0.57, 0.06]);
add(seam, 'tauros', [0.52, -0.46, 0.06]);
add(seam, 'mew', [0.35, -0.39, 0.055]);
add(seam, 'dratini dragonair', [0.46, -0.39, 0.055]);
add(seam, 'kabutops', [0.49, -0.43, 0.06]);
add(seam, 'butterfree venomoth beedrill venonat weedle', [0.22, -0.55, 0.028]);
add(seam, 'paras parasect', [0.32, -0.47, 0.033]);
add(seam, 'cubone marowak', [0.61, -0.57, 0.055]);
// Nares sit on the snout or beak, not on an arbitrary bounding box. Birds' paired slit nares
// are placed by their separate bill builder; the aquatic tube-mouth and the insects have none here.
add(
  nose,
  'rattata raticate sandshrew sandslash eevee vaporeon jolteon flareon meowth persian vulpix ninetales growlithe arcanine',
  [0.095, -0.11],
);
add(
  nose,
  'bulbasaur ivysaur venusaur nidoranm nidoranf nidorino nidorina nidoking nidoqueen',
  [0.13, -0.085],
);
add(nose, 'charmander', [0.11, -0.1]);
add(nose, 'charmeleon', [0.11, -0.06]);
add(nose, 'squirtle wartortle', [0.1, -0.12]);
add(nose, 'charizard', [0.3, 0.42]);
add(nose, 'blastoise', [0.2, 0.3]);
add(nose, 'dragonite', [0.2, 0.22]);
add(nose, 'slowpoke slowbro', [0.1, 0]);
add(nose, 'ponyta rapidash', [0.5, 0.2]);
add(nose, 'tauros snorlax kangaskhan lickitung', [0.15, -0.04]);
add(
  nose,
  'dratini dragonair rhyhorn rhydon cubone marowak machop machoke machamp mewtwo mew',
  [0.115, -0.105],
);
add(
  scales,
  'charmander charmeleon charizard squirtle wartortle blastoise dratini dragonair dragonite aerodactyl',
  [0.85, 0.3, 0.115, 'scales'],
);
add(scales, 'sandshrew sandslash nidoqueen nidoking rhyhorn rhydon kangaskhan', [
  1.0,
  0.32,
  0.15,
  'horn',
]);
add(scales, 'horsea seadra goldeen seaking magikarp gyarados', [1.05, 0.25, 0.14, 'scales']);
const open = (names, style, colors, amount = 1) =>
  add(maw, names, { style, colors: new Set(colors.split(' ').map((c) => '#' + c)), amount });
open('zubat golbat', 'throat', '3a2430 8c3a55 d98297', 0.76);
open('koffing weezing', 'throat', '6d4560 c8748c', 0.78);
open('gastly haunter gengar', 'grin', '8a3556 8f7d8d 31272f', 0.58);
open('grimer muk', 'throat', '4f3a55 9d8aa3', 0.7);
open('bellsprout weepinbell', 'round', '7c3048 55202f 705057', 1.2);
open('victreebel', 'cup', '7c3048 55202f', 1.15);
open('poliwag', 'round', 'ee9a9a c9707a');
open('gloom', 'throat', '8f4a52');
open('electrode', 'grin', '31272f', 0.48);
open('jynx', 'round', 'ee7fa8 e8689a');
open('pinsir', 'slot', '2e2628', 1.45);
open('magikarp', 'round', '78595a dfb397 cc9b83');
open('goldeen seaking', 'round', 'f0949c 8f4a58');
open('gyarados', 'throat', '8c3a4e 55202f d9778a');
open('horsea seadra', 'round', '3f7fb4');
open('omastar', 'throat', '4f3a48 e9dcb8');
open('lickitung', 'throat', 'a8505f', 0.57);
open('shellder', 'throat', 'ee6f7c', 0.62);
open('exeggcute', 'grin', 'b98a88', 0.4);
export const sealedMouth = (name) => seam[name],
  naresOf = (name) => nose[name],
  scutesOf = (name) => scales[name];
export const existingMouth = (name, joint) => (/^(head|crest)/.test(joint) ? maw[name] : null);
const unit = (x) => Math.max(0, Math.min(1, x)),
  soft = (x) => ((x = unit(x)), x * x * (3 - 2 * x));
/** The lips, lining and local cheek share a deformation field anchored on the authored pigments
 * of the original gape. The corner, brow and back of the skull are excluded continuously. */
export function animateGape(geo, mouth, box) {
  if (!mouth || box.isEmpty() || geo.morphAttributes.position?.some((a) => a.name === 'jaw'))
    return;
  const c = box.getCenter(new Vector3()),
    dim = box.getSize(new Vector3()),
    w = Math.max(dim.x * 0.64, 0.008),
    h = Math.max(dim.y * 0.66, 0.22 * w),
    p = geo.attributes.position,
    delta = new Float32Array(3 * p.count),
    style = mouth.style;
  for (let i = 0; i < p.count; i++) {
    if (geo.attributes.surf.getX(i) === SURF.eye) continue;
    const x = p.getX(i) - c.x,
      y = p.getY(i) - c.y,
      z = p.getZ(i) - c.z,
      front =
        style === 'cup' ? soft((y + h * 0.85) / (0.75 * h)) : soft((z + w * 0.55) / (0.47 * w)),
      mask =
        front *
        soft(1.35 - Math.abs(x) / (w * 1.4)) *
        soft(1.7 - Math.abs(style === 'cup' ? z : y) / (style === 'cup' ? w : h * 1.5)) *
        mouth.amount;
    if (!mask) continue;
    const at = i * 3;
    if (style === 'slot') {
      delta[at] = x * 0.5 * mask;
      continue;
    }
    if (style === 'cup') {
      delta[at] = x * 0.28 * mask;
      delta[at + 2] = z * 0.27 * mask;
      continue;
    }
    delta[at] = x * (style === 'round' ? 0.36 : 0.11) * mask;
    delta[at + 1] =
      (style === 'round'
        ? h * 0.46 * Math.tanh(y / (h * 0.7))
        : -(style === 'grin' ? 0.48 : 0.72) * h * soft(0.65 - y / h)) * mask;
    delta[at + 2] = -0.1 * w * mask * (1 - unit(Math.abs(x) / w));
  }
  target(geo, 'jaw', delta);
}
function target(geo, name, d) {
  const a = new Float32BufferAttribute(d, 3);
  a.name = name;
  (geo.morphAttributes.position ||= []).push(a);
  geo.morphTargetsRelative = true;
}
/** A flexed knee/hock or elbow presents a tendon and changes the muscle belly during swing.
 * The shape dies out at hip and digits: it never moves the measured contacts or adds a draw. */
export function limbTissue(geo, name, gait, joint) {
  if (!/^(leg|arm)/.test(joint) || /^(hover|fly|still)$/.test(gait)) return;
  const p = geo.attributes.position,
    n = geo.attributes.normal,
    s = geo.attributes.surf,
    b = new Box3().setFromBufferAttribute(p),
    height = b.max.y - b.min.y,
    span = b.max.z - b.min.z;
  if (height < 0.035 || height < span * 0.49) return;
  const fore = /^(legF|arm)/.test(joint),
    quad = gait === 'quad',
    knee = fore ? 0.54 : 0.58,
    d = new Float32Array(p.count * 3);
  let changed = false;
  for (let i = 0; i < p.count; i++) {
    const k = s.getX(i);
    if (![SURF.skin, SURF.fur, SURF.scales, SURF.horn, SURF.feathers].includes(k)) continue;
    const u = (b.max.y - p.getY(i)) / height,
      at = i * 3,
      bend = Math.exp(-((u - knee) ** 2) / 0.03) * Math.sin(Math.PI * unit((u - 0.15) / 0.72)) ** 2,
      muscle = Math.exp(-((u - 0.37) ** 2) / 0.02) * Math.sin(Math.PI * u) ** 2;
    const dir = gait === 'crawl' ? 0.45 : quad && fore ? -0.85 : 1;
    d[at] = n.getX(i) * muscle * height * 0.017;
    d[at + 1] = muscle * height * 0.012;
    d[at + 2] = height * (bend * 0.105 * dir + n.getZ(i) * muscle * 0.022);
    changed ||= Math.abs(d[at + 2]) > 0.0001;
  }
  if (changed) target(geo, 'flex', d);
}
const oneBody = new Set(
  'mankey primeape venonat jigglypuff wigglytuff clefairy clefable chansey zubat golbat poliwag poliwhirl poliwrath koffing weezing hitmonlee gloom oddish vileplume'.split(
    ' ',
  ),
);
/** Ribs expand laterally at the chest instead of stretch-scaling feet, eggs, metal or rocks. */
export function respiration(geo, name, joint) {
  const cheek = (name === 'Ickatchu' || name === 'raichu') && joint === 'head',
    ribs = joint === (oneBody.has(name) ? 'head' : 'body');
  if (!ribs && !cheek) return;
  const { position: p, normal: n, surf: s } = geo.attributes,
    b = new Box3().setFromBufferAttribute(p),
    H = b.max.y - b.min.y,
    D = b.max.z - b.min.z;
  if (H < 0.016) return;
  const chest = new Float32Array(p.count * 3),
    pouch = cheek ? new Float32Array(p.count * 3) : null;
  let breathe = false;
  for (let i = 0; i < p.count; i++) {
    const kind = s.getX(i),
      k = i * 3;
    if (cheek && kind === SURF.fur) {
      const amount = soft((0.0044 - s.getY(i)) / 0.0025) * H * 0.019;
      pouch[k] = n.getX(i) * amount;
      pouch[k + 1] = n.getY(i) * amount;
      pouch[k + 2] = n.getZ(i) * amount;
    }
    if (
      !ribs ||
      !(
        kind === SURF.fur ||
        kind === SURF.skin ||
        kind === SURF.scales ||
        kind === SURF.feathers ||
        kind === SURF.slime
      )
    )
      continue;
    const y = (p.getY(i) - b.min.y) / H,
      z = (p.getZ(i) - b.min.z) / (D || 1),
      rib =
        Math.sin(Math.PI * y) ** 2 * (0.62 + 0.38 * z) * H * (name === 'snorlax' ? 0.051 : 0.022);
    chest[k] = n.getX(i) * rib;
    chest[k + 1] = rib * 0.16;
    chest[k + 2] = n.getZ(i) * rib * 0.82;
    breathe ||= rib > 1e-6;
  }
  if (breathe) target(geo, 'breath', chest);
  if (cheek) target(geo, 'cheek', pouch);
}
