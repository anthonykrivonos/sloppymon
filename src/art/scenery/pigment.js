import { Color } from 'three';

// Only authored CSS/hex samples cross the sRGB boundary. Attributes, mixes, ramp stops
// and prepainted model parts are all linear reflectance. Never send them through CSS again.
const samples = new Map();
export function pigment(sample) {
  const value = sample?.color ?? sample;
  if (value?.isColor) return value;
  if (!samples.has(value)) samples.set(value, new Color(value));
  return samples.get(value);
}
export const tint = (a, b, t) => pigment(a).clone().lerp(pigment(b), t);
export const components = (sample) => pigment(sample).toArray();
