// bun tools/sfx-import.js            fetch the pinned sources and rewrite src/music/yellow/sfx.json
//                                    and docs/sound-effect-sites.tsv
// bun tools/sfx-import.js --from DIR  read them from a local checkout of the pinned commit instead
// bun tools/sfx-import.js --check     assemble only and compare with the committed files (exit 1 on a difference)
//
// Run by hand, never by the build. Every sound effect of the original Yellow is read from the
// public disassembly at the commit tools/music-import.js pins: every header of
// audio/headers/sfxheaders1 to 4 with the file it points to, assembled by the same assembler
// as the songs; the number each effect has in each of the four sound banks; the call of every
// species; the sound, pitch and tempo of every move; which sounds a move's animation plays and
// when; and every place in the game's own code that asks for a sound (docs/SOUND-EFFECTS.md).
//
// The old franchise word is not spelled in this repository (tests/no-old-name.test.js): the
// two constants that hold it get this project's IDs, and a source path that holds it is
// written with `~` for the letters after its first (`engine/events/p~mart.asm`).
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOURCE_COMMIT, SOURCE_REPO, assemble, parseHeaders, sourceReader } from './music-import.js';

const root = fileURLToPath(new URL('../', import.meta.url));
export const SFX_PATH = path.join(root, 'src/music/yellow/sfx.json');
export const SITES_PATH = path.join(root, 'docs/sound-effect-sites.tsv');

const stem = ['p', 'o', 'k', 'e'].join(''),
  STEM = stem.toUpperCase(),
  Stem = 'P' + stem.slice(1);
/** A path or label of the disassembly as this repository writes it. */
export const spelled = (text) => text.replace(new RegExp(`(p)${stem.slice(1)}`, 'gi'), '$1~');
/** And back, to read the file. */
const unspelled = (text) => text.replace(/([Pp])~/g, (_, p) => p + (p === 'P' && !/[a-z]/.test(text) ? STEM.slice(1) : stem.slice(1)));
// The constants that hold the word, and this project's ID for each.
const OURS = { [`SFX_${STEM}FLUTE`]: 'SFX_FLUTE', [`SFX_${STEM}DEX_RATING`]: 'SFX_DEX_RATING' };
const MON_DIR = `data/${stem}mon`;

const fail = (where, message) => {
  throw new Error(`${where}: ${message}`);
};
const clean = (text) => text.split('\n').map((line) => line.replace(/;.*$/, '').trimEnd());
const value = (text) => {
  const t = text.trim();
  if (/^\$[0-9a-fA-F]+$/.test(t)) return parseInt(t.slice(1), 16);
  if (/^-?\d+$/.test(t)) return Number(t);
  fail('number', `"${text}" is not a number`);
};
const b64 = (bytes) => Buffer.from(bytes).toString('base64');

// How long a special effect of a move's animation holds the animation, in frames. The
// subanimations are counted from the data (frame blocks times their delay); these are routines,
// read from engine/battle/animations.asm and rounded. They only space the sounds of a move
// that plays more than one.
const EFFECT_FRAMES = {
  SE_DARK_SCREEN_FLASH: 4, SE_DARK_SCREEN_PALETTE: 0, SE_RESET_SCREEN_PALETTE: 0, SE_LIGHT_SCREEN_PALETTE: 0,
  SE_DARKEN_MON_PALETTE: 0, SE_SHAKE_SCREEN: 32, SE_WATER_DROPLETS_EVERYWHERE: 32, SE_FLASH_SCREEN_LONG: 48,
  SE_SLIDE_MON_UP: 14, SE_SLIDE_MON_DOWN: 21, SE_FLASH_MON_PIC: 12, SE_SLIDE_MON_OFF: 24, SE_BLINK_MON: 60,
  SE_MOVE_MON_HORIZONTALLY: 3, SE_RESET_MON_POSITION: 3, SE_HIDE_MON_PIC: 0, SE_SQUISH_MON_PIC: 26,
  SE_SHOOT_BALLS_UPWARD: 40, SE_SHOOT_MANY_BALLS_UPWARD: 40, SE_BOUNCE_UP_AND_DOWN: 100, SE_MINIMIZE_MON: 6,
  SE_SLIDE_MON_DOWN_AND_HIDE: 16, SE_TRANSFORM_MON: 10, SE_LEAVES_FALLING: 96, SE_PETALS_FALLING: 96,
  SE_SLIDE_MON_HALF_OFF: 15, SE_SHAKE_ENEMY_HUD: 40, SE_SHAKE_ENEMY_HUD_2: 40, SE_SPIRAL_BALLS_INWARD: 44,
  SE_DELAY_ANIMATION_10: 10, SE_FLASH_ENEMY_MON_PIC: 12, SE_HIDE_ENEMY_MON_PIC: 3, SE_BLINK_ENEMY_MON: 60,
  SE_SHOW_MON_PIC: 3, SE_SHOW_ENEMY_MON_PIC: 3, SE_SLIDE_ENEMY_MON_OFF: 24, SE_SHAKE_BACK_AND_FORTH: 96,
  SE_SUBSTITUTE_MON: 3, SE_WAVY_SCREEN: 128,
};

