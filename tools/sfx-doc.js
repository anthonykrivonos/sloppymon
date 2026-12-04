// bun tools/sfx-doc.js          rewrite docs/SOUND-EFFECTS.md and docs/sound-effects.tsv
// bun tools/sfx-doc.js --check  compare them with what would be written (exit 1 on a difference)
//
// The inventory of the original's sound effects, written from what the game itself holds: the
// imported effects (src/music/yellow/sfx.json), every request for a sound in the original's
// code (docs/sound-effect-sites.tsv, written by tools/sfx-import.js), the moments at which
// SloppyMon asks for one (src/sound/moments.js, described in docs/sound-moments.tsv), and the
// words of this file: what each effect sounds like and why some have no moment here.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import data from '../src/music/yellow/sfx.json';
import { BANKS, EFFECT_IDS, cryOf, effectSong, homeBank, moveSound, numberOf, animationSounds, bankEffects } from '../src/music/yellow/effects.js';
import { FRAME_RATE, measure } from '../src/music/yellow/timing.js';
import { CRY_MOMENTS, MOMENTS } from '../src/sound/moments.js';
import { MOVE_SCORES } from '../src/moves/scores.js';
import { register } from '../src/ui/register.js';
import { moveName, speciesName } from '../src/locales/names/index.js';
import ids from '../src/locales/names/ids.json';

const root = fileURLToPath(new URL('../', import.meta.url));
export const DOC_PATH = path.join(root, 'docs/SOUND-EFFECTS.md');
export const TSV_PATH = path.join(root, 'docs/sound-effects.tsv');
const read = (file) => readFile(path.join(root, file), 'utf8');
const table = (text) => {
  const [head, ...rows] = text.trimEnd().split('\n').map((line) => line.split('\t'));
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
};
const seconds = (frames) => (frames / FRAME_RATE).toFixed(2);

