// This edition's own procedural score, not Game Boy note data, a transcription or a recording.
// These four backing patterns come from the previous browser-edition synth, not the 1999 release.
const progressions = {
  combat: [
    [50, 53, 57, 62],
    [46, 50, 53, 58],
    [48, 52, 55, 60],
    [45, 49, 52, 57],
  ],
  forest: [
    [53, 57, 60, 64],
    [50, 53, 57, 62],
    [48, 55, 60, 64],
    [55, 59, 62, 65],
  ],
  sea: [
    [55, 59, 62, 69],
    [52, 55, 59, 64],
    [48, 52, 55, 62],
    [50, 54, 57, 64],
  ],
  field: [
    [50, 54, 57, 64],
    [45, 52, 57, 61],
    [47, 50, 54, 61],
    [43, 50, 55, 59],
  ],
};
const arp = [1, 2, 3, 2, 1, 3, 2, 0],
  high = [1, 5, 8, 11, 14];
export function scheduleBed(sound, lane, cue, now) {
  const { family, shift, speed } = cue,
    bare = family === 'bare',
    combat = family === 'combat',
    chords = progressions[family] || progressions.field,
    beat = (combat ? 0.205 : bare ? 0.47 : 0.39) / speed;
  if (lane.next < now - 0.2) lane.next = now + 0.02; // A backgrounded tab never queues a backlog.
  while (lane.next < now + 0.24) {
    const k = lane.step % 16,
      p = chords[Math.floor(lane.step / 16) % 4],
      at = lane.next;
    const note = (pitch, delay, dur, amp, voice) =>
      sound.note(pitch + shift, at + delay, dur, amp, voice, 0, lane.gain);
    if (k % 4 === 0) note(p[0] - 12, 0, combat ? 0.42 : 1.42, combat ? 0.071 : 0.054, 'sine');
    if (k % 2 === 0) note(p[arp[k / 2]], 0.012, bare ? 0.94 : 0.66, 0.043, 'triangle');
    const i = high.indexOf(k);
    if (i >= 0 && (!bare || k === 5))
      note(p[[1, 2, 3, 2, 1][i]] + 12, 0, 0.56, combat ? 0.056 : 0.039, 'sine');
    if (combat && k % 4 === 2) sound.rustle(at, 0.09, 1250, 0.16, lane.gain);
    ++lane.step;
    lane.next += beat;
  }
}
const marks = {
  machine: [72],
  heal: [62, 66, 69, 74],
  reward: [55, 62, 67],
  catch: [69, 65, 62, 74],
  flute: [67, 73, 70],
  poof: [],
};
export function playMark(sound, lane, cue, now, offset) {
  if (!Object.hasOwn(marks, cue.family)) return; // Film/credits may use the repeating stand-in up to their end.
  if (cue.family === 'poof' && offset < 0.04) sound.rustle(now, 0.11, 760, 0.18, lane.gain);
  const notes = marks[cue.family],
    span = cue.seconds / (notes.length + 1);
  notes.forEach((n, i) => {
    const at = i * span - offset;
    if (at >= -0.035)
      sound.note(
        n + cue.shift,
        now + Math.max(0, at),
        Math.min(0.39, span * 1.4),
        0.085,
        cue.family === 'flute' ? 'sine' : 'triangle',
        0,
        lane.gain,
      );
  });
}
export const hasMark = (family) => Object.hasOwn(marks, family);
