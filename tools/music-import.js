// bun tools/music-import.js            fetch the pinned sources and rewrite src/music/yellow/data.json
// bun tools/music-import.js --from DIR  read them from a local checkout of the pinned commit instead
// bun tools/music-import.js --check     assemble only and compare with the committed data (exit 1 on a difference)
//
// Run by hand, never by the build. The original Yellow soundtrack is read from the public
// disassembly at one pinned commit: every song with a header in audio/headers/musicheaders*.asm,
// the two songs that still sit in the ROM without a header, and the jingles the cue table plays.
// Each source file is assembled with the same byte layout as macros/scripts/audio.asm, labels
// become offsets inside the file, and the result is stored as base64. Nothing is flattened here:
// calls, counted loops and the endless loop are resolved when a song is first played
// (src/music/yellow/sequence.js), so the data stays the size it has on the cartridge.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SOURCE_REPO = 'pret/pokeyellow';
export const SOURCE_COMMIT = 'b452f2ab07185075140061c5084ab866d5e4a794';
const root = fileURLToPath(new URL('../', import.meta.url));
export const DATA_PATH = path.join(root, 'src/music/yellow/data.json');

const NOTES = ['C_', 'C#', 'D_', 'D#', 'E_', 'F_', 'F#', 'G_', 'G#', 'A_', 'A#', 'B_'];
// The jingles of the cue table: cue ID, header label, source file. YELLOW_BADGE_POOF_CH2 is the
// project's ID for the second header channel of the ball poof, heard alone at two badge texts.
const JINGLES = [
  ['SFX_HEALING_MACHINE', 'SFX_Healing_Machine_1', 'audio/sfx/healing_machine_1.asm'],
  ['SFX_GET_KEY_ITEM', 'SFX_Get_Key_Item_1', 'audio/sfx/get_key_item_1.asm'],
  ['SFX_GET_ITEM_1', 'SFX_Get_Item1_1', 'audio/sfx/get_item1_1.asm'],
  ['SFX_CAUGHT_MON', 'SFX_Caught_Mon', 'audio/sfx/caught_mon.asm'],
  ['SFX_DEX_PAGE_ADDED', 'SFX_Dex_Page_Added', 'audio/sfx/dex_page_added.asm'],
  ['SFX_LEVEL_UP', 'SFX_Level_Up', 'audio/sfx/level_up.asm'],
  ['SFX_FLUTE', 'SFX_Pokeflute', 'audio/sfx/pokeflute.asm'],
  ['YELLOW_BADGE_POOF_CH2', 'SFX_Ball_Poof', 'audio/sfx/ball_poof.asm', [8]],
];
// Where this project's cue ID differs from the constant of the disassembly: its constant → ours.
const OURS = { MUSIC_POKECENTER: 'MUSIC_CENTER', MUSIC_POKEMON_TOWER: 'MUSIC_TOWER' };
// Songs whose data is in the ROM but which no header of Yellow points to.
const ORPHANS = [
  ['MUSIC_INTRO_BATTLE', 'Music_IntroBattle', 'audio/music/introbattle.asm'],
  ['MUSIC_UNUSED_SONG', 'Music_UnusedSong', 'audio/music/unusedsong.asm'],
];
// Alternate entry points the game reaches by overwriting channel pointers (audio/alternate_tempo.asm).
const VARIANTS = {
  YELLOW_RIVAL_ALTERNATE_START: {
    of: 'MUSIC_MEET_RIVAL',
    entries: {
      1: 'Music_MeetRival_Ch1_AlternateStart',
      2: 'Music_MeetRival_Ch2_AlternateStart',
      3: 'Music_MeetRival_Ch3_AlternateStart',
    },
  },
  YELLOW_RIVAL_ALTERNATE_TEMPO: {
    of: 'MUSIC_MEET_RIVAL',
    entries: { 1: 'Music_MeetRival_Ch1_AlternateTempo' },
  },
  YELLOW_CITIES1_ALTERNATE_TEMPO: {
    of: 'MUSIC_CITIES1',
    entries: { 1: 'Music_Cities1_Ch1_AlternateTempo' },
  },
};