// What each effect sounds like, in a few plain words. Where none is written here the words
// are made from the data: its voices, whether its pitch rises or falls, and its length.
const SOUNDS = {
  SFX_PRESS_AB: 'a short high blip',
  SFX_START_MENU: 'a quick puff of noise',
  SFX_GET_ITEM_1: 'a short rising jingle',
  SFX_GET_ITEM_2: 'a longer, grander jingle',
  SFX_GET_KEY_ITEM: 'a bright jingle that climbs twice',
  SFX_DEX_RATING: 'a short fanfare',
  SFX_TINK: 'a small metallic tick',
  SFX_HEAL_HP: 'a quick rising run',
  SFX_HEAL_AILMENT: 'two soft rising chimes',
  SFX_POISONED: 'a low wavering buzz',
  SFX_TRADE_MACHINE: 'a pulsing hum',
  SFX_TURN_ON_PC: 'a rising boot-up whirr',
  SFX_TURN_OFF_PC: 'a short falling blip',
  SFX_ENTER_PC: 'a double beep',
  SFX_SHRINK: 'a long falling whistle',
  SFX_SWITCH: 'a click',
  SFX_HEALING_MACHINE: 'one soft chime',
  SFX_TELEPORT_EXIT_1: 'a long rising swirl',
  SFX_TELEPORT_ENTER_1: 'a long falling swirl',
  SFX_TELEPORT_EXIT_2: 'a quick rising chirp',
  SFX_TELEPORT_ENTER_2: 'a quick whoosh of noise',
  SFX_LEDGE: 'a short falling hop',
  SFX_FLY: 'a long flap of wind',
  SFX_DENIED: 'a low double buzz',
  SFX_ARROW_TILES: 'a quick rising zip',
  SFX_PUSH_BOULDER: 'a long scraping rumble',
  SFX_SS_ANNE_HORN: 'a deep two-voice horn',
  SFX_WITHDRAW_DEPOSIT: 'a short whirr',
  SFX_CUT: 'a slash of noise that dies away',
  SFX_GO_INSIDE: 'a short step of noise',
  SFX_GO_OUTSIDE: 'a longer rush of noise',
  SFX_SWAP: 'a quick double pop',
  SFX_59: 'a quick double pop, a little shorter',
  SFX_PURCHASE: 'a two-voice "ka-ching"',
  SFX_COLLISION: 'a dull bump',
  SFX_SAVE: 'a rising two-voice chime',
  SFX_FLUTE: 'the flute tune, one voice',
  SFX_FLUTE_IN_BATTLE: 'the flute tune, three voices',
  SFX_SAFARI_ZONE_PA: 'a two-note "ding-dong"',
  SFX_LEVEL_UP: 'a triumphant jingle',
  SFX_BALL_TOSS: 'a falling whistle',
  SFX_BALL_POOF: 'a pop with a puff of noise',
  SFX_FAINT_THUD: 'a heavy thud',
  SFX_FAINT_FALL: 'a falling whistle',
  SFX_RUN: 'scurrying noise',
  SFX_DEX_PAGE_ADDED: 'a quick two-voice run',
  SFX_CAUGHT_MON: 'the jingle of a catch',
  SFX_DAMAGE: 'a thump',
  SFX_SUPER_EFFECTIVE: 'a hard crack',
  SFX_NOT_VERY_EFFECTIVE: 'a dull, muffled thump',
  SFX_TRAINER_APPEARED: 'a short sting',
  SFX_INTRO_CRASH: 'a crash of noise',
  SFX_INTRO_WHOOSH: 'a whoosh',
  SFX_SHOOTING_STAR: 'a long falling twinkle',
  SFX_SLOTS_STOP_WHEEL: 'a click',
  SFX_SLOTS_REWARD: 'a coin chime',
  SFX_SLOTS_NEW_SPIN: 'a quick two-voice whirr',
};
function soundsLike(id) {
  if (SOUNDS[id.replace(/@\d$/, '')]) return SOUNDS[id.replace(/@\d$/, '')] + (/@\d$/.test(id) ? ', a little different' : '');
  const song = effectSong(id),
    voices = song.channels.map((c) => (c.chan === 8 ? 'noise' : c.chan === 7 ? 'wave' : 'pulse')),
    pulse = song.channels.find((c) => c.chan < 7)?.events.filter((e) => e.reg !== undefined),
    trend = pulse?.length > 1 ? (pulse.at(-1).reg > pulse[0].reg ? ', rising' : pulse.at(-1).reg < pulse[0].reg ? ', falling' : '') : '',
    names = [...new Set(voices)].map((v) => `${voices.filter((x) => x === v).length > 1 ? 'two ' : ''}${v}`).join(' and ');
  return `${names}${trend}, ${seconds(measure(song).lastSound)} s`;
}

