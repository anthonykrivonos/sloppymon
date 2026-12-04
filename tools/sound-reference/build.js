// bun tools/sound-reference/build.js <folder of trace-N.json>
// Turns the emulator's logs (trace.py) into tests/fixtures/yellow-sound-registers.json: for
// every call, every move sound and every effect, the notes the original's engine writes.
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EFFECT_SOURCE } from '../../src/music/yellow/effects.js';
import { fromWrites } from './registers.js';

const dir = process.argv[2];
if (!dir) throw new Error('Pass the folder that holds trace-N.json');
const sounds = {};
let moves = null;
// (a later run of one kind, trace-effect3.json, takes the place of the first run's entries)
for (const file of readdirSync(dir).filter((f) => /^trace-[a-z]*\d+\.json$/.test(f)).sort()) {
  const part = JSON.parse(await Bun.file(path.join(dir, file)).text());
  moves = part.moves;
  Object.assign(sounds, part.sounds);
}
const out = { calls: {}, moves: {}, effects: {} },
  left = [];
for (let dex = 1; dex <= 151; dex++) {
  const [one, two] = [1, 2].map((bank) => fromWrites(sounds[`call:${bank}:${dex}`].writes, { call: true }));
  if (JSON.stringify(one) !== JSON.stringify(two)) throw new Error(`Call ${dex} is not the same in the field's bank and the fight's`);
  if (one.end5 === null) throw new Error(`Call ${dex}: channel 5 was not seen to end`);
  out.calls[dex] = one;
}
for (const [sound, pitch, tempo] of moves) {
  const key = `${sound},${pitch},${tempo}`;
  out.moves[key] ??= fromWrites(sounds[`move:${key}`].writes);
}
for (const key of Object.keys(sounds).filter((k) => k.startsWith('effect:')).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
  const entry = fromWrites(sounds[key].writes);
  // (an effect that plays on the music's channels, or that loops for ever, is not compared)
  if (!sounds[key].ended || !Object.keys(entry).length) left.push(key.slice(7));
  else out.effects[key.slice(7)] = entry;
}
const rows = (o) => Object.entries(o).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n');
const text = `{
  "about": "What the original's sound engine writes to the sound chip (tools/sound-reference): notes per channel as [frame, …], see tools/sound-reference/registers.js. Source: the commit of src/music/yellow/sfx.json, ${EFFECT_SOURCE.split('@')[1].slice(0, 8)}.",
  "notCompared": ${JSON.stringify(left)},
  "calls": {\n${rows(out.calls)}\n  },
  "moves": {\n${rows(out.moves)}\n  },
  "effects": {\n${rows(out.effects)}\n  }
}
`;
const target = fileURLToPath(new URL('../../tests/fixtures/yellow-sound-registers.json', import.meta.url));
await Bun.write(target, text);
console.log(`${Object.keys(out.calls).length} calls, ${Object.keys(out.moves).length} move sounds, ${Object.keys(out.effects).length} effects (${left.length} not compared: ${left.join(' ')}), ${text.length} bytes`);