const fail = (where, message) => {
  throw new Error(`${where}: ${message}`);
};

/** One asm line → { label } | { op, args } | null. Comments and blank lines are dropped. */
export function parseLine(line, where = 'line') {
  const code = line.replace(/;.*$/, '').trim();
  if (!code) return null;
  // `Name::`, `Name:`, `.local:` and, as rgbds allows, a bare `.local`.
  const label = /^(\.?[A-Za-z_][\w]*)(::|:)$/.exec(code) || /^(\.[A-Za-z_][\w]*)()$/.exec(code);
  if (label) return { label: label[1], exported: label[2] === '::' };
  const m = /^([a-z_][a-z0-9_]*)(?:\s+(.*))?$/.exec(code);
  if (!m) fail(where, `cannot read "${code}"`);
  return { op: m[1], args: m[2] ? m[2].split(',').map((a) => a.trim()) : [] };
}

const number = (text, where) => {
  let v;
  if (/^-?\d+$/.test(text)) v = Number(text);
  else if (/^\$[0-9a-fA-F]+$/.test(text)) v = parseInt(text.slice(1), 16);
  else if (/^%[01]+$/.test(text)) v = parseInt(text.slice(1), 2);
  else fail(where, `"${text}" is not a number`);
  return v;
};
const ranged = (text, lo, hi, where) => {
  const v = number(text, where);
  if (v < lo || v > hi) fail(where, `${v} is outside ${lo}..${hi}`);
  return v;
};
const pitch = (text, where) => {
  const v = NOTES.indexOf(text);
  if (v < 0) fail(where, `"${text}" is not a pitch`);
  return v;
};
// Signed magnitude, as the macros write a fade or a sweep: bit 3 set means negative.
const fade = (text, where) => {
  const v = ranged(text, -7, 15, where);
  return v < 0 ? 8 | -v : v;
};
const dn = (hi, lo) => ((hi & 15) << 4) | (lo & 15);

// Every command of macros/scripts/audio.asm that occurs in music or jingle data. `ref` marks a
// 16-bit pointer to patch. An op that is not listed here stops the import.
const OPS = {
  note: (a, w) => [dn(pitch(a[0], w), ranged(a[1], 1, 16, w) - 1)],
  rest: (a, w) => [0xc0 | (ranged(a[0], 1, 16, w) - 1)],
  drum_note: (a, w) => [0xb0 | (ranged(a[1], 1, 16, w) - 1), ranged(a[0], 1, 19, w)],
  note_type: (a, w) => [0xd0 | ranged(a[0], 0, 15, w), dn(ranged(a[1], 0, 15, w), fade(a[2], w))],
  drum_speed: (a, w) => [0xd0 | ranged(a[0], 0, 15, w)],
  octave: (a, w) => [0xe0 | (8 - ranged(a[0], 1, 8, w))],
  toggle_perfect_pitch: () => [0xe8],
  vibrato: (a, w) => [0xea, ranged(a[0], 0, 255, w), dn(ranged(a[1], 0, 15, w), ranged(a[2], 0, 15, w))],
  pitch_slide: (a, w) => [0xeb, ranged(a[0], 1, 256, w) - 1, dn(8 - ranged(a[1], 1, 8, w), pitch(a[2], w))],
  duty_cycle: (a, w) => [0xec, ranged(a[0], 0, 3, w)],
  tempo: (a, w) => {
    const v = ranged(a[0], 0, 0xffff, w);
    return [0xed, v >> 8, v & 255];
  },
  stereo_panning: (a, w) => [0xee, dn(ranged(a[0], 0, 15, w), ranged(a[1], 0, 15, w))],
  volume: (a, w) => [0xf0, dn(ranged(a[0], 0, 7, w), ranged(a[1], 0, 7, w))],
  execute_music: () => [0xf8],
  duty_cycle_pattern: (a, w) => [
    0xfc,
    (ranged(a[0], 0, 3, w) << 6) | (ranged(a[1], 0, 3, w) << 4) | (ranged(a[2], 0, 3, w) << 2) | ranged(a[3], 0, 3, w),
  ],
  sound_call: (a) => [0xfd, { ref: a[0] }, 0],
  sound_loop: (a, w) => [0xfe, ranged(a[0], 0, 255, w), { ref: a[1] }, 0],
  sound_ret: () => [0xff],
  // The length is sometimes written above 7: the hardware ignores its top bit, the byte keeps it.
  pitch_sweep: (a, w) => [0x10, dn(ranged(a[0], 0, 15, w), fade(a[1], w))],
  square_note: (a, w) => {
    const f = ranged(a[3], 0, 0xffff, w);
    return [0x20 | ranged(a[0], 0, 15, w), dn(ranged(a[1], 0, 15, w), fade(a[2], w)), f & 255, f >> 8];
  },
  noise_note: (a, w) => [0x20 | ranged(a[0], 0, 15, w), dn(ranged(a[1], 0, 15, w), fade(a[2], w)), ranged(a[3], 0, 255, w)],
};
const ARITY = {
  note: 2, rest: 1, drum_note: 2, note_type: 3, drum_speed: 1, octave: 1, toggle_perfect_pitch: 0, vibrato: 3,
  pitch_slide: 3, duty_cycle: 1, tempo: 1, stereo_panning: 2, volume: 2, execute_music: 0, duty_cycle_pattern: 4,
  sound_call: 1, sound_loop: 2, sound_ret: 0, pitch_sweep: 2, square_note: 4, noise_note: 4,
};

