import { test, expect } from 'bun:test';
import { towns, routes, buildings } from '../src/atlas.js';
import { floorsOf } from '../src/interiors.js';
import { GYMS, LEAGUE, LEGENDARIES } from '../src/core/content.js';
import {
  CUES,
  CUE_ALIASES,
  cueId,
  mapCue,
  encounterCue,
  battleCue,
  victoryCue,
  badgeCue,
  rewardCues,
  recapCue,
  onGangway,
} from '../src/music/cues.js';
import { CuePlayer } from '../src/music/player.js';
import { verifyManifest, readPcm, loadLocalPack } from '../src/music/local-pack.js';
const equal = (a, b) => expect(a).toEqual(b),
  trainer = (id) => ({ opponentId: id, trainer: 'Trainer' });
test('all 11 towns, 25 numbered routes and 6 named corridors match Yellow, independently of biome', () => {
  const exterior = {
    PALLET_TOWN: 'pallet',
    CITIES1: 'viridian pewter saffron',
    CITIES2: 'cerulean fuchsia',
    VERMILION: 'vermilion',
    CELADON: 'celadon',
    LAVENDER: 'lavender',
    CINNABAR: 'cinnabar',
    INDIGO_PLATEAU: 'indigo',
  };
  for (const [ref, ids] of Object.entries(exterior))
    for (const id of ids.split(' ')) equal(mapCue({ id }), 'MUSIC_' + ref);
  equal(towns.length, 11);
  equal(routes.length, 31);
  const groups = {
    ROUTES1: [1, 2],
    ROUTES2: [24, 25],
    ROUTES3: [3, 4, 5, 6, 7, 8, 9, 10, 16, 17, 18, 19, 20, 21, 22],
    ROUTES4: [11, 12, 13, 14, 15],
    INDIGO_PLATEAU: [23],
  };
  for (const [cue, ns] of Object.entries(groups))
    for (const n of ns) {
      const r = routes.find((r) => new RegExp('^Route ' + n + '(?:$| )').test(r.name));
      equal(mapCue({ id: r.name, biome: 'cave' }), 'MUSIC_' + cue);
    }
  for (const [id, cue] of Object.entries({
    'Viridian Forest': 'DUNGEON2',
    'Mt. Moon': 'DUNGEON3',
    'Rock Tunnel': 'DUNGEON3',
    'Power Plant': 'DUNGEON1',
    'Safari Zone': 'SAFARI_ZONE',
    'Victory Road': 'DUNGEON3',
  }))
    equal(mapCue({ id }), 'MUSIC_' + cue);
  equal(mapCue({ id: 'Route 20 · Seafoam' }, null, 1, true), 'MUSIC_SURFING');
  equal(mapCue({ id: 'unknown' }), null);
  const a = { x: 143, z: 71.5 },
    b = { x: 143, z: 77.4 };
  equal(onGangway({ anneBoarded: true }, a, a, b), true);
  equal(onGangway({}, a, a, b), false);
  equal(onGangway({ anneBoarded: true }, { x: 160, z: 75 }, a, b), false);
  equal(mapCue({ id: 'vermilion' }, null, 1, false, true), 'MUSIC_SS_ANNE');
});
test('every enterable address/floor resolves, including original map-table exceptions and compressed basements', () => {
  const exceptions = {
    CITIES1: ['cerulean-badge-house', 'day-care', 'fighting-dojo', 'museum'],
    CITIES2: [
      'safari',
      'vermilion-rod-house',
      'fuchsia-good-rod',
      'lavender-name-rater',
      'cerulean-home',
      'bike-shop',
    ],
    CELADON: ['prize-corner', 'route12-super-rod', 'celadon-mansion'],
    CINNABAR: ['pokemon-lab'],
    INDIGO_PLATEAU: ['league', 'league-center'],
    CINNABAR_MANSION: ['mansion'],
    OAKS_LAB: ['oak-lab'],
    PALLET_TOWN: ['home', 'rival-home'],
    SILPH_CO: ['silph'],
    POKEMON_TOWER: ['tower'],
    POKECENTER: ['department', 'mart-viridian', 'center-cerulean'],
  };
  for (const [cue, ids] of Object.entries(exceptions))
    for (const id of ids) {
      const b = buildings.find((b) => b.id === id);
      for (let f = 1; f <= floorsOf(b); f++) equal(mapCue(null, b, f, true), 'MUSIC_' + cue);
    }
  let floors = 0;
  for (const b of buildings)
    for (let f = 1; f <= floorsOf(b); f++) {
      ++floors;
      const id = mapCue(null, b, f, true);
      expect(CUES[id]?.loop).toBe(true);
      if (b.kind === 'gym') equal(id, 'MUSIC_GYM');
      if (/^underground-/.test(b.id)) equal(id, f === 1 ? 'MUSIC_CITIES1' : 'MUSIC_ROUTES1');
    }
  equal([buildings.length, floors], [72, 100]); // The Tower now has seven physical floors.
  const gc = buildings.find((b) => b.id === 'game-corner');
  equal(
    [1, 2, 3, 4, 5, 6, 7].map((f) => mapCue(null, gc, f)),
    ['MUSIC_GAME_CORNER', ...Array(6).fill('MUSIC_DUNGEON1')],
  );
  for (let f = 1; f <= 2; f++)
    equal(mapCue(null, { id: 'cerulean-cave', kind: 'cavern' }, f), 'MUSIC_DUNGEON1');
});
test('leader flags, League exceptions, named rival/Rocket encounters, wild legends and gym apprentices', () => {
  for (const g of GYMS) {
    equal(battleCue(trainer(g.id)), 'MUSIC_GYM_LEADER_BATTLE');
    equal(victoryCue(trainer(g.id)), 'MUSIC_DEFEATED_GYM_LEADER');
    equal(encounterCue(trainer(g.id)), null);
  }
  for (const [i, g] of LEAGUE.entries()) {
    const b = trainer(g.id);
    equal(
      battleCue(b),
      i < 3 ? 'MUSIC_TRAINER_BATTLE' : i === 3 ? 'MUSIC_GYM_LEADER_BATTLE' : 'MUSIC_FINAL_BATTLE',
    );
    equal(victoryCue(b), i === 4 ? 'MUSIC_DEFEATED_GYM_LEADER' : 'MUSIC_DEFEATED_TRAINER');
    equal(encounterCue(b), i === 4 ? null : 'MUSIC_MEET_MALE_TRAINER');
  }
  for (const id of ['wild', 'snorlax', 'snorlax-route12', 'tower-spirit', ...Object.keys(LEGENDARIES)]) {
    const b = { opponentId: id, trainer: null };
    equal(battleCue(b), 'MUSIC_WILD_BATTLE');
    equal(victoryCue(b), 'MUSIC_DEFEATED_WILD_MON');
    equal(encounterCue(b), null);
  }
  for (const id of ['blue', 'blue-route22', 'jessie', 'tower-rockets', 'gym-pewter:liam', 'trainer-hiker']) {
    equal(battleCue(trainer(id)), 'MUSIC_TRAINER_BATTLE');
    equal(victoryCue(trainer(id)), 'MUSIC_DEFEATED_TRAINER');
  }
  equal(encounterCue(trainer('jessie')), 'MUSIC_MEET_JESSIE_JAMES');
  for (const id of ['tower-rockets', 'hideout-pair'])
    equal(encounterCue(trainer(id)), 'MUSIC_MEET_JESSIE_JAMES');
  equal(encounterCue(trainer('blue-route22')), 'MUSIC_MEET_RIVAL');
  equal(encounterCue(trainer('blue-tower')), 'MUSIC_MEET_RIVAL');
  equal(
    encounterCue({ ...trainer('test'), trainer: 'Gambler Felix' }, 'gentleman'),
    'MUSIC_MEET_EVIL_TRAINER',
  );
  equal(encounterCue({ ...trainer('test'), trainer: 'Lass Fern' }), 'MUSIC_MEET_FEMALE_TRAINER');
  equal(encounterCue({ ...trainer('test'), trainer: 'Channeler Ruth' }), 'MUSIC_MEET_MALE_TRAINER');
});
test('named event aliases never turn a potion into a Center healing or every reward into a badge', () => {
  equal([0, 1, 2, 3, 4].map(recapCue), [
    'MUSIC_MEET_PROF_OAK',
    'MUSIC_WILD_BATTLE',
    'MUSIC_OAKS_LAB',
    'MUSIC_OAKS_LAB',
    'MUSIC_OAKS_LAB',
  ]);
  equal(
    GYMS.map((g) => badgeCue(g.id)),
    [
      'SFX_LEVEL_UP',
      null,
      null,
      null,
      null,
      'YELLOW_BADGE_POOF_CH2',
      'YELLOW_BADGE_POOF_CH2',
      'SFX_LEVEL_UP',
    ],
  );
  equal(rewardCues('mom', { healed: true }), ['MUSIC_PKMN_HEALED']);
  equal(rewardCues('center', { healed: true }, 2), [
    'SFX_HEALING_MACHINE',
    'SFX_HEALING_MACHINE',
    'MUSIC_PKMN_HEALED',
  ]);
  equal(rewardCues('mr-fuji', {ok:true, item:'Potions'}), []);
  equal(rewardCues('fuji-home', {ok:true, item:'Poké Flute'}), ['SFX_GET_KEY_ITEM']);
  equal(rewardCues('fuji-home', {}), []);
  equal(rewardCues('old-amber', { ok: true, item: 'Old Amber' }), ['SFX_GET_ITEM_1']);
  equal(rewardCues('silph-scope', { ok: true }), []); // outdoor notice
  equal(rewardCues('mart', { quest: 'parcel' }), ['SFX_GET_KEY_ITEM']);
  equal(rewardCues('oak', { quest: 'dex' }), ['SFX_GET_KEY_ITEM']);
  equal(rewardCues('gift-bulbasaur', { gift: 'Bulbasaur' }), ['SFX_GET_ITEM_1']);
  equal(rewardCues('tower-bell', { ok: true }), []);
  equal(rewardCues('ss-anne-captain', { ok: true, item: 'HM01 Cut' }), [
    'MUSIC_PKMN_HEALED',
    'SFX_GET_KEY_ITEM',
  ]);
  equal(rewardCues('ss-anne-captain', {}), []);
  for (const [alias, id] of Object.entries(CUE_ALIASES)) {
    equal(cueId(alias), id);
    equal(cueId(id), id);
  }
  for (const bad of ['__proto__', 'constructor', 'toString', 'MUSIC_TYPO', 4])
    equal(cueId(bad), null);
});
const fake = {
  createBuffer: (n, len, rate) => ({
    duration: len / rate,
    getChannelData: () => new Float32Array(len),
  }),
};
function wav() {
  const f = Buffer.alloc(44 + 1600);
  f.write('RIFF');
  f.writeUInt32LE(f.length - 8, 4);
  f.write('WAVEfmt ', 8);
  f.writeUInt32LE(16, 16);
  f.writeUInt16LE(1, 20);
  f.writeUInt16LE(1, 22);
  f.writeUInt32LE(8000, 24);
  f.writeUInt32LE(16000, 28);
  f.writeUInt16LE(2, 32);
  f.writeUInt16LE(16, 34);
  f.write('data', 36);
  f.writeUInt32LE(1600, 40);
  return f;
}
const row = (file = 'test.wav', loop = [0.01, 0.1]) => ({ file, loop });
const mf = (cues) => ({ version: 1, cues: Object.entries(cues).map(([id, r]) => ({ id, ...r })) });
const files = (m, bytes = wav()) => [
  new File([JSON.stringify(m)], 'pack.json'),
  new File([bytes], 'test.wav'),
];
test('local packs are flat, bounded, versioned, type-checked and validated against real decoded lengths', async () => {
  const pack = await loadLocalPack(
    files(mf({ 'room.center': row(), 'event.healed': row('test.wav', false) })),
    fake,
  );
  equal(pack.size, 2);
  equal(pack.get('MUSIC_POKECENTER').buffer.duration, 0.1);
  for (const m of [
    { version: 2, cues: [] },
    {
      version: 1,
      cues: [
        { id: 'title', ...row() },
        { id: 'title', ...row() },
      ],
    },
    mf({}),
    mf({ typo: row() }),
    mf({ title: row(), MUSIC_TITLE_SCREEN: row() }),
    mf({ title: row('https://example.org/test.wav') }),
    mf({ title: row('../x.wav') }),
    mf({ title: row('a\\b.wav') }),
    mf({ title: row('test.wav', false) }),
    mf({ 'event.healed': row() }),
    mf({ title: row('test.wav', [0.1, 0.01]) }),
    mf({ title: row('test.wav', [NaN, 1]) }),
  ])
    expect(() => verifyManifest(m)).toThrow();
  await expect(loadLocalPack(files(mf({ title: row('missing.wav') })), fake)).rejects.toThrow();
  await expect(
    loadLocalPack(files(mf({ title: row('test.wav', [0, 0.3]) })), fake),
  ).rejects.toThrow();
  await expect(
    loadLocalPack([...files(mf({ title: row() })), new File(['x'], 'extra.wav')], fake),
  ).rejects.toThrow();
  await expect(
    loadLocalPack(files(mf({ title: row() }), new Uint8Array(50)), fake),
  ).rejects.toThrow();
  for (const change of [
    (b) => b.writeUInt16LE(3, 20),
    (b) => b.writeUInt16LE(4, 22),
    (b) => b.writeUInt32LE(192000, 24),
    (b) => b.writeUInt32LE(1000000, 40),
  ]) {
    const b = wav();
    change(b);
    expect(() =>
      readPcm(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), fake),
    ).toThrow();
  }
});
test('loop/one-shot priority, no restart for shared cues, no stale encounter after input, correct resume to CURRENT map', () => {
  let t = 0;
  const sound = { ctx: null, muted: false };
  const music = new CuePlayer(sound, () => t);
  music.select('town.viridian');
  music.select('town.pewter');
  equal(music.status().recent.length, 1);
  equal(music.status().bgm.started, false);
  music.previewUntilInput('encounter.rival', 1);
  music.select('battle.rival');
  equal(music.status().bgm.id, 'MUSIC_MEET_RIVAL');
  music.endPreview();
  equal(music.status().bgm.id, 'MUSIC_TRAINER_BATTLE');
  music.select('room.center');
  music.events(['event.healed', 'event.key-item']);
  equal(music.status().bgm, null);
  equal(music.status().event.id, 'MUSIC_PKMN_HEALED');
  music.select('room.oak-lab');
  t = 3; // the healed jingle is 135 frames, 2.26 s; the key-item fanfare 120 frames, 2.01 s
  music.tick();
  equal(music.status().bgm.id, 'MUSIC_OAKS_LAB');
  equal(music.status().event.id, 'SFX_GET_KEY_ITEM');
  t = 6;
  music.tick();
  equal(music.status().event, null);
  equal(music.status().bgm.id, 'MUSIC_OAKS_LAB');
  music.previewUntilInput('encounter.jessie-james', 1);
  music.select('battle.trainer');
  t = 8;
  music.tick();
  equal(music.status().bgm.id, 'MUSIC_TRAINER_BATTLE');
});