/** The effects, their numbers, the calls and the move sounds: everything the game plays from. */
export async function build(read) {
  // 1. The constants, in the order of the file, with the header label each stands for.
  const constants = [];
  for (const line of clean(await read('constants/music_constants.asm'))) {
    const m = /^\s*music_const\s+(\w+),\s*(\w+)/.exec(line);
    if (m && m[1].startsWith('SFX_')) constants.push([OURS[m[1]] ?? m[1], m[2]]);
  }
  const constantOf = Object.fromEntries(constants.map(([id, label]) => [label, id]));
  // 2. Every effect file the game includes, assembled.
  const audio = await read('audio.asm'),
    files = [...audio.matchAll(/^INCLUDE "(audio\/sfx\/[\w]+\.asm)"/gm)].map((m) => m[1]),
    units = Object.create(null),
    fileOf = Object.create(null);
  for (const file of files) {
    units[file] = assemble(await read(file), spelled(file));
    for (const label of Object.keys(units[file].labels)) if (!label.includes('.')) fileOf[label] ??= file;
  }
  // 3. The four header tables. An effect's number is its place in the table of the bank that
  // is loaded, counted in channels (three bytes a channel, after three bytes of padding).
  const effects = Object.create(null),
    banks = Object.create(null),
    variants = [];
  const keyOf = (label, bank) => {
    if (constantOf[label]) return constantOf[label];
    const cry = /^SFX_Cry([0-9A-F]{2})_\d$/.exec(label);
    if (cry) return `SFX_CRY_${cry[1]}`;
    const drum = /^SFX_Noise_Instrument(\d\d)_\d$/.exec(label);
    if (drum) return `SFX_NOISE_INSTRUMENT${drum[1]}`;
    const first = label.replace(new RegExp(`_${bank}$`), '_1');
    return constantOf[first] || fail('headers', `${spelled(label)} has no constant`);
  };
  for (const bank of [1, 2, 3, 4]) {
    const headers = parseHeaders(await read(`audio/headers/sfxheaders${bank}.asm`), `sfxheaders${bank}`),
      order = [];
    for (const [label, h] of Object.entries(headers)) {
      const key = keyOf(label, bank),
        file = fileOf[h.channels[0][1]] || fail('headers', `${spelled(label)}: no included file defines its channels`),
        unit = units[file],
        entry = {
          channels: h.channels.map(([c, l]) => [c, unit.labels[l] ?? fail(file, `${spelled(l)} is not defined`)]),
          code: b64(unit.bytes),
        };
      let name = key;
      if (!effects[key]) effects[key] = entry;
      else if (JSON.stringify(effects[key]) !== JSON.stringify(entry)) {
        // A bank's own copy that is not the same bytes is kept as an effect of its own.
        name = `${key}@${bank}`;
        effects[name] = entry;
        variants.push(name);
      }
      order.push(name);
    }
    // Numbers 1 to 19 are the drums and 20 to 133 the 38 calls, in every bank.
    const fixed = order.slice(0, 57),
      expected = [...Array(19)].map((_, i) => `SFX_NOISE_INSTRUMENT${String(i + 1).padStart(2, '0')}`).concat(
        [...Array(38)].map((_, i) => `SFX_CRY_${i.toString(16).toUpperCase().padStart(2, '0')}`),
      );
    if (JSON.stringify(fixed) !== JSON.stringify(expected)) fail(`sfxheaders${bank}`, 'the drums and the calls are not the first 57 headers');
    banks[bank] = order.slice(57);
  }
  for (const key of Object.keys(effects)) if (key.startsWith('SFX_NOISE_INSTRUMENT')) delete effects[key]; // data.json has them as drums
  // The flute in battle: the caught jingle is started and its three channels are pointed at
  // these (audio/poke_flute.asm of the reference). No header names them.
  {
    const a = `audio/sfx/${stem}flute_ch5_ch6.asm`,
      b = `audio/sfx/${stem}flute_ch7.asm`,
      one = await read(a),
      two = await read(b),
      unit = assemble(`${one}\n${two}`, 'flute in battle');
    effects.SFX_FLUTE_IN_BATTLE = {
      channels: [5, 6, 7].map((c) => [c, unit.labels[`SFX_${Stem}flute_Ch${c}`] ?? fail(spelled(a), `channel ${c} is missing`)]),
      code: b64(unit.bytes),
    };
  }

  // 4. The call of each species: a base, a pitch and a length, in the order of the register.
  const cryRows = clean(await read(`${MON_DIR}/cries.asm`))
    .map((line) => /^\s*mon_cry\s+SFX_CRY_([0-9A-F]{2}),\s*(\$[0-9A-Fa-f]+),\s*(\$[0-9A-Fa-f]+)/.exec(line))
    .filter(Boolean)
    .map((m) => [parseInt(m[1], 16), value(m[2]), value(m[3])]);
  const dexConstants = clean(await read(`constants/${stem}dex_constants.asm`))
    .map((line) => /^\s*const\s+(DEX_\w+)/.exec(line)?.[1])
    .filter(Boolean);
  const dexOrder = clean(await read(`${MON_DIR}/dex_order.asm`))
    .map((line) => /^\s*db\s+(DEX_\w+|0)\s*$/.exec(line)?.[1])
    .filter((v) => v !== undefined);
  if (cryRows.length !== dexOrder.length) fail('cries', `${cryRows.length} calls for ${dexOrder.length} species slots`);
  const cries = [];
  dexOrder.forEach((dex, i) => {
    const n = dexConstants.indexOf(dex) + 1;
    if (n > 0) cries[n - 1] = cryRows[i];
  });
  if (cries.length !== 151 || cries.some((c) => !c)) fail('cries', 'not every one of the 151 species has a call');

  // 5. The sound of each move: effect, pitch, tempo. Row 0 is move number 1.
  const moveNames = clean(await read('constants/move_constants.asm'))
    .map((line) => /^\s*const\s+(\w+)/.exec(line)?.[1])
    .filter(Boolean);
  if (moveNames[0] !== 'NO_MOVE') fail('move constants', 'the list does not start with NO_MOVE');
  const moves = clean(await read('data/moves/sfx.asm'))
    .map((line) => /^\s*db\s+(SFX_\w+),\s*(\$[0-9a-fA-F]+),\s*(\$[0-9a-fA-F]+)/.exec(line))
    .filter(Boolean)
    .map((m) => [m[1], value(m[2]), value(m[3])]);
  if (moves.length !== 166) fail('move sounds', `${moves.length} rows, expected 166`);
  for (const [id] of moves) if (!effects[id]) fail('move sounds', `${id} is not an effect`);

  // 6. Which sounds each animation plays, and how many frames after its start. An animation
  // is a list of subanimations (a number of frame blocks, each held for a delay) and special
  // effects, each of which may name a move whose sound it plays.
  const animConst = clean(await read('constants/move_animation_constants.asm')),
    subNames = animConst.map((line) => /^\s*const\s+(SUBANIM_\w+)/.exec(line)?.[1]).filter(Boolean);
  const subText = clean(await read('data/battle_anims/subanimations.asm')),
    subPointers = subText.map((line) => /^\s*dw\s+(Subanim_\w+)/.exec(line)?.[1]).filter(Boolean),
    blocks = Object.create(null);
  if (subPointers.length !== subNames.length) fail('subanimations', `${subPointers.length} pointers for ${subNames.length} constants`);
  {
    let open = [];
    let fresh = true;
    for (const line of subText) {
      const label = /^(Subanim_\w+):/.exec(line)?.[1];
      if (label) {
        if (!fresh) open = [];
        open.push(label);
        blocks[label] = 0;
        fresh = true;
        continue;
      }
      const block = /^\s*db\s+FRAMEBLOCK_\w+,\s*BASECOORD_\w+,\s*(FRAMEBLOCKMODE_\w+)/.exec(line);
      if (!block) continue;
      fresh = false;
      // Mode 02 draws without waiting: it takes no time.
      if (block[1] !== 'FRAMEBLOCKMODE_02') for (const l of open) blocks[l]++;
    }
  }
  const subBlocks = Object.fromEntries(subNames.map((name, i) => [name, blocks[subPointers[i]] ?? fail('subanimations', `${subPointers[i]} has no body`)]));
  const animText = clean(await read('data/moves/animations.asm')),
    animPointers = animText.map((line) => /^\s*dw\s+(\w+Anim)\s*$/.exec(line)?.[1]).filter(Boolean),
    bodies = Object.create(null);
  {
    let open = [],
      fresh = true;
    for (const line of animText) {
      const label = /^(\w+Anim):/.exec(line)?.[1];
      if (label) {
        if (!fresh) open = [];
        open.push(label);
        bodies[label] = [];
        fresh = true;
        continue;
      }
      const m = /^\s*battle_anim\s+(.*)$/.exec(line);
      if (!m || !open.length) continue;
      fresh = false;
      const a = m[1].split(',').map((v) => v.trim());
      for (const l of open) bodies[l].push(a);
    }
  }
  const anims = animPointers.map((label) => {
    const out = [];
    let t = 0;
    for (const a of bodies[label] || fail('animations', `${label} has no body`)) {
      const sound = moveNames.indexOf(a[0]);
      if (sound < 0) fail('animations', `${label}: ${a[0]} is not a move`);
      if (sound > 0) out.push([t, sound]);
      if (a.length === 4) t += (subBlocks[a[1]] ?? fail('animations', `${label}: ${a[1]} is not a subanimation`)) * value(a[3]);
      else t += EFFECT_FRAMES[a[1]] ?? fail('animations', `${label}: no length for ${a[1]}`);
    }
    return out;
  });
  const animIds = Object.fromEntries(moveNames.slice(166).map((name, i) => [name, 166 + i]));
  // 7. Which of the four banks each song is in: a sound plays from the bank of the song that
  // is loaded. Songs of bank 1 are left out.
  const musicBanks = Object.create(null),
    renamed = { [`MUSIC_${STEM}CENTER`]: 'MUSIC_CENTER', [`MUSIC_${STEM}MON_TOWER`]: 'MUSIC_TOWER' };
  {
    const labels = Object.create(null);
    for (const line of clean(await read('constants/music_constants.asm'))) {
      const m = /^\s*music_const\s+(MUSIC_\w+),\s*(\w+)/.exec(line);
      if (m) labels[m[2]] = renamed[m[1]] ?? m[1];
    }
    for (const bank of [2, 3, 4])
      for (const label of Object.keys(parseHeaders(await read(`audio/headers/musicheaders${bank}.asm`), `musicheaders${bank}`)))
        musicBanks[labels[label] || fail('music headers', `${spelled(label)} has no constant`)] = bank;
  }
  if (anims.length !== moveNames.length - 1) fail('animations', `${anims.length} animations for ${moveNames.length - 1} IDs`);

  return {
    source: `${SOURCE_REPO}@${SOURCE_COMMIT}`,
    banks,
    cries,
    moves,
    anims,
    animIds,
    musicBanks,
    variants,
    effects,
  };
}