/** Assemble one source file. Returns { bytes: Uint8Array, labels: { name: offset } }. */
export function assemble(text, name = 'source') {
  const bytes = [],
    labels = Object.create(null),
    refs = [];
  let scope = '';
  text.split('\n').forEach((raw, i) => {
    const where = `${name}:${i + 1}`,
      line = parseLine(raw, where);
    if (!line) return;
    if (line.label) {
      const local = line.label.startsWith('.');
      if (local && !scope) fail(where, `local label ${line.label} before any label`);
      const full = local ? scope + line.label : line.label;
      if (!local) scope = line.label;
      if (full in labels) fail(where, `label ${full} is defined twice`);
      labels[full] = bytes.length;
      return;
    }
    if (!Object.hasOwn(OPS, line.op)) fail(where, `unknown command "${line.op}"`);
    if (line.args.length !== ARITY[line.op])
      fail(where, `${line.op} takes ${ARITY[line.op]} arguments, got ${line.args.length}`);
    for (const b of OPS[line.op](line.args, where)) {
      if (typeof b === 'object') refs.push({ at: bytes.length, label: b.ref.startsWith('.') ? scope + b.ref : b.ref, where });
      bytes.push(typeof b === 'object' ? 0 : b);
    }
  });
  for (const r of refs) {
    if (!(r.label in labels)) fail(r.where, `label ${r.label} is not defined in this file`);
    bytes[r.at] = labels[r.label] & 255;
    bytes[r.at + 1] = labels[r.label] >> 8;
  }
  if (!bytes.length) fail(name, 'no commands');
  return { bytes: Uint8Array.from(bytes), labels };
}

/** Headers: `Label::`, `channel_count n`, n × `channel c, Label_ChC`. */
export function parseHeaders(text, name = 'headers') {
  const out = Object.create(null);
  let current = null;
  text.split('\n').forEach((raw, i) => {
    const where = `${name}:${i + 1}`,
      line = parseLine(raw, where);
    if (!line) return;
    if (line.label) {
      current = out[line.label] = { count: 0, channels: [], name: line.label };
    } else if (line.op === 'db' && /^SFX_Headers_\d$/.test(current?.name)) {
      delete out[current.name]; // three padding bytes that make sound ID 0 mean "none"
    } else if (line.op === 'channel_count') current.count = ranged(line.args[0], 1, 4, where);
    else if (line.op === 'channel') current.channels.push([ranged(line.args[0], 1, 8, where), line.args[1]]);
    else fail(where, `unknown header command "${line.op}"`);
  });
  for (const [label, h] of Object.entries(out))
    if (h.count !== h.channels.length) fail(name, `${label} announces ${h.count} channels, lists ${h.channels.length}`);
  return out;
}

