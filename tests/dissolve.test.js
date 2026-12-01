import { expect, test } from 'bun:test';
import * as T from 'three';
import { fadeNearCamera, nearFade, sightFocus } from '../src/dissolve.js';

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
test('soft scenery can also clear the line of sight to the player', () => {
  const shader = { fragmentShader: T.ShaderLib.standard.fragmentShader, uniforms: {} };
  fadeNearCamera(shader, 1.4, 4.2, true);
  // The shader declares the uniform it reads and shares the one the world writes to.
  expect(shader.fragmentShader.startsWith('uniform vec3 sightFocus;')).toBe(true);
  expect(shader.uniforms.sightFocus).toBe(sightFocus);
  expect(shader.fragmentShader.indexOf('length(sightFocus)')).toBeGreaterThan(
    shader.fragmentShader.indexOf('void main()'),
  );
  // Without it the shader is the plain near fade: nothing else changes.
  const plain = { fragmentShader: T.ShaderLib.standard.fragmentShader, uniforms: {} };
  fadeNearCamera(plain, 1.4, 4.2);
  expect(plain.fragmentShader).not.toContain('sightFocus');
  expect(plain.uniforms.sightFocus).toBeUndefined();
  // The two kinds must not share one compiled program.
  const a = nearFade(new T.MeshStandardMaterial(), 1.4, 4.2),
    b = nearFade(new T.MeshStandardMaterial(), 1.4, 4.2, true);
  expect(a.customProgramCacheKey()).not.toBe(b.customProgramCacheKey());
  // At rest the focus is the origin, which the shader reads as "cut nothing".
  expect(sightFocus.value.length()).toBe(0);
});