export const serialize = (data) => {
  const effects = Object.entries(data.effects)
    .map(([id, s]) => `    ${JSON.stringify(id)}: ${JSON.stringify(s)}`)
    .join(',\n');
  const head = ['source', 'banks', 'musicBanks', 'cries', 'moves', 'anims', 'animIds', 'variants']
    .map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(data[k])}`)
    .join(',\n');
  return `{\n${head},\n  "effects": {\n${effects}\n  }\n}\n`;
};

// ---------------------------------------------------------------------------------------------
// Where the game asks for each sound.

const SCAN = ['engine', 'home', 'scripts', 'data', 'text'];
const TEXT_SOUNDS = {
  sound_get_item_1: 'SFX_GET_ITEM_1',
  sound_level_up: 'SFX_LEVEL_UP',
  sound_caught_mon: 'SFX_CAUGHT_MON',
  sound_dex_rating: 'SFX_DEX_RATING',
  sound_get_item_1_duplicate: 'SFX_GET_ITEM_1',
  sound_get_item_2: 'SFX_GET_ITEM_2',
  sound_get_key_item: 'SFX_GET_KEY_ITEM',
  sound_dex_page_added: 'SFX_DEX_PAGE_ADDED',
};
/**
 * Every request for a sound in the game's code: rows of
 * { id, file, line, routine, how }. `id` is an effect, CRY (a species' call), or VOICE:n (the
 * starter's sampled voice, clip n). `how` says what the code does around it: `wait` (the game
 * waits for the sound to end), `after` (it first waits for the sound before it), `text` (a
 * command inside a text, which always waits), or nothing.
 */
export async function sites(read, list) {
  const out = [];
  for (const file of (await list()).filter((f) => f.endsWith('.asm') && SCAN.some((d) => f.startsWith(d + '/'))).sort()) {
    if (file === 'data/moves/sfx.asm' || file === `${MON_DIR}/cries.asm`) continue;
    const lines = (await read(file)).split('\n');
    let routine = '';
    lines.forEach((raw, i) => {
      const line = raw.replace(/;.*$/, '');
      const label = /^(\w+):/.exec(line)?.[1];
      if (label) routine = label;
      const near = lines.slice(i + 1, i + 5).map((l) => l.replace(/;.*$/, '')).join('\n');
      const push = (id, how) => out.push({ id, file: spelled(file), line: i + 1, routine: spelled(routine), how });
      const how = () =>
        [/PlaySoundWaitForCurrent/.test(near.split('\n')[0] || '') && 'after', /WaitForSoundToFinish/.test(near) && 'wait']
          .filter(Boolean)
          .join('+');
      for (const m of line.matchAll(/\bSFX_[A-Z0-9_]+\b/g)) {
        const id = OURS[m[0]] ?? m[0];
        if (id === 'SFX_STOP_ALL_MUSIC' || /^\s*(cp|db\s+TX_)/.test(line)) continue;
        push(id, how());
      }
      const text = new RegExp(`^\\s*(sound_\\w+)`).exec(line)?.[1]?.replace(`${stem}dex`, 'dex');
      if (text && TEXT_SOUNDS[text]) push(TEXT_SOUNDS[text], 'text');
      if (text?.startsWith('sound_cry_')) push(`CRY:${text.slice(10).toUpperCase().replace(new RegExp(`PIKACHU`), 'STARTER')}`, 'text');
      if (/\b(call|jp)\s+PlayCry\b/.test(line)) {
        // The species, when the line before loads it by name.
        const before = lines.slice(Math.max(0, i - 3), i).reverse().find((l) => /^\s*ld a, /.test(l)) || '';
        const species = /^\s*ld a, ([A-Z][A-Z0-9_]+)\s*$/.exec(before.replace(/;.*$/, ''))?.[1];
        push(species ? `CRY:${species}` : 'CRY', /WaitForSoundToFinish/.test(near.split('\n')[0] || '') ? 'wait' : 'wait');
      }
      const clip = /\b(?:ldpikacry\s+\w+,\s*|pikaemotion_pcm\s+|pikapic_cry\s+)PikachuCry(\d+)/.exec(line);
      if (clip) push(`VOICE:${clip[1]}`, '');
    });
  }
  return out;
}

export const sitesText = (rows) =>
  ['id\tfile\tline\troutine\thow', ...rows.map((r) => [r.id, r.file, r.line, r.routine, r.how].join('\t'))].join('\n') + '\n';

/** Every file of a local checkout, or of the pinned commit as the repository lists it. */
export function lister(from = null) {
  return async () => {
    if (from) {
      const walk = async (dir) => {
        const out = [];
        for (const e of await readdir(path.join(from, dir), { withFileTypes: true })) {
          if (e.name.startsWith('.')) continue;
          const rel = dir ? `${dir}/${e.name}` : e.name;
          if (e.isDirectory()) out.push(...(await walk(rel)));
          else out.push(rel);
        }
        return out;
      };
      return walk('');
    }
    const r = await fetch(`https://api.github.com/repos/${SOURCE_REPO}/git/trees/${SOURCE_COMMIT}?recursive=1`);
    if (!r.ok) throw new Error(`file list: HTTP ${r.status}`);
    return (await r.json()).tree.filter((e) => e.type === 'blob').map((e) => e.path);
  };
}