const table = (text, pattern, where) => {
  const rows = [...text.matchAll(pattern)];
  if (!rows.length) fail(where, 'expected table not found');
  return rows;
};

/** Fetch (or read) the pinned files and build the whole data object. */
export async function build(read) {
  const headers = Object.create(null);
  for (const n of [1, 2, 3, 4]) {
    Object.assign(headers, parseHeaders(await read(`audio/headers/musicheaders${n}.asm`), `musicheaders${n}`));
    Object.assign(headers, parseHeaders(await read(`audio/headers/sfxheaders${n}.asm`), `sfxheaders${n}`));
  }
  const constants = await read('constants/music_constants.asm'),
    cueOf = Object.create(null);
  for (const [, id, label] of table(constants, /^\s*music_const\s+(\w+),\s*(\w+)/gm, 'music_constants'))
    cueOf[label] = OURS[id] ?? id;
  // Which file defines which label: the include list of audio.asm names every music file.
  const includes = table(await read('audio.asm'), /^INCLUDE "(audio\/music\/[\w]+\.asm)"/gm, 'audio.asm').map((m) => m[1]);
  const files = Object.create(null),
    fileOf = Object.create(null);
  const load = async (file) => {
    if (!files[file]) {
      files[file] = assemble(await read(file), file);
      for (const label of Object.keys(files[file].labels)) if (!label.includes('.')) fileOf[label] ??= file;
    }
    return files[file];
  };
  for (const file of includes) await load(file);

  const pitches = table(await read('audio/notes.asm'), /^\s*dw\s+\$([0-9A-Fa-f]{4})/gm, 'notes.asm').map((m) => parseInt(m[1], 16));
  if (pitches.length !== 12) fail('notes.asm', `${pitches.length} pitches, expected 12`);
  const waveText = await read('audio/wave_samples.asm'),
    waves = table(waveText, /^\s*dn\s+([\d,\s]+)$/gm, 'wave_samples.asm').map((m) =>
      m[1].split(',').map((v) => Number(v)),
    );
  // The sixth wave has no data of its own: the game reads the 16 bytes that follow the table,
  // which are the first bytes of the healed jingle. The source states them in a comment.
  const healed = (await load('audio/music/pkmnhealed.asm')).bytes,
    wave5 = [...healed.slice(0, 16)].flatMap((b) => [b >> 4, b & 15]),
    stated = /^;\s*dn\s+([\d,\s]+)$/m.exec(waveText)?.[1].split(',').map(Number);
  if (JSON.stringify(stated) !== JSON.stringify(wave5)) fail('wave_samples.asm', 'wave 5 does not match the stated bytes');
  waves.push(wave5);
  if (waves.length !== 6 || waves.some((w) => w.length !== 32 || w.some((v) => !(v >= 0 && v <= 15))))
    fail('wave_samples.asm', 'expected six waves of 32 nibbles');

  const b64 = (bytes) => Buffer.from(bytes).toString('base64');
  const drums = [];
  for (let i = 1; i <= 19; i++) {
    const file = `audio/sfx/noise_instrument${String(i).padStart(2, '0')}_1.asm`;
    drums.push(b64((await load(file)).bytes));
  }
  const songs = Object.create(null);
  const entry = (id, label, file, channels, extra = {}) => {
    const unit = files[file];
    songs[id] = {
      label,
      channels: channels.map(([c, l]) => {
        if (!(l in unit.labels)) fail(file, `${l} is not defined`);
        return [c, unit.labels[l]];
      }),
      code: b64(unit.bytes),
      ...extra,
    };
  };
  for (const [label, h] of Object.entries(headers)) {
    if (!label.startsWith('Music_')) continue;
    const id = cueOf[label] || fail('headers', `${label} has no music constant`);
    const file = fileOf[h.channels[0][1]] || fail('headers', `${label}: no included file defines ${h.channels[0][1]}`);
    entry(id, label, file, h.channels);
  }
  for (const [id, label, file] of ORPHANS) {
    const unit = await load(file),
      channels = [1, 2, 3, 4].filter((c) => `${label}_Ch${c}` in unit.labels).map((c) => [c, `${label}_Ch${c}`]);
    if (!channels.length) fail(file, `no ${label}_ChN label`);
    entry(id, label, file, channels, { orphan: true });
  }
  for (const [id, label, file, only] of JINGLES) {
    await load(file);
    const h = headers[label] || fail('headers', `${label} is missing`);
    entry(id, label, file, only ? h.channels.filter(([c]) => only.includes(c)) : h.channels, { jingle: true });
  }
  for (const [id, v] of Object.entries(VARIANTS)) {
    const base = songs[v.of] || fail('variants', `${v.of} is missing`),
      unit = files[fileOf[headers[base.label].channels[0][1]]];
    songs[id] = {
      of: v.of,
      channels: base.channels.map(([c, at]) => {
        const l = v.entries[c];
        if (l && !(l in unit.labels)) fail('variants', `${l} is not defined`);
        return [c, l ? unit.labels[l] : at];
      }),
    };
  }
  return { source: `${SOURCE_REPO}@${SOURCE_COMMIT}`, pitches, waves: waves.map((w) => w.map((v) => v.toString(16)).join('')), drums, songs };
}

