import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { buildings, people, props, towns, townLore, placeAt } from '../../src/atlas.js';
import { floorsOf, interiorFor, trainersIn } from '../../src/interiors.js';
import { sites, expeditionRoom } from '../../src/expeditions.js';
import { GYMS, LEGENDARIES, registerTrainer } from '../../src/core/content.js';
import { createGame, interact } from '../../src/core/game.js';
import { register } from '../../src/ui/register.js';
import { trailQuestions } from '../../src/trail-survey.js';
import { scanSources } from './sources.js';
import { addFixtures } from './fixtures.js';

export const root = fileURLToPath(new URL('../../', import.meta.url)).replace(/\/$/, '');
export const lockPath = root + '/docs/dialogue/inventory.tsv';
export const hash = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
const slug = (s) =>
  String(s)
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .replace(/♀/g, '-f')
    .replace(/♂/g, '-m')
    .toLowerCase()
    .replace(/[^0-9a-z]+/g, '-')
    .replace(/^-|-$/g, '');
const byCode = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const anchor = (x, z) => `(${Number(x.toFixed(3))}, ${Number(z.toFixed(3))})`;
function unique(set, base) {
  const n = (set.get(base) || 0) + 1;
  set.set(base, n);
  return base + (n > 1 ? `~${n}` : '');
}
export function buildInventory() {
  const m = new Map(),
    holders = new Map(),
    stats = {
      outdoorPeople: people.length,
      signs: 0,
      buildings: buildings.length,
      expeditionRooms: 0,
      floors: 0,
      cast: 0,
      spots: 0,
      dormantAfter: 0,
      fieldSites: sites.length,
    };
  function add(id, kind, form, speaker, context, source, text) {
    if (m.has(id)) throw Error('Duplicate inventory ID: ' + id);
    if (![id, kind, form, speaker, context, source, text].every((s) => typeof s === 'string'))
      throw Error('Invalid entry: ' + id);
    m.set(id, { id, kind, form, speaker, context, source, text, digest: hash(text) });
  }
  const src = scanSources(root, add),
    locate = src.locate;
  function link(pre, id, actor, ctx, where) {
    add(`${pre}/dispatch`, 'system', 'binding', actor, `${ctx} · service ${id}`, where, id);
    if (!holders.has(id)) holders.set(id, new Map());
    holders.get(id).set(pre, actor);
  }
  function utter(id, actor, ctx, text, where, kind = 'narrative', form = 'line') {
    if (typeof text !== 'string' || !text) throw Error(`Missing body: ${id}`);
    add(id, kind, form, actor, ctx, locate(text, where), text);
  }
  function challenge(pre, c, ctx, where) {
    const g = createGame();
    g.flags.dex = true;
    const r = interact(g, c.id);
    if (!r.started) throw Error('Registered challenge did not start: ' + c.id);
    utter(
      pre + '/intro',
      'Battle narrator',
      ctx + ' · ' + c.name + ' speaks before the system announces the first send-out',
      [c.text, r.text].filter(Boolean).join(' '),
      'src/main.js#challenge',
      'narrative',
      'sample',
    );
    utter(
      pre + '/before',
      c.name,
      ctx + ' · opening words inside the battle intro',
      c.text,
      where,
      'narrative',
      'fragment',
    );
  }
  for (const c of src.cuts)
    add(
      `opening/${String(c.i).padStart(2, '0')}`,
      c.speaker === 'Field notes' ? 'fan' : 'narrative',
      'line',
      c.speaker,
      `Northern grass intervention or title preview · ${c.context}`,
      c.source,
      c.line,
    );
  // Mirror startup registration (not every authored floor is registered by this candidate).
  for (const p of people) if (p.team) registerTrainer(p);
  for (const b of buildings) for (const t of trainersIn(b)) registerTrainer(t);
  for (const p of people) {
    const id = 'out/' + p.id,
      ctx = `${placeAt(p.x, p.z).name} ${anchor(p.x, p.z)}`,
      loc = 'src/atlas.js#people';
    if (p.team) {
      challenge(id, p, ctx, loc);
      utter(id + '/after', p.name, ctx + ' · talk after winning', p.after || p.text, loc);
    } else if (p.text)
      utter(
        id + '/talk',
        p.name,
        ctx + (p.species ? ' · inspect SloppyMon' : ' · talk'),
        p.text,
        loc,
      );
    else link(id, p.id, p.name, ctx, loc);
  }
  const signKeys = new Map();
  for (const p of props.filter((v) => v.kind === 'sign')) {
    stats.signs++;
    const place = placeAt(p.x, p.z),
      actor = p.label || 'Trail sign',
      t = towns.find((t) => t.name === p.label),
      pre = unique(signKeys, `sign/${slug(place.id)}/${slug(actor)}`);
    const ctx = `${place.name} ${anchor(p.x, p.z)} · read sign`;
    if (p.text || t) utter(pre, actor, ctx, p.text || townLore[t.id], 'src/atlas.js#townLore');
    else {
      const body = src.signBodies.get(p.label) ?? src.signBodies.get('*');
      if (!body) throw Error(`Sign fallback not mapped: ${actor}`);
      utter(pre, actor, ctx + ' · fallback', body, 'src/main.js#talk');
    }
  }
  const cave = expeditionRoom({ flags: { champion: true }, dex: { caught: [] } }, 'cerulean-cave');
  if (!cave) throw Error('Expected the postgame expedition doorway.');
  stats.expeditionRooms++;
  for (const b of [...buildings, cave])
    for (let f = 1; f <= floorsOf(b); f++) {
      stats.floors++;
      const r = interiorFor(b, f),
        base = `room/${b.id}/${f}`,
        ctx = `${b.label} · floor ${f}`,
        where = 'src/interiors.js#interiorFor';
      const kind = b.id === cave.id ? 'fan' : 'narrative';
      if (r.npc) {
        const actor = src.nouns[b.service] || GYMS.find((g) => g.id === b.service)?.name || b.label;
        if (b.id === 'tower' && f === 1)
          add(base + '/host/dispatch', 'system', 'binding', 'Channeler', ctx + ' · lobby attendant', 'src/lavender.js#act', 'lavender/lobby-channeler');
        else if (b.id === 'lavender-home')
          add(base + '/host/dispatch', 'system', 'binding', 'Volunteer', ctx + ' · pre/post rescue', 'src/lavender.js#bindLavender', 'lavender/volunteer');
        else if (b.service) link(base + '/host', b.service, actor, ctx, where);
        else
          utter(
            base + '/host/talk',
            actor,
            ctx + ' · talk to resident (caption may be the building)',
            b.text || townLore[b.town],
            where,
            kind,
          );
      }
      const keys = new Map();
      for (const c of r.cast) {
        stats.cast++;
        const pre = unique(keys, base + '/cast/' + (c.id || slug(c.name))),
          at = ctx + ' ' + anchor(c.x, c.z);
        if (c.castOnly) {
          add(pre + '/appearance', kind, 'binding', c.name, at + ' · silent visual cast, no independent talk action', where, c.castPerson || c.role);
          continue;
        }
        if (b.id === 'game-corner' && (c.hideoutFight || c.id === 'hideout:guard')) {
          const id = c.hideoutFight || 'corner-poster-rocket';
          add(pre + '/dispatch', 'system', 'binding', c.name, at + ' · guarded Celadon encounter', 'src/hideout.js#bindHideout', id);
          if (c.text) utter(pre + '/unused', c.name, at + ' · hideout handler takes priority', c.text, where, kind, 'dormant');
          continue;
        }
        if(b.id==='tower' && f===2 && c.castPerson==='blue') {
          add(pre+'/dispatch','system','binding','Blue',at+' · rival on approach or talk', 'src/lavender.js#bindLavender','blue-tower');
          continue;
        }
        if ((b.id === 'lavender-home' && c.role === 'fuji') ||
            (b.id === 'tower' && f === 7 && ['fuji','jessie','james'].includes(c.role))) {
          add(pre + '/dispatch', 'system', 'binding', c.name, at + ' · stage-filtered cast', 'src/lavender.js#bindLavender',
            c.role !== 'fuji' ? 'tower-rockets' : b.id === 'tower' ? 'lavender/summit-escort' : 'lavender/home-fuji');
          // Data fallback exists but Lavender's runtime action wins. It is not a delivered quote.
          if (c.text) utter(pre + '/unused', c.name, at + ' · Lavender action takes priority', c.text, where, kind, 'dormant');
          continue;
        }
        if (c.encounter) {
          link(pre, c.encounter, c.name, at + ' · visible before settlement', where);
          if (c.text)
            utter(
              pre + '/unused',
              c.name,
              at + ' · encounter takes priority',
              c.text,
              where,
              kind,
              'dormant',
            );
          continue;
        }
        if (c.team) challenge(pre, c, at, where);
        else
          utter(
            pre + '/talk',
            c.name,
            at + (c.species ? ' · inspect SloppyMon' : ' · talk'),
            c.text,
            where,
            kind,
          );
        if (c.after) {
          if (!c.team) stats.dormantAfter++;
          utter(
            pre + '/after',
            c.name,
            at + (c.team ? ' · talk after winning' : ' · unregistered trainer: no post-win path'),
            c.after,
            where,
            kind,
            c.team ? 'line' : 'dormant',
          );
        }
      }
      for (const s of r.spots) {
        stats.spots++;
        const actor = s.name || b.label,
          pre = unique(keys, base + '/spot/' + slug(actor)),
          at = ctx + ' ' + anchor(s.x, s.z) + ' · ' + s.prompt;
        if (s.action)
          add(
            pre + '/action',
            'system',
            'binding',
            actor,
            at,
            where,
            JSON.stringify([s.action, s.floor ?? null, s.destination ?? null, s.prompt]),
          );
        else utter(pre + '/read', actor, at, s.text, where, kind);
      }
    }
  for (const g of GYMS)
    utter(
      'objective/' + g.id,
      g.name + ' (about, not speaker)',
      'Objective journal · gym hint',
      g.hint,
      'src/core/content.js#GYMS',
      'system',
      'fragment',
    );
  for (const [id, s] of Object.entries(LEGENDARIES))
    utter(
      'legend/' + id,
      'Battle narrator',
      'Core encounter preface · ' + s.species,
      s.intro,
      'src/core/content.js#sites',
      'fan',
      'fragment',
    );
  for (const s of sites)
    for (const k of ['hint', 'sign', 'call'])
      if (s[k])
        utter(
          `site/${s.id}/${k}`,
          s.name,
          s.area + ' · ' + k,
          s[k],
          'src/expeditions.js#sites',
          'fan',
          'fragment',
        );
  for (const [k, s] of Object.entries(trailQuestions))
    for (const prop of ['title', 'verb', 'hint'])
      utter(
        `survey/${k}/${prop}`,
        'Wildlife notebook',
        `Trainer Card · ${k} · ${prop}`,
        s[prop],
        'src/trail-survey.js#trailQuestions',
        'fan',
        'fragment',
      );
  for (const e of register)
    add(
      `dex/${String(e.id).padStart(3, '0')}`,
      'fan',
      'line',
      'Sloppydex',
      `${e.name} · newly authored species observation`,
      'src/ui/register.js#rows',
      e.description,
    );
  addFixtures(add, src, holders);
  return { rows: [...m.values()].sort((a, b) => byCode(a.id, b.id)), stats };
}
const cols = ['id', 'kind', 'form', 'speaker', 'context', 'source', 'digest'];
const escapeCell = (s) =>
  s
    .replaceAll('\\', '\\\\')
    .replaceAll('\t', '\\t')
    .replaceAll('\r', '\\r')
    .replaceAll('\n', '\\n');
export const tsv = (rows) =>
  cols.join('\t') +
  '\n' +
  rows.map((r) => cols.map((k) => escapeCell(r[k])).join('\t')).join('\n') +
  '\n';
export function differences(previous, current) {
  // A line-only move still resolves to the same source. Keep captured locations useful in a
  // refreshed export without making unrelated geometry edits change audit status.
  function index(t) {
    const map = new Map();
    for (const s of t.trimEnd().split('\n').slice(1)) {
      const c = s.split('\t');
      if (c.length !== cols.length || map.has(c[0]))
        throw Error('Malformed or duplicate inventory row.');
      c[5] = c[5].replace(/:\d+(?=;|$)/g, '');
      map.set(c[0], c.join('\t'));
    }
    return map;
  }
  if (![previous, current].every((t) => t.startsWith(cols.join('\t') + '\n')))
    throw Error('Unexpected inventory header.');
  const a = index(previous),
    b = index(current),
    result = [];
  for (const [id, v] of b)
    if (!a.has(id)) result.push('ADDED ' + id);
    else if (a.get(id) !== v) result.push('CHANGED ' + id);
  for (const id of a.keys()) if (!b.has(id)) result.push('REMOVED ' + id);
  return result;
}
