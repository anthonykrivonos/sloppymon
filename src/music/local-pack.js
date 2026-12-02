// Local File handles only. No URLs, network, storage or persistent media permissions.
import { CUES, cueId } from './cues.js';
const MiB = 1024 * 1024,
  cap = 96 * MiB,
  leaf = /^(?!.*\.\.)[A-Za-z0-9][A-Za-z0-9_.-]{0,95}\.wav$/i;
const dict = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const bad = (reason) => {
  throw new Error(reason);
};
export function verifyManifest(m) {
  if (!dict(m) || m.version !== 1 || !Array.isArray(m.cues))
    bad('Expected a version 1 cue manifest with a cues array.');
  const rows = new Map(),
    entries = m.cues;
  if (!entries.length || entries.length > Object.keys(CUES).length) bad('Invalid cue count.');
  for (const row of entries) {
    const id = cueId(row?.id);
    if (!id || rows.has(id)) bad('Unknown or duplicate cue ID: ' + String(row?.id).slice(0, 64));
    if (!dict(row) || typeof row.file !== 'string' || !leaf.test(row.file))
      bad('Use a flat local WAV basename.');
    const loop = row.loop;
    if (
      CUES[id].loop
        ? !(
            Array.isArray(loop) &&
            loop.length === 2 &&
            loop.every(Number.isFinite) &&
            loop[0] >= 0 &&
            loop[1] > loop[0]
          )
        : loop !== false
    )
      bad('Wrong loop mode or range for ' + id);
    rows.set(id, { file: row.file, loop });
  }
  return rows;
}
// Only uncompressed 16-bit little-endian PCM. Validate dimensions BEFORE allocating an AudioBuffer.
export function readPcm(bytes, context) {
  const v = new DataView(bytes),
    len = v.byteLength;
  const word = (i) => v.getUint32(i, false),
    u32 = (i) => v.getUint32(i, true),
    u16 = (i) => v.getUint16(i, true);
  if (
    len < 44 ||
    len > 32 * MiB ||
    word(0) !== 0x52494646 ||
    word(8) !== 0x57415645 ||
    u32(4) !== len - 8
  )
    bad('Not a complete PCM RIFF/WAVE file.');
  let channels, rate, pos, size;
  for (let i = 12; i < len;) {
    if (len - i < 8) bad('Truncated WAV chunk.');
    const tag = word(i),
      n = u32(i + 4),
      p = i + 8,
      end = p + n + (n % 2);
    if (end > len) bad('Truncated WAV chunk.');
    if (tag === 0x666d7420) {
      if (channels || n < 16 || u16(p) !== 1 || u16(p + 14) !== 16)
        bad('Use a standard 16-bit PCM WAV.');
      channels = u16(p + 2);
      rate = u32(p + 4);
      if (
        (channels !== 1 && channels !== 2) ||
        rate < 8000 ||
        rate > 48000 ||
        u16(p + 12) !== 2 * channels ||
        u32(p + 8) !== 2 * channels * rate
      )
        bad('Unsupported WAV dimensions.');
    }
    if (tag === 0x64617461) {
      if (pos !== undefined) bad('Multiple PCM chunks.');
      pos = p;
      size = n;
    }
    i = end;
  }
  if (!channels || !size || size % (2 * channels)) bad('Missing or misaligned PCM samples.');
  const frames = size / (2 * channels);
  if (frames / rate > 240) bad('WAV exceeds four minutes.');
  const buffer = context.createBuffer(channels, frames, rate);
  for (let ch = 0; ch < channels; ch++) {
    const out = buffer.getChannelData(ch);
    for (let j = 0, p = pos + ch * 2; j < frames; j++, p += channels * 2)
      out[j] = v.getInt16(p, true) / 32768;
  }
  return buffer;
}
export async function loadLocalPack(files, context) {
  const list = Array.from(files),
    inputs = new Map();
  if (
    !context ||
    !list.length ||
    list.length > Object.keys(CUES).length + 1 ||
    list.reduce((n, f) => n + f.size, 0) > cap
  )
    bad('No audio support or pack exceeds the local size limit.');
  for (const f of list) {
    if (inputs.has(f.name) || !Number.isFinite(f.size) || f.size < 1 || f.size > 32 * MiB)
      bad('Invalid or duplicate file.');
    inputs.set(f.name, f);
  }
  const manifests = list.filter((f) => /\.json$/i.test(f.name));
  if (manifests.length !== 1 || manifests[0].size > 65536)
    bad('Select one JSON manifest with its WAV files.');
  const rows = verifyManifest(JSON.parse(await manifests[0].text()));
  const names = new Set([...rows.values()].map((r) => r.file));
  if (names.size + 1 !== inputs.size || ![...names].every((name) => inputs.has(name)))
    bad('Select exactly the WAV files listed in the manifest.');
  const buffers = new Map(),
    pack = new Map();
  for (const name of names)
    buffers.set(name, readPcm(await inputs.get(name).arrayBuffer(), context));
  for (const [id, { file, loop }] of rows) {
    const buffer = buffers.get(file);
    const longScene = id === 'MUSIC_YELLOW_INTRO' || id === 'MUSIC_CREDITS';
    if (loop ? loop[1] > buffer.duration : !longScene && buffer.duration > 30)
      bad('Loop exceeds the WAV or the fanfare exceeds 30 seconds: ' + id);
    pack.set(id, { buffer, loop });
  }
  return pack; // All-or-nothing: caller keeps its previous pack if anything above failed.
}