export const serialize = (data) => {
  const songs = Object.entries(data.songs)
    .map(([id, s]) => `    ${JSON.stringify(id)}: ${JSON.stringify(s)}`)
    .join(',\n');
  const head = ['source', 'pitches', 'waves', 'drums'].map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(data[k])}`).join(',\n');
  return `{\n${head},\n  "songs": {\n${songs}\n  }\n}\n`;
};

/** Reads a file of the pinned commit: from a local checkout, or fetched once and kept in the temp folder. */
export function sourceReader(from = null) {
  const cache = path.join(tmpdir(), `yellow-music-${SOURCE_COMMIT.slice(0, 12)}`);
  return async (file) => {
    if (from) return readFile(path.join(from, file), 'utf8');
    const kept = path.join(cache, file);
    try {
      return await readFile(kept, 'utf8');
    } catch {}
    const r = await fetch(`https://raw.githubusercontent.com/${SOURCE_REPO}/${SOURCE_COMMIT}/${file}`);
    if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`);
    const text = await r.text();
    await mkdir(path.dirname(kept), { recursive: true });
    await writeFile(kept, text);
    return text;
  };
}

if (import.meta.main) {
  const args = process.argv.slice(2),
    read = sourceReader(args.includes('--from') ? args[args.indexOf('--from') + 1] : null);
  const text = serialize(await build(read));
  if (args.includes('--check')) {
    const same = (await readFile(DATA_PATH, 'utf8').catch(() => '')) === text;
    console.log(same ? 'The committed data matches the pinned source.' : 'DIFFERENT from the committed data.');
    process.exitCode = same ? 0 : 1;
  } else {
    await mkdir(path.dirname(DATA_PATH), { recursive: true });
    await writeFile(DATA_PATH, text);
    const data = JSON.parse(text),
      ids = Object.keys(data.songs);
    console.log(
      `Wrote ${path.relative(root, DATA_PATH)}: ${ids.filter((id) => data.songs[id].code && !data.songs[id].jingle).length} songs, ` +
        `${ids.filter((id) => data.songs[id].jingle).length} jingles, ${ids.filter((id) => data.songs[id].of).length} alternate entries, ${text.length} bytes.`,
    );
  }
}