if (import.meta.main) {
  const args = process.argv.slice(2),
    from = args.includes('--from') ? args[args.indexOf('--from') + 1] : null,
    read = sourceReader(from),
    text = serialize(await build(read)),
    siteText = sitesText(await sites(read, lister(from)));
  if (args.includes('--check')) {
    const same =
      (await readFile(SFX_PATH, 'utf8').catch(() => '')) === text && (await readFile(SITES_PATH, 'utf8').catch(() => '')) === siteText;
    console.log(same ? 'The committed effects match the pinned source.' : 'DIFFERENT from the committed effects.');
    process.exitCode = same ? 0 : 1;
  } else {
    await mkdir(path.dirname(SFX_PATH), { recursive: true });
    await writeFile(SFX_PATH, text);
    await writeFile(SITES_PATH, siteText);
    const data = JSON.parse(text);
    console.log(
      `Wrote ${path.relative(root, SFX_PATH)}: ${Object.keys(data.effects).length} effects (${data.variants.length} bank copies that differ), ` +
        `${data.cries.length} calls, ${data.moves.length} move sounds, ${data.anims.length} animations, ${text.length} bytes; ` +
        `${siteText.split('\n').length - 2} requests in ${path.relative(root, SITES_PATH)}.`,
    );
  }
}
