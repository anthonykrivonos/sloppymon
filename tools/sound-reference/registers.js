// What the original's sound engine writes to the sound chip, and what SloppyMon's Sequencer
// would write, in one form, so that the two can be compared note by note and frame by frame.
// The first comes from an emulator's log of register writes (tools/sound-reference/trace.py),
// the second from the events of src/music/yellow/timing.js. One entry:
//   { 5: { n: [[frame, register, envelope, duty, sweep]], s: [[frame, register]], d: '0123…' },
//     6: { n: [[frame, register, envelope, duty]], s, d },
//     7: { n: [[frame, register, level]], s },
//     8: { n: [[frame, envelope, polynomial]] },
//     end5: frame }
// `n` are the notes (a write that restarts the channel), frames counted from the first note of
// the sound; `s` are changes of pitch inside a note (vibrato, a slide); `d` is the duty of each
// frame from the first note to the last write of a duty; `end5` (calls only) is the frame at
// which channel 5 reads the end of its data and the engine gives the master volume back.

const PULSE = { 5: 0, 6: 5 }; // offset of NRx0 from $FF10

/** An entry from an emulator's writes: [[offset from $FF10, value], …] in order. */
export function fromWrites(writes, { call = false } = {}) {
  // An update of the engine begins with the write of $77 to the master volume by
  // FadeOutAudio (home/vblank.asm). The write that gives the volume back when a call's
  // channel 5 ends comes straight after it, with nothing between: it is no new update.
  const updates = [];
  let prev = -1,
    noted = false,
    restored = null;
  for (const [o, v] of writes) {
    if (o === 20) {
      if (call && prev === 20 && noted && restored === null) restored = updates.length - 1;
      else updates.push([]);
      prev = o;
      continue;
    }
    if ((o === 4 || o === 9 || o === 14 || o === 19) && v & 0x80) noted = true;
    prev = o;
    updates.at(-1)?.push([o, v]);
  }
  const reg = new Array(48).fill(0),
    out = { 5: { n: [], s: [], d: [] }, 6: { n: [], s: [], d: [] }, 7: { n: [], s: [] }, 8: { n: [] } },
    pitch = (base) => ((reg[base + 4] & 7) << 8) | reg[base + 3];
  let first = null;
  updates.forEach((update, u) => {
    const hit = new Set(),
      wrote = new Set();
    for (const [o, v] of update) {
      reg[o] = v;
      wrote.add(o);
      if (v & 0x80 && (o === 4 || o === 9 || o === 14 || o === 19)) hit.add(o);
    }
    if (first === null && hit.size) first = u;
    if (first === null) return;
    const f = u - first;
    for (const c of [5, 6]) {
      const base = PULSE[c];
      if (hit.has(base + 4)) out[c].n.push([f, pitch(base), reg[base + 2], reg[base + 1] >> 6, ...(c === 5 ? [reg[0]] : [])]);
      else if (wrote.has(base + 3) || wrote.has(base + 4)) out[c].s.push([f, pitch(base)]);
      if (wrote.has(base + 1)) while (out[c].d.length <= f) out[c].d.push(null);
      if (wrote.has(base + 1)) out[c].d[f] = reg[base + 1] >> 6;
    }
    if (hit.has(14)) out[7].n.push([f, pitch(10), (reg[12] >> 5) & 3]);
    else if (wrote.has(13) || wrote.has(14)) out[7].s.push([f, pitch(10)]);
    if (hit.has(19)) out[8].n.push([f, reg[17], reg[18]]);
  });
  for (const c of [5, 6]) {
    let last = 0;
    out[c].d = out[c].d.map((v) => (last = v ?? last)).join('');
  }
  if (call) out.end5 = restored === null ? null : restored - first;
  return tidy(out);
}

