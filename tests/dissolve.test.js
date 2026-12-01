import { expect, test } from 'bun:test';
import * as T from 'three';
import { fadeNearCamera, nearFade } from '../src/dissolve.js';

test('the near-camera fade fits the shaders three.js really ships for trees, rocks and grass', () => {
  for (const kind of ['standard', 'lambert']) {
    const shader = { fragmentShader: T.ShaderLib[kind].fragmentShader };
    fadeNearCamera(shader, 0.6, 1.5);
    const main = shader.fragmentShader.indexOf('void main()'),
      fade = shader.fragmentShader.indexOf('smoothstep(0.60, 1.50, nearness)');
    expect(fade, kind).toBeGreaterThan(main);
    // The distance it tests is a varying these shaders declare, directly or through a chunk.
    const declared =
      /varying vec3 vViewPosition/.test(shader.fragmentShader) ||
      /varying vec3 vViewPosition/.test(T.ShaderChunk[`lights_${kind}_pars_fragment`] || '');
    expect(declared, kind).toBe(true);
    expect(shader.fragmentShader.match(/discard;/g).length).toBeGreaterThanOrEqual(1);
  }
});
test('a material that cannot take the fade says so instead of silently drawing solid', () => {
  expect(() => fadeNearCamera({ fragmentShader: 'void main() {}' }, 1, 2)).toThrow();
  const a = nearFade(new T.MeshStandardMaterial(), 1.4, 4.2),
    b = nearFade(new T.MeshStandardMaterial(), 0.6, 1.5);
  // Different ranges must not share one compiled program.
  expect(a.customProgramCacheKey()).not.toBe(b.customProgramCacheKey());
});
