// Controls are a partial update, so e.g. changing reduced motion doesn't reset a device budget.
// No module load depends on a DOM, GL context or device; offline model builders stay usable.
const defaults = {
  low: false,
  reducedMotion: false,
  maxLayers: 8,
  near: 3,
  far: 14,
  extraTriangles: 155000,
};
let quality = Object.freeze({ ...defaults }),
  narrow,
  reduced,
  motionSupplied = false,
  savedReduced = false,
  nextRead = 0;
const devices = new WeakMap();
const changed = (n, old, min, max) => (Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : old);
export function setSurfaceQuality(change = {}) {
  if (typeof change.reducedMotion === 'boolean') motionSupplied = true;
  const q = quality,
    near = changed(change.near, q.near, 0, 500);
  if (
    (change.low ?? q.low) === q.low &&
    (change.reducedMotion ?? q.reducedMotion) === q.reducedMotion &&
    (change.maxLayers ?? q.maxLayers) === q.maxLayers &&
    near === q.near &&
    (change.far ?? q.far) === q.far &&
    (change.extraTriangles ?? q.extraTriangles) === q.extraTriangles
  )
    return q;
  quality = Object.freeze({
    low: change.low ?? q.low,
    reducedMotion: change.reducedMotion ?? q.reducedMotion,
    maxLayers: Math.floor(changed(change.maxLayers, q.maxLayers, 0, 24)),
    near,
    far: Math.max(near + 0.01, changed(change.far, q.far, 0.01, 1000)),
    extraTriangles: Math.floor(changed(change.extraTriangles, q.extraTriangles, 0, 10000000)),
  });
  return quality;
}
export const getSurfaceQuality = () => quality;
export function narrowDevice() {
  narrow ??= globalThis.matchMedia?.('(max-width: 760px)');
  return quality.low || !!narrow?.matches;
}
export function noCoats() {
  reduced ??= globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (narrowDevice() || quality.reducedMotion || reduced?.matches || !quality.maxLayers)
    return true;
  if (motionSupplied || typeof window === 'undefined') return false;
  // A review/specimen view can use the material outside World. Until a caller supplies the
  // game's setting explicitly, respect the same saved toggle as main.js (not just the OS).
  const now = performance.now();
  if (now >= nextRead) {
    nextRead = now + 1000;
    try {
      savedReduced =
        JSON.parse(globalThis.localStorage?.getItem('kanto.field.preferences.v1') || '{}')
          ?.reduced === true;
    } catch {
      savedReduced = false;
    }
  }
  return savedReduced;
}
export function device(renderer) {
  let d = devices.get(renderer);
  if (!d) {
    const gl = renderer.getContext(),
      dbg = gl.getExtension('WEBGL_debug_renderer_info');
    d = {
      soft:
        !!dbg &&
        /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))),
      frame: -1,
      spent: 0,
    };
    devices.set(renderer, d);
  }
  return d;
}