// Effects that no moment of SloppyMon asks for, and why.
const NONE = {
  SFX_HEAL_AILMENT: 'nothing cures an ailment by itself: the bag holds balls and potions, and a Center has its own sounds',
  SFX_DEX_RATING: 'nobody rates the Sloppydex',
  SFX_POISONED: 'poison does nothing outside a fight',
  SFX_TRADE_MACHINE: 'there are no trades',
  SFX_ENTER_PC: 'the computer of a Center opens the storage at once: there is no list of computers to choose from',
  SFX_SHRINK: "the Professor's opening speech and the inventor's machine are not in the game",
  SFX_TELEPORT_EXIT_1: 'no move or item takes the player out of a place',
  SFX_TELEPORT_ENTER_1: 'no move or item takes the player out of a place',
  SFX_TELEPORT_EXIT_2: 'no move or item takes the player out of a place',
  SFX_TELEPORT_ENTER_2: 'no move or item takes the player out of a place',
  SFX_LEDGE: 'the open world has no ledges to hop down',
  SFX_DENIED: 'nothing refuses with a buzzer: no machine is taught, no quiz is answered, no guard turns the player back',
  SFX_PUSH_BOULDER: 'there are no boulders and no vending machines',
  SFX_WITHDRAW_DEPOSIT: 'items are not stored',
  SFX_CUT: 'no tree is cut down',
  SFX_59: 'the original itself never asks for it',
  SFX_FLUTE_IN_BATTLE: 'the flute is not an item of a fight',
  SFX_INTRO_LUNGE: 'the original itself never asks for it (it is left over from the first editions)',
  SFX_INTRO_HIP: 'the original itself never asks for it (it is left over from the first editions)',
  SFX_INTRO_HOP: 'the original itself never asks for it (it is left over from the first editions)',
  SFX_INTRO_RAISE: 'the original itself never asks for it (it is left over from the first editions)',
  SFX_INTRO_CRASH: 'the title is shown assembled: no logo drops, and a browser gives no sound before the first press',
  SFX_INTRO_WHOOSH: 'the title is shown assembled: nothing slides in, and a browser gives no sound before the first press',
  SFX_SLOTS_STOP_WHEEL: 'the Game Corner has no slot machines to play',
  SFX_SLOTS_REWARD: 'the Game Corner has no slot machines to play',
  SFX_SLOTS_NEW_SPIN: 'the Game Corner has no slot machines to play',
  SFX_SHOOTING_STAR: "there is no studio's star before the title",
  SFX_SURFING_JUMP: 'there is no surfing game',
  SFX_SURFING_FLIP: 'there is no surfing game',
  SFX_SURFING_CRASH: 'there is no surfing game',
  SFX_SURFING_UNUSED: 'there is no surfing game (and the original never asks for it)',
  SFX_SURFING_LAND: 'there is no surfing game',
  SFX_GET_ITEM2_4_2: 'there is no surfing game',
};
// The jingles the music player has played since the soundtrack was imported, each with a quirk.
const JINGLES = ['SFX_HEALING_MACHINE', 'SFX_GET_KEY_ITEM', 'SFX_GET_ITEM_1', 'SFX_CAUGHT_MON', 'SFX_DEX_PAGE_ADDED', 'SFX_LEVEL_UP', 'SFX_FLUTE'];
const EXTRA = {
  SFX_HEALING_MACHINE: ['once for each ball on the machine of a Center, 30 frames apart', 'right'],
  SFX_FLUTE: ['the Sloppy Flute wakes a sleeper', 'right'],
  SFX_GET_KEY_ITEM: ['the parcel, the register, the ticket, a fossil, the flute; its noise half alone at two badges', 'right'],
};

const STATUS = { right: 'plays correctly', missing: 'was missing, now plays', wrong: 'was wrong, now fixed' };
const worst = (list) => (list.includes('wrong') ? 'wrong' : list.includes('missing') ? 'missing' : 'right');

