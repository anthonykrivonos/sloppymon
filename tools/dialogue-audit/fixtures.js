// These call public game functions on disposable, deterministic states. They are source-level
// examples of deliveries, NOT a gameplay replay or a reference script. Never touch a save.
import {
  createGame,
  createMonster,
  INTERACTION_IDS,
  interact,
  battleAction,
} from '../../src/core/game.js';
import { BADGES, GYMS, LEAGUE, TRAINERS, LEGENDARIES } from '../../src/core/content.js';
import { sites, querySite, useSite } from '../../src/expeditions.js';
import { bindLavender, fieldFlute, homeGift } from '../../src/lavender.js';
import { bindHideout } from '../../src/hideout.js';
import { sleepers } from '../../src/core/lavender-sites.js';
import { fieldBook, studyList, pikaNote } from '../../src/fieldbook.js';
import { script } from '../../src/turn.js';
import { keyItems } from '../../src/ui/roster.js';
import { pageBody } from '../../src/ui/pages.js';

const fresh = ({ flags = {}, badges = 0, level, full, caught = [] } = {}) => {
  const g = createGame();
  Object.assign(g.flags, flags);
  g.badges = BADGES.slice(0, badges);
  if (level) g.party[0] = createMonster('Pikachu', level);
  if (full) while (g.party.length < 6) g.party.push(createMonster('Pidgey', 5));
  g.dex.caught.push(...caught);
  return g;
};
const dex = { flags: { dex: true } },
  champ = { flags: { dex: true, champion: true }, badges: 8 };
