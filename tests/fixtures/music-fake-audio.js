// A recording stand-in for the Web Audio API: enough of it for the chip voices, with every
// scheduled value kept so that a test can read back what would have sounded and when.
class Param {
  constructor(value = 0) {
    this.value = value;
    this.events = [];
  }
  setValueAtTime(value, time) {
    this.events.push(['set', value, time]);
  }
  linearRampToValueAtTime(value, time) {
    this.events.push(['ramp', value, time]);
  }
  setTargetAtTime(value, time, constant) {
    this.events.push(['target', value, time, constant]);
  }
  cancelScheduledValues(time) {
    this.events.push(['cancel', 0, time]);
  }
}
class Node {
  constructor(ctx, kind) {
    this.ctx = ctx;
    this.kind = kind;
    this.to = [];
    this.connected = true;
    ctx.nodes.push(this);
  }
  connect(target) {
    this.to.push(target);
    return target;
  }
  disconnect() {
    this.connected = false;
  }
}
class Source extends Node {
  start(time) {
    if (this.startTime !== undefined) throw new Error('started twice');
    this.startTime = time;
    this.ctx.started.push(this);
  }
  stop(time) {
    if (this.startTime === undefined) throw new Error('stopped before it started');
    this.stopTime = this.stopTime === undefined ? time : Math.min(this.stopTime, time);
  }
}
export class FakeAudioContext {
  constructor(sampleRate = 44100) {
    this.sampleRate = sampleRate;
    this.currentTime = 0;
    this.state = 'running';
    this.nodes = [];
    this.started = [];
    this.destination = new Node(this, 'destination');
  }
  createGain() {
    const n = new Node(this, 'gain');
    n.gain = new Param(1);
    return n;
  }
  createOscillator() {
    const n = new Source(this, 'oscillator');
    n.frequency = new Param(440);
    n.detune = new Param(0);
    n.setPeriodicWave = (wave) => (n.wave = wave);
    return n;
  }
  createBufferSource() {
    return new Source(this, 'buffer');
  }
  createPeriodicWave(real, imag, options) {
    return { real, imag, options };
  }
  createBuffer(channels, length, rate) {
    const data = new Float32Array(length);
    return { length, duration: length / rate, getChannelData: () => data };
  }
  /** Run the clock forward and let everything that is over end, as a browser would. */
  advance(seconds) {
    this.currentTime += seconds;
    for (const n of this.started)
      if (!n.done && n.stopTime !== undefined && n.stopTime <= this.currentTime) {
        n.done = true;
        n.onended?.();
      }
  }
}