export async function build() {
  const sites = table(await read('docs/sound-effect-sites.tsv')),
    moments = table(await read('docs/sound-moments.tsv')),
    described = Object.fromEntries(moments.map((m) => [m.moment, m]));
  for (const key of [...Object.keys(MOMENTS), ...Object.keys(CRY_MOMENTS)]) if (!described[key]) throw new Error(`docs/sound-moments.tsv has no row for ${key}`);
  for (const m of moments) if (!MOMENTS[m.moment] && !CRY_MOMENTS[m.moment]) throw new Error(`docs/sound-moments.tsv describes ${m.moment}, which the game does not have`);
  const sitesOf = (id) => sites.filter((s) => s.id === id),
    place = (s) => `${s.file} ${s.routine}`,
    how = (s) => (s.how === 'text' ? ' (in a text: it waits)' : s.how.includes('wait') ? ' (waits)' : s.how === 'after' ? ' (after the sound before it)' : '');
  const siteList = (id, most = 6) => {
    const list = [...new Map(sitesOf(id).map((s) => [place(s), s])).values()];
    return list.slice(0, most).map((s) => `\`${place(s)}\`${how(s)}`).join('; ') + (list.length > most ? `; and ${list.length - most} more` : '');
  };
  // Which moves sound each battle effect.
  const users = Object.create(null),
    scores = Object.values(MOVE_SCORES);
  for (const score of scores) {
    for (const [, sound] of animationSounds(score.id)) {
      const id = moveSound(sound).id;
      (users[id] ||= new Set()).add(score.name);
    }
  }
  const rows = [];
  const effectIds = EFFECT_IDS.filter((id) => !id.startsWith('SFX_CRY_'));
  for (const id of effectIds) {
    const base = id.replace(/@\d$/, ''),
      copy = /@(\d)$/.exec(id)?.[1],
      song = effectSong(id),
      length = measure(song),
      mine = moments.filter((m) => m.effect === base && !copy),
      moved = users[base] ? [...users[base]] : [];
    const here = [...mine.map((m) => `${m['where in SloppyMon']} (\`${m.moment}\`)`)];
    const states = mine.map((m) => m.before.split(':')[0]);
    if (EXTRA[base] && !copy) {
      here.push(EXTRA[base][0]);
      states.push(EXTRA[base][1]);
    }
    if (moved.length && !copy) {
      here.push(`the animation of ${moved.length === 1 ? 'the move' : `${moved.length} moves:`} ${moved.slice(0, 5).map(moveName).join(', ')}${moved.length > 5 ? ` and ${moved.length - 5} more` : ''}`);
      states.push('wrong');
    }
    let status, note = '';
    if (copy && moments.some((m) => m.effect === base)) here.push(`as \`${base}\`, while a song of bank ${copy} plays`);
    if (copy) {
      status = here.length || moments.some((m) => m.effect === base) ? 'plays correctly' : 'no such moment in SloppyMon';
      note = `the copy in bank ${copy}, which differs a little from the one in bank ${homeBank(base)}: it is what plays while a song of bank ${copy} does (caves, the Tower, the Lab, the Game Corner)`;
      if (status !== 'no such moment in SloppyMon') status = 'was missing, now plays';
    } else if (!here.length) {
      status = 'no such moment in SloppyMon';
      note = NONE[base] || (base.startsWith('SFX_BATTLE_') || base === 'SFX_PECK' ? "no move's animation asks for it, in the original either" : '');
      if (!note) throw new Error(`${base} has no moment and no reason`);
    } else status = STATUS[worst(states)];
    rows.push({
      id,
      group: 'effect',
      banks: BANKS.filter((b) => bankEffects(b).includes(base)).join(' '),
      number: numberOf(base) ?? '',
      channels: song.channels.map((c) => c.chan).join(' '),
      frames: length.lastSound,
      sounds: soundsLike(id),
      original: copy ? `as ${base}` : siteList(base) || (moved.length ? '`data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`)' : 'nowhere'),
      here: here.join('; '),
      status,
      note,
    });
  }
  const counts = (key) => rows.filter((r) => r.status === key).length;
  // The calls.
  const bases = [...Array(38)].map((_, b) => ({ b, species: register.filter((r) => cryOf(r.id).key === `SFX_CRY_${b.toString(16).toUpperCase().padStart(2, '0')}`) }));
  const callSites = sites.filter((s) => s.id.startsWith('CRY')),
    voice = sites.filter((s) => s.id.startsWith('VOICE:'));
  const key = (s) => String(s).replace('♂', 'm').replace('♀', 'f').toLowerCase().replace(/[^a-z0-9]/g, '');
  const speciesOf = Object.fromEntries(Object.keys(ids.species).map((s) => [key(s), s]));
  const who = (constant) => (speciesOf[key(constant)] ? speciesName(speciesOf[key(constant)]) : constant === 'STARTER' ? speciesName('Pikachu') : 'a species');

  const tsvRows = [
    ['id', 'group', 'banks', 'number', 'channels', 'frames', 'sounds like', 'the original plays it', 'in SloppyMon', 'status', 'note'],
    ...rows.map((r) => [r.id, r.group, r.banks, r.number, r.channels, r.frames, r.sounds, r.original.replace(/`/g, ''), r.here.replace(/`/g, ''), r.status, r.note]),
    ...bases.map(({ b, species }) => {
      const id = `SFX_CRY_${b.toString(16).toUpperCase().padStart(2, '0')}`;
      return [id, 'call base', '1 2 3 4', numberOf(id), '5 6 8', measure(effectSong(id)).lastSound, soundsLike(id), `data/p~mon/cries.asm: the base of ${species.length} species`, species.map((s) => `${s.id} ${speciesName(s.name)}`).join(', '), species.length ? 'was wrong, now fixed' : 'no such moment in SloppyMon', species.length ? '' : 'no species of the register uses this base'];
    }),
    ...register.map((r) => {
      const c = cryOf(r.id);
      return [`CRY ${String(r.id).padStart(3, '0')}`, 'call', '1 2 3 4', '', '5 6 8', measure(effectSong(c.key, { mods: { pitch: c.pitch, tempo: c.tempo } })).lastSound, `${c.key} pitch ${c.pitch} length ${c.tempo}`, 'data/p~mon/cries.asm', speciesName(r.name), 'was wrong, now fixed', ''];
    }),
    ...scores.map((s) => {
      const m = moveSound(s.id),
        list = animationSounds(s.id);
      return [`MOVE ${String(s.id).padStart(3, '0')}`, 'move sound', '2', '', '', '', `${m.id} pitch ${m.pitch} tempo ${m.tempo}`, `data/moves/sfx.asm; its animation asks for ${list.length} sound${list.length === 1 ? '' : 's'}: ${list.map(([f, n]) => `${moveSound(n).id}@${f}`).join(' ') || 'none'}`, moveName(s.name), list.length ? 'was wrong, now fixed' : 'plays correctly', list.length ? '' : 'its animation is silent in the original too'];
    }),
    ['LOW_HEALTH_ALARM', 'alarm', '2', '', '5', 31, 'a high beep and a low beep, over and over', 'audio/low_health_alarm.asm Music_DoLowHealthAlarm; engine/battle/core.asm DrawPlayerHUDAndHPBar', "on while the health bar of the player's SloppyMon in a fight is red", 'was missing, now plays', ''],
    ...[...Array(42)].map((_, i) => {
      const at = voice.filter((s) => s.id === `VOICE:${i + 1}`);
      return [`VOICE ${String(i + 1).padStart(2, '0')}`, 'sampled voice', '', '', '', '', "the starter's recorded voice", at.map(place).join('; ') || 'nowhere', '', 'no such moment in SloppyMon', 'not imported: see docs/SOUND-EFFECTS.md'];
    }),
  ];
  const tsv = tsvRows.map((r) => r.join('\t')).join('\n') + '\n';

  const bytes = (await read('src/music/yellow/sfx.json')).length;
  const line = (r) => `| \`${r.id}\` | ${r.sounds} | ${r.original} | ${r.here || 'nowhere'} | ${r.status}${r.note ? `: ${r.note}` : ''} |`;
  const momentRows = (pick) =>
    moments
      .filter(pick)
      .map((m) => `| \`${m.moment}\` | ${m['where in SloppyMon']} | \`${m.source}\` | ${m.before === 'right' ? 'plays correctly' : m.before.startsWith('missing') ? 'was missing, now plays' : `was wrong, now fixed (${m.before.slice(7)})`} |`)
      .join('\n');
  const silentMoves = scores.filter((s) => !animationSounds(s.id).length).map((s) => moveName(s.name));
  const md = `# SloppyMon sound effects

Every sound effect of the original Yellow, where the original plays it, and where SloppyMon
does. The effects are the original's own data, played on the chip voices that play the music
([MUSIC.md](MUSIC.md)); they are not bent. IDs such as \`SFX_PURCHASE\` are the symbol names of
the public disassembly at the commit pinned in \`tools/music-import.js\`. They are internal and
never shown to a player. This file is written by \`bun tools/sfx-doc.js\`; its tables are also in
[sound-effects.tsv](sound-effects.tsv), one row per effect, call, move and voice clip.

Source paths are those of the disassembly at
https://github.com/${data.source.replace('@', '/tree/')}. The old franchise word is not spelled in this
repository: in a path or a routine name \`~\` stands for the three letters that follow its
first, and two constants have this project's IDs (\`SFX_FLUTE\`, \`SFX_DEX_RATING\`).

## In numbers

| | |
| --- | --- |
| Effects in the original (headers of its four sound banks, without the 19 drums of the music and the 38 call bases) | ${rows.filter((r) => !r.id.includes('@') && r.id !== 'SFX_FLUTE_IN_BATTLE').length}, and ${rows.filter((r) => r.id.includes('@')).length} bank copies that differ, and the flute as a fight plays it |
| Now play in SloppyMon | ${rows.length - counts('no such moment in SloppyMon')} |
| of these, played correctly before | ${counts('plays correctly')} |
| were missing, now play | ${counts('was missing, now plays')} |
| were wrong, now fixed | ${counts('was wrong, now fixed')} |
| Have no moment in SloppyMon | ${counts('no such moment in SloppyMon')} |
| Call bases, and species with a call of their own pitch and length | 38, 151 |
| Moves with a sound and modifiers of their own | 165 (${silentMoves.length} have a silent animation in the original: ${silentMoves.join(', ')}) |
| Moments at which SloppyMon asks for an effect or a call | ${moments.length} |
| Requests for a sound in the original's code | ${sites.length} ([sound-effect-sites.tsv](sound-effect-sites.tsv)) |
| Size of the imported effects | ${(bytes / 1024).toFixed(1)} KB of JSON in the bundle |

## How they are played

| Part | File | What it does |
| --- | --- | --- |
| Import | \`tools/sfx-import.js\` | Run by hand. Assembles every effect file with the assembler of the music importer, reads the four header tables, the call of each species, the sound of each move and the sounds of each move's animation, and lists every request for a sound in the original's code. \`--check\` compares with the committed files. |
| Data | \`src/music/yellow/sfx.json\`, read by \`src/music/yellow/effects.js\` | The effects as the bytes the game reads, the order of each bank's table, the calls, the move sounds. |
| Voices | \`src/music/chip.js\`, \`src/music/yellow/timing.js\` | The same as the music. Added for the effects: the pitch and tempo modifiers of calls and battle effects, a rotating duty pattern on raw notes, the sweep unit kept to the first pulse channel. |
| Rules | \`src/sound/effects.js\` | What the original's sound engine decides: see below. |
| Moments | \`src/sound/moments.js\`, \`docs/sound-moments.tsv\` | Which effect each moment of the game asks for, and how. |

The rules of the original's engine, kept here:

- **Numbers and banks.** An effect is a number in the table of the sound bank that is loaded,
  which is the bank of the song that is playing: 1 for towns and routes, 2 for fights, 3 for
  caves, the Tower, the Lab and the title, 4 for a few songs of Yellow. The same request
  therefore plays something else in another bank, and SloppyMon follows: a move learned on
  gaining a level asks for the item jingle, whose number in the bank of a fight is the
  level-up jingle; two badges sound the noise half of the ball's pop. Three effects have a
  copy in bank 3 that is not the same bytes (${rows.filter((r) => r.id.includes('@')).map((r) => `\`${r.id.replace(/@\d/, '')}\``).join(', ')}).