const safe = (s) => typeof s === 'string' && s.length > 0;
export function addFixtures(add, sources, serviceHolders) {
  const { locate } = sources;
  for (const id of INTERACTION_IDS) {
    // A service can have several captions (Jessie in the field and Team Rocket in Silph).
    // Each caption is a separate row; a battle intro belongs to the narrator, not the donor.
    const cases = { fresh: {}, registered: dex };
    if (id === 'oak')
      Object.assign(cases, {
        parcel: { flags: { parcel: true } },
        champion: champ,
        'other-fossil': {
          flags: { dex: true, champion: true, mew: true },
          badges: 8,
          caught: ['Mew', 'Omanyte'],
        },
      });
    if (id === 'mart') cases['parcel-held'] = { flags: { parcel: true } };
    for (const [donor, flag] of [
      ['gift-bulbasaur', 'giftBulbasaur'],
      ['gift-charmander', 'giftCharmander'],
      ['gift-squirtle', 'giftSquirtle'],
    ])
      if (id === donor)
        Object.assign(cases, {
          'level-seven': { ...dex, level: 7 },
          'three-badges': { ...dex, badges: 3 },
          'full-party': { ...dex, badges: 3, full: true },
          repeat: { flags: { dex: true, [flag]: true } },
        });
    if (id === 'snorlax')
      Object.assign(cases, {
        flute: { flags: { dex: true, flute: true } },
        cleared: { flags: { dex: true, snorlax: true } },
      });
    if (TRAINERS[id]?.flag) cases['rematch'] = { flags: { dex: true, [TRAINERS[id].flag]: true } };
    if (id === 'league') {
      for (const [i, t] of LEAGUE.entries())
        cases[t.id] = { flags: { dex: true, leagueStep: i }, badges: 8 };
      cases.inducted = champ;
    }
    if (GYMS.some((t) => t.id === id)) {
      const i = GYMS.findIndex((t) => t.id === id);
      cases['next-in-order'] = { ...dex, badges: i };
      cases['won'] = { ...dex, badges: i + 1 };
    }
    if (LEGENDARIES[id])
      Object.assign(cases, {
        champion: champ,
        settled: { flags: { dex: true, [LEGENDARIES[id].flag]: true } },
      });
    for (const [condition, opts] of Object.entries(cases)) {
      const g = fresh(opts),
        r = interact(g, id);
      if (!safe(r.text)) throw Error(`No service payload: ${id}/${condition}`);
      const form = r.shop || r.dayCare || (id === 'center' && r.healed) ? 'panel' : 'sample'; // main opens a panel instead of speaking returned text.
      const holders =
        serviceHolders.get(id) || new Map([['no-direct-host', 'No directly placed host']]);
      for (const [key, actor] of holders) {
        const speaker = r.started ? 'Battle narrator' : actor;
        add(
          `service/${id}/${condition}/${key}`,
          r.started || form === 'panel'
            ? 'system'
            : /legendary|champion|other-fossil/.test(id + ' ' + condition)
              ? 'fan'
              : 'narrative',
          key === 'no-direct-host' ? 'indirect' : form,
          speaker,
          `${id} · ${condition} · ${key}${r.started ? ' · battle intro' : form === 'panel' ? ' · panel opens, text not spoken' : ''}`,
          locate(
            r.text,
            r.started ? 'src/core/battle.js#startBattle' : 'src/core/game.js#interact',
          ),
          r.text,
        );
      }
    }
  }
  for (const s of sites) {
    const id = s.id,
      combos = { first: [{}, {}] };
    const f = (k, field, opts = dex) => {
      combos[k] = [opts, field];
    };
    if (id.startsWith('fossil-')) f('other-already-chosen', { moonFossil: 'helix' });
    if (id === 'museum-grove') {
      f('has-cut', { cut: true });
      f('path-open', { groveCleared: true });
      f('amber-collected', { groveCleared: true, oldAmber: true });
    }
    if (id === 'old-amber') {
      f('open-tray', { groveCleared: true });
      f('has-amber', { groveCleared: true, oldAmber: true });
      f('revived', { groveCleared: true, oldAmber: true, amberRevived: true });
    }
    if (id === 'cinnabar-lab') {
      f('unregistered', { moonFossil: 'helix' }, {});
      f('helix', { moonFossil: 'helix' });
      f('dome', { moonFossil: 'dome' });
      f('amber', { oldAmber: true });
      f('full-party-two-samples', { moonFossil: 'dome', oldAmber: true }, { ...dex, full: true });
      f('revived-shell', { moonFossil: 'helix', moonRevived: true });
      f('revived-amber', { oldAmber: true, amberRevived: true });
      f('both-revived', { moonRevived: true, amberRevived: true });
    }
    if (id === 'ss-ticket') {
      f('ticket', { ssTicket: true });
      f('boarded', { ssTicket: true, anneBoarded: true });
    }
    if (id === 'ss-anne-berth' || id === 'ss-anne-captain') {
      f('ticket', { ssTicket: true });
      f('boarded', { ssTicket: true, anneBoarded: true });
      f('cut', { ssTicket: true, anneBoarded: true, cut: true });
    }
    if (id === 'silph-scope') {
      f('scope', { silphScope: true });
      f('tower-quiet', { silphScope: true, towerQuiet: true });
    }
    if (id === 'tower-bell') {
      f('scope', { silphScope: true });
      f('quiet', { towerQuiet: true });
      f('fuji-thanked', { towerQuiet: true, thankedFuji: true });
    }
    if (id === 'mr-fuji') {
      f('tower-quiet', { towerQuiet: true });
      f('already-have-flute', { towerQuiet: true }, { flags: { dex: true, flute: true } });
      f('repeat', { towerQuiet: true, thankedFuji: true });
    }
    if (s.species) {
      f('unlocked', {}, champ);
      f('settled', {}, { badges: 8, flags: { ...champ.flags, [s.flag]: true } });
    }
    for (const [condition, [opts, fields]] of Object.entries(combos)) {
      const g = fresh(opts),
        field = { ...fields },
        v = querySite(g, field, s),
        r = useSite(g, field, s, () => 0.5);
      if (v.visible)
        add(
          `field/${id}/${condition}/prompt`,
          'system',
          'prompt',
          'Interaction prompt',
          `${s.area} · ${condition}`,
          locate(v.prompt, 'src/expeditions.js#querySite'),
          v.prompt,
        );
      const form = !v.visible
        ? 'guard'
        : r.room
          ? 'transition'
          : r.encounter
            ? 'fragment'
            : 'sample';
      if (v.visible && r.encounter) {
        const start = interact(g, r.interactionId || s.id);
        if (!start.started) throw Error('Field encounter failed: ' + id);
        add(
          `field/${id}/${condition}/intro`,
          'fan',
          'sample',
          'Battle narrator',
          `${s.area} · ${condition} · combined shrine and wild intro`,
          'src/main.js#talk',
          `${r.text} ${start.text}`,
        );
      }
      add(
        `field/${id}/${condition}/result`,
        'fan',
        form,
        r.encounter ? 'Battle intro (preface)' : r.speaker || s.name,
        `${s.area} · ${condition}${form === 'guard' ? ' · hidden: direct API only' : r.room ? ' · enters room; not spoken' : r.encounter ? ' · before core encounter text' : ''}`,
        locate(r.text, 'src/expeditions.js#useSite'),
        r.text,
      );
    }
  }
  const g = fresh(dex);
  for (const [id, opts] of Object.entries({
    default: {},
    'low-hp': { hp: 1 },
    'high-bond': { bond: 175 },
    badges: { badges: 4 },
    forest: { place: 'Viridian Forest' },
    coast: { place: 'Seafoam Islands' },
    friendly: { bond: 112 },
  })) {
    const gs = fresh({ ...dex, badges: opts.badges || 0 });
    if (opts.hp) gs.party[0].hp = opts.hp;
    const text = pikaNote(gs, { bond: opts.bond || 90 }, opts.place || 'Pallet Town');
    add(
      `buddy/${id}`,
      'fan',
      'sample',
      'Pikachu',
      `Inspect partner · ${id} · observational prose, not spoken words`,
      locate(text, 'src/fieldbook.js#pikaNote'),
      text,
    );
  }
  const journal = [
    {},
    { moonFossil: 'helix' },
    { moonRevived: true },
    { ssTicket: true },
    { anneBoarded: true },
    { cut: true },
    { groveCleared: true },
    { oldAmber: true },
    { amberRevived: true },
    { silphScope: true },
    { towerQuiet: true },
    { thankedFuji: true },
  ];
  journal.forEach((f) => {
    for (const [i, [title, text]] of studyList(g, { ...fieldBook(), ...f }).entries()) {
      const flag = Object.keys(f)[0] || 'fresh';
      if (flag !== 'fresh' && text === studyList(g, fieldBook())[i][1]) continue;
      add(
        `journal/${i + 1}/${flag}`,
        'fan',
        'sample',
        'Field journal',
        `${title} · ${flag}`,
        locate(text, 'src/fieldbook.js#studyList'),
        text,
      );
    }
  });
  const gg = fresh(champ);
  for (const s of sites.filter((s) => s.species)) gg.flags[s.flag] = true;
  const [title, text] = studyList(gg, fieldBook()).at(-1);
  add(
    'journal/4/completed',
    'fan',
    'sample',
    'Field journal',
    title + ' · all four marked',
    locate(text, 'src/fieldbook.js#studyList'),
    text,
  );
  // These menu prompts *are* delivered dialogue/in-world editorial text despite bypassing dialog().
  // Consume the production HTML of these two small, known text nodes, not a duplicate list of English.
  for (const [id, page, section, selector, actor] of [
    ['shop-greeting', 'shop', '', 'pk-question', 'Mart clerk'],
    ['shop-stock', 'shop', 'stock', 'pk-question', 'Mart clerk'],
    ['daycare-greeting', 'daycare', '', 'pk-question', 'Day Care keeper'],
  ]) {
    const h = pageBody(page, fresh(dex), {}, { section }, null, null),
      t = h.match(new RegExp(`<p class="${selector}">([^<]+)</p>`))?.[1];
    if (!t) throw Error('Review menu speaker extraction: ' + id);
    add(
      'counter/' + id,
      'narrative',
      'sample',
      actor,
      `${page} panel · ${section || 'first page'}`,
      locate(t, page === 'shop' ? 'src/ui/pages.js#shop' : 'src/ui/daycare.js#dayCarePage'),
      t,
    );
  }
  for (const fossil of ['helix', 'dome'])
    for (const [id, label, t] of keyItems(
      { flags: { parcel: true, flute: true } },
      {
        field: { ssTicket: true, cut: true, silphScope: true, oldAmber: true, moonFossil: fossil },
      },
    )) {
      if (fossil === 'dome' && id !== 'fossil') continue;
      add(
        'bag/' + id + (id === 'fossil' ? '-' + fossil : ''),
        'system',
        'line',
        label,
        'Key item description',
        locate(t, 'src/ui/roster.js#keyItems'),
        t,
      );
    }
  function resultRows(label, id, result, caption) {
    const { acted, told } = script(result.beats, true);
    for (const [i, t] of result.events.entries())
      add(
        `result/${label}/${String(i + 1).padStart(2, '0')}`,
        'system',
        i < acted.length ? 'sample' : 'fragment',
        'Battle narrator',
        `${id} · ${label} · ordered event ${i + 1}${i < acted.length ? ' · acted' : ' · included in end report'}`,
        locate(t, 'src/core/battle.js#battleAction'),
        t,
      );
    add(
      `result/${label}/report`,
      'system',
      'sample',
      caption,
      `${id} · ${label} · final dialogue box`,
      locate(told, 'src/turn.js#script'),
      told,
    );
  }
  // Sample the real item controls; text on inactive scenery is not a delivered reward.
  {
    const game = fresh(dex), book = {}, loc = ['game-corner', 1]; let key;
    const h = bindHideout({ building:{id:'game-corner'}, where:()=>loc, game:()=>game, field:()=>book,
      save:()=>true, sync:()=>{}, refresh:()=>{}, dialog:(caption,text)=>
        add(`celadon/${key}`, 'system', 'line', caption, `Game Corner / Hideout · ${key}`, locate(text,'src/hideout.js#bindHideout'), text) });
    for (const [tag, floor, action, flags] of [
      ['poster/guarded',1,'hideout-switch',{}], ['poster/switch',1,'hideout-switch',{cornerGuard:true}],
      ['lift/locked',7,'floor',{}], ['key/pickup',5,'hideout-key',{keyGuard:true}],
      ['scope/pickup',6,'hideout-scope',{hideoutPair:true,hideoutBoss:true}],
    ]) { key=tag;loc[1]=floor;Object.assign(game.flags,flags);h.act('spot',{action,floor:6}); }
  }
  // The visible home donor has two actual deliveries; an outdoor hidden ID is not the giver.
  const lavender = fresh({ flags: { dex: true, towerSpirit: true, towerRockets: true, fujiHome: true } });
  for (const phase of ['first', 'repeat']) {
    const text = homeGift(lavender).text;
    add(`lavender/home-fuji/${phase}`, 'narrative', 'line', 'Mr. Fuji',
      `Volunteer SloppyMon House · after Tower rescue · ${phase}`, locate(text, 'src/lavender.js#homeGift'), text);
  }
  const where = ['lavender-home', 1]; let phase = '';
  const control = bindLavender({game: () => lavender, field: () => ({}), where: () => where,
    buildings: [{id:'lavender-home'}, {id:'tower'}],
    dialog: (speaker, text) => add(`lavender/${phase}`, 'narrative', 'line', speaker,
      `${where[0]} · ${phase}`, locate(text, 'src/lavender.js#bindLavender'), text)});
  for (const rescued of [false, true]) {
    lavender.flags.fujiHome = rescued; phase = `volunteer/${rescued ? 'returned' : 'absent'}`;
    control.act('service', {});
  }
  where[0] = 'tower'; where[1] = 7; lavender.flags.fujiHome = false;
  phase = 'summit-escort'; control.act('company', {role:'fuji'});
  where[1]=1; phase='lobby-channeler'; control.act('service',{});
  where[1]=5; phase='purified-zone';
  const wardControl=bindLavender({game:()=>lavender, field:()=>({}), where:()=>where,
    buildings:[{id:'lavender-home'},{id:'tower'}], save:()=>true,sync:()=>{},
    dialog:(speaker,text)=> add('lavender/purified-zone','system','line',speaker,'SloppyMon Tower 5F · on entering the ward',locate(text,'src/lavender.js#step'),text)});
  wardControl.step({x:1.2,z:.35},{x:1.0,z:.35},{});
  // Produce the real end-of-battle events by arranging the final hit, not a mock report.
  for (const [label, id, opts] of [
    ['rival', 'blue', dex],
    ['rocket', 'jessie', dex],
    ['badge', 'gym-pewter', dex],
    ['elite', 'league', { ...dex, badges: 8 }],
    ['champion', 'league', { flags: { dex: true, leagueStep: 4 }, badges: 8 }],
    ['blackout', 'blue', dex],
  ]) {
    const game = fresh(opts),
      start = interact(game, id);
    if (!start.started) throw Error(`No fight: ${label}`);
    game.battle.remaining = [];
    game.battle.enemy.hp = label === 'blackout' ? game.battle.enemy.maxHp : 1;
    const side = label === 'blackout' ? game.battle.enemy : game.party[0],
      other = label === 'blackout' ? game.party[0] : game.battle.enemy;
    // A deterministic damaging move. All message generation and victory/blackout dispatch are production code.
    side.moves = [{ name: 'Tackle', pp: 5, maxPp: 35 }];
    side.speed = 1000;
    side.attack = 1000;
    other.hp = 1;
    other.speed = 1;
    const result = battleAction(game, { type: 'move', index: 0 }, () => 0.01);
    if (result.outcome !== (label === 'blackout' ? 'blackout' : 'won'))
      throw Error(`Unresolved fixture ${label}`);
    resultRows(
      label,
      id,
      result,
      label === 'badge' ? 'Badge earned' : label === 'champion' ? 'Hall of Fame' : 'Battle report',
    );
  }
  for (const [label, command, expected] of [
    ['flee', { type: 'run' }, 'fled'],
    ['catch', { type: 'ball' }, 'caught'],
  ]) {
    const game = fresh({ flags: { dex: true, flute: true } });
    game.bag.balls = 1;
    Object.assign(game.player, { x: sleepers[0].x + 1.8, z: sleepers[0].z });
    fieldFlute(game);
    const r = battleAction(game, command, () => 0);
    if (r.outcome !== expected) throw Error('Unresolved encounter ending: ' + label);
    resultRows(label, 'snorlax', r, label === 'catch' ? 'Sloppydex updated' : 'Battle report');
  }
}