/** The same entry from the Sequencer's events. */
export function fromEvents(events, { call = false } = {}) {
  const out = { 5: { n: [], s: [], d: [] }, 6: { n: [], s: [], d: [] }, 7: { n: [], s: [] }, 8: { n: [] } };
  let end5 = 0;
  for (const e of events) {
    if (e.k === 'sweep' || e.k === 'pulse') {
      const c = out[e.chan];
      c.n.push([e.frame, e.reg, (e.volume << 4) | e.fade, e.duty, ...(e.chan === 5 ? [e.k === 'sweep' ? e.sweep : null] : [])]);
      for (const [j, r] of e.steps || []) c.s.push([e.frame + j, r]);
      c.last = Math.max(c.last || 0, e.frame + e.frames);
      const turns = new Map(e.duties || []);
      let d = e.duty;
      for (let j = 0; j < e.frames; j++) {
        if (turns.has(j)) d = turns.get(j);
        while (c.d.length < e.frame + j) c.d.push(c.d.at(-1) ?? 0);
        c.d[e.frame + j] = d;
      }
      if (e.chan === 5) end5 = Math.max(end5, e.frame + e.frames);
    } else if (e.k === 'wave') {
      out[7].n.push([e.frame, e.reg, e.level]);
      for (const [j, r] of e.steps || []) out[7].s.push([e.frame + j, r]);
      out[7].last = Math.max(out[7].last || 0, e.frame + e.frames);
    } else if (e.k === 'drum') {
      let f = e.frame;
      for (const s of e.segments) {
        out[8].n.push([f, (s[1] << 4) | s[2], s[3]]);
        f += s[0];
      }
    } else if (e.k !== 'cut') throw new Error(`An event of kind ${e.k}`);
  }
  for (const c of [5, 6]) out[c].d = out[c].d.join('');
  if (call) out.end5 = end5;
  return tidy(out);
}

function tidy(out) {
  // A rest on an effect channel is written as a note with the channel's output switched off
  // (envelope $08), and a silent note in the data is the same thing: neither is a sound.
  const sounds = (envelope) => envelope >> 4 || (envelope & 8 && envelope & 7); // (a volume of 0 that rises is a sound)
  for (const c of [5, 6]) out[c].n = out[c].n.filter((n) => sounds(n[2]));
  out[8].n = out[8].n.filter((n) => sounds(n[1]));
  for (const c of [5, 6, 7, 8]) {
    if (!out[c].n.length) delete out[c];
    else for (const k of ['s', 'd']) if (k in out[c] && !out[c][k].length) delete out[c][k];
  }
  return out;
}

/** Where two entries differ, in words; nothing when they are the same sound. */
export function differences(original, here) {
  const out = [],
    names = { 5: ['frame', 'pitch', 'envelope', 'duty', 'sweep'], 6: ['frame', 'pitch', 'envelope', 'duty'], 7: ['frame', 'pitch', 'level'], 8: ['frame', 'envelope', 'polynomial'] };
  for (const c of [5, 6, 7, 8]) {
    const a = original[c],
      b = here[c];
    if (!a !== !b) {
      out.push(`channel ${c} ${a ? 'sounds only in the original' : 'sounds only here'}`);
      continue;
    }
    if (!a) continue;
    if (a.n.length !== b.n.length) out.push(`channel ${c}: ${a.n.length} notes in the original, ${b.n.length} here`);
    for (let i = 0; i < Math.min(a.n.length, b.n.length); i++)
      names[c].forEach((name, k) => {
        // (a note of the music kind leaves the sweep register as it is: nothing to compare)
        if (b.n[i][k] !== null && a.n[i][k] !== b.n[i][k]) out.push(`channel ${c} note ${i + 1} ${name}: ${a.n[i][k]} in the original, ${b.n[i][k]} here`);
      });
    // (the engine goes on writing a vibrato through a rest after the last note, with the
    // channel's output switched off: those writes are no sound)
    const moves = (a.s || []).filter((s) => b.last === undefined || s[0] < b.last);
    if (JSON.stringify(moves) !== JSON.stringify(b.s || [])) out.push(`channel ${c}: the pitch moves inside its notes differently (${moves.length} moves in the original, ${(b.s || []).length} here)`);
    if (c < 7) {
      // The last note rings after the data has ended: the original's duty is compared for as
      // long as it was written, the rest must stay as it was.
      const da = a.d || '',
        db = b.d || '',
        n = Math.min(da.length, db.length);
      if (da.slice(0, n) !== db.slice(0, n)) out.push(`channel ${c}: the duty differs on ${[...da.slice(0, n)].filter((v, i) => v !== db[i]).length} of ${n} frames`);
    }
  }
  if ('end5' in original && original.end5 !== here.end5) out.push(`channel 5 ends at frame ${original.end5} in the original, ${here.end5} here`);
  return out;
}