- **What cuts what.** A request is refused while a channel it needs is held by a sound with a
  lower number, and replaces an equal or higher one there. So a call (the lowest numbers) is
  never cut by an effect, and a press of A cuts most field sounds.
- **The music.** While an effect holds a channel the music is silent on that channel and goes
  on underneath. A call holds all four until its first channel has ended.
- **Calls and battle effects** are played with two bytes the game sets first: one is added to
  every pitch (and to the noise channel's polynomial), the other sets the tempo of the pulse
  channels. The engine asks before every note whether "a call is playing" by looking at the
  first pulse channel, so a call's other channels lose both once that one has ended. This is
  kept. That channel is "playing" until it reads the end of its data, after its last note:
  its own last note has the pitch and the length too. A note that wavers (the vibrato of
  \`SFX_BATTLE_35\`) wavers about its unmodified pitch: the engine keeps the low byte for the
  vibrato before it adds the modifier.
- **Waiting.** Where the original waits for a sound to end before the text goes on, the text
  window here does not turn its page or close until it has (\`holding\`). A sound the original
  starts only after the one before it (\`after\`) waits here too.
- **The low-health alarm** writes the first pulse channel directly, a high beep and ten frames
  later a low one, every 31 frames. It starts when the health bar of the player's SloppyMon
  turns red and stops when it is no longer red, when that one faints, when the fight is won
  (it then stays off) or over, and at an evolution. While it sounds it holds its channel
  against every effect but a call: a press of A in the menus and every move sound that needs
  that channel are silent, as in the original, and nothing waits for a sound.

## Every effect

| ID | Sounds like | The original plays it | SloppyMon plays it | Status |
| --- | --- | --- | --- | --- |
${rows.map(line).join('\n')}

## Every moment

Menus, the Mart and the field:

| Moment | In SloppyMon | The original's code | Status |
| --- | --- | --- | --- |
${momentRows((m) => !/^(battle|cry|evolve|oak)\./.test(m.moment))}

In the menus of the storage computer a press makes no sound, as in the original
(\`BIT_NO_MENU_BUTTON_SOUND\` in \`engine/menus/pc.asm\`): the call of the one moved is heard
alone, and the machine's switching off is not refused by the press that asked for it.

Fights, evolution and the Professor's demonstration:

| Moment | In SloppyMon | The original's code | Status |
| --- | --- | --- | --- |
${momentRows((m) => /^(battle|evolve|oak)\./.test(m.moment))}

In a fight the order is the original's: a trainer's sting, the call of whoever is met, the
player's ball opening, the call of the one sent out; each waits for the one before it and none
comes before the picture it belongs to. A move plays the sounds its animation plays in the
original, each with the pitch and tempo of the move it is borrowed from, and the blow has one
of three sounds by its effect, with the modifiers the original gives each. A trainer's
SloppyMon falls with a whistle and a thud; a wild one falls in silence under the victory
song; the player's own calls out. Moves that miss or fail have no animation in the original
and no sound. A status that takes hold as a side effect is silent; being asleep, being
confused, the hurt of poison or a burn, and a seed's drain each play the sounds of their
animation.

## Calls

A call is one of 38 bases (three channels: two pulse, one noise) played with the pitch and the
length of the species. All 151 are in [sound-effects.tsv](sound-effects.tsv). The original's
table gives the pitch and length; nothing is made up.

| Moment | In SloppyMon | The original's code | Status |
| --- | --- | --- | --- |
${momentRows((m) => m.moment.startsWith('cry.'))}

The original also plays a call at these places, which SloppyMon does not have: ${[...new Set(callSites.filter((s) => /^(scripts|engine\/events)/.test(s.file)).map((s) => `\`${s.file}\``))].slice(0, 40).join(', ')}. Where one of those houses or rooms exists here and a SloppyMon stands in it, talking to it plays its call (\`cry.field\`).

Checked against the original: a fainting SloppyMon's call is **not** lowered in Yellow (that
came with later games); it is the ordinary call, and only the player's own is heard. The
Hall of Fame plays the call of each member as it is shown; SloppyMon's record is a written
page with nobody shown, so it has no such moment. The Professor's opening speech and its
shrink sound are not in the game.

## The starter's sampled voice

Yellow plays 42 recorded clips for the starter that follows the player, in place of its call:
when it is sent out (clip 11, or 37 when it is asleep), when it faints (4), when it is talked
to (one of about twenty by its mood), on its status page (17), on the title screen, in the
storage computer, at the Day Care and in the Hall of Fame. They are listed by clip in
[sound-effects.tsv](sound-effects.tsv) with every place the original asks for each.

**They are not imported.** The clips are a voice saying the creature's old name, and no name
of the original may be shown or said in SloppyMon, where the starter is ${speciesName('Pikachu')}. At
every one of those moments SloppyMon plays the species' own call from the original's table
(the call the original itself plays for any other member of the species, and for the starter
in the Professor's speech). They would also have added about 190 KB to the bundle.

## Adapted, not original

- SloppyMon's moves are acted out in less time than the original's animations. The gaps
  between the sounds of one animation shrink so that the last begins before the blow lands
  (the first always begins with the move), and the sound of the blow is at the blow. The
  spacing itself is the original's frame-block counts; the length of a special effect of an
  animation is read from its routine and rounded (\`EFFECT_FRAMES\` in \`tools/sfx-import.js\`).
- A lift has no ride to watch here. When a floor is chosen at the panel of the Hideout's
  lift, or the lift of the Silk Road office is taken, its rattle (the bump restarted every two
  frames, a hundred times) and its bell are heard on arrival, with the music silent. Walking
  into the cab, and leaving it by its door without choosing a floor, are ordinary ways
  through with the sound of one.
- The ferries sound the horn of the liner. Travel by the map is the original's flight: the
  flap on leaving and again on landing.
- A spinner tile sounds once, as the ride begins.
- Walking is free here, not by squares: the bump is heard when the player pushes into
  something solid and does not move, and again while they keep pushing, never while it
  still sounds (the original's own rule).
- The Professor's demonstration shows no rocking ball: it has the throw, the ball closing and
  the jingle.
- The eight jingles the music player already had (${JINGLES.map((j) => `\`${j}\``).join(', ')} and the
  noise half of the pop) keep the quirk [MUSIC.md](MUSIC.md) gives each. Every other effect
  is unbent.
- The text holds for a sound only in the text window. A menu is not frozen for the third of
  a second a purchase sounds.

## SloppyMon's own sounds

These have no counterpart in the original and are kept: footsteps (the original has none),
birdsong and the wash of the sea outdoors, and the trickle of the stream
(\`FieldSound.tick\`, \`FieldSound.trickle\` in \`src/sound.js\`).

Every other sound of its own that the game had is gone, because the original has an effect
or silence at that moment: the three menu blips, the made-up calls, the chimes for a
purchase, a save and a swap, the notes on a door and on travel, the fight's opening sting,
the three sounds of a move by its type, the thud, the ball's notes, the notes of talking
(the original is silent when a conversation opens) and of the starter.

## How it is checked

- \`kantoDiagnostics().effects\` in the game's console: the bank that is loaded, whether the
  alarm sounds, whether a text is being held, what holds each channel, and the last ${48}
  requests with the effect, the second, the moment that asked (\`why\`), what it resolved to
  in the bank, its modifiers, and \`refused\` when the engine's rule turned it down.
- \`bun test tests/sound-import.test.js tests/sound-engine.test.js tests/sound-moments.test.js
  tests/sound-render.test.js\`: the committed data against this inventory; every effect, all
  151 calls and every move sound assembled, played to its end and rendered (not silent, not
  clipping, at the level of the music's voices); the engine's rules; every moment's effect
  and manner against \`docs/sound-moments.tsv\`; what a turn of a fight asks for.
- \`bun test tests/sound-reference.test.js\`: every call, every move sound and every effect
  on the effect channels against what the original's own code writes to the sound chip, note
  for note: the frame, the pitch register, the envelope, the duty of every frame, every
  step of a vibrato, the polynomial of every noise note, and the frame at which a call's
  first channel ends. The reference (\`tests/fixtures/yellow-sound-registers.json\`) is the
  log of an emulator that runs the original with a loop in place of its opening movie, which
  plays each sound through the game's own \`PlaySound\` and \`PlayCry\`
  (\`tools/sound-reference\`: the patch, the recorder, how to build it again). It is how two
  faults of the first import were found, on 4 December: the last note of a call's first
  channel was played without the species' pitch and length (121 of the 151 calls, and the
  last noise note of 101 move sounds with it), and the vibrato of \`SFX_BATTLE_35\` kept the
  move's pitch.
- \`/levels\` on the QA server: \`await review.effects()\` renders every effect and every call
  through the game's own output and measures it; \`await review.calls()\` writes every call
  as samples. Set beside the emulator's own sound of the same call, the samples have the same
  loudness over time and the same balance of low and high up to 8 kHz, and for 140 of the
  151 the same length within 40 ms. Where they differ, a note of the original is above
  hearing (a pitch register of 2045 is 44 kHz): the emulator samples the square wave as it is
  and folds it back into hearing, and the game's voices, which have no partial above half
  the sample rate, are silent there, as a loudspeaker is.

Nobody has listened to it in these checks.
`;
  return { md, tsv, rows };
}

if (import.meta.main) {
  const { md, tsv, rows } = await build();
  if (process.argv.includes('--check')) {
    const same = (await readFile(DOC_PATH, 'utf8').catch(() => '')) === md && (await readFile(TSV_PATH, 'utf8').catch(() => '')) === tsv;
    console.log(same ? 'The inventory is up to date.' : 'DIFFERENT from the committed inventory.');
    process.exitCode = same ? 0 : 1;
  } else {
    await writeFile(DOC_PATH, md);
    await writeFile(TSV_PATH, tsv);
    const count = (s) => rows.filter((r) => r.status === s).length;
    console.log(`${rows.length} effects: ${count('plays correctly')} right, ${count('was missing, now plays')} were missing, ${count('was wrong, now fixed')} were wrong, ${count('no such moment in SloppyMon')} have no moment.`);
  }
}
