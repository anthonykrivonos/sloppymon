import { expect, test } from 'bun:test';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { differences, tsv, hash, root, lockPath } from '../tools/dialogue-audit/inventory.js';
import { scanSources } from '../tools/dialogue-audit/sources.js';
import { compare, schema, loadReference } from '../tools/dialogue-audit/reference.js';

const synth = (id, text = 'Wind on the water.', speaker = 'Invented guide', form = 'line') => ({
  id,
  kind: 'narrative',
  form,
  speaker,
  context: 'Invented fixture, not an original game line.',
  source: 'src/demo.js:3',
  text,
  digest: hash(text),
});
const packet = (...entries) => ({ schema, edition: 'GB-YELLOW-EN', entries });
const entry = (r, override = {}) => ({
  candidateId: r.id,
  speaker: r.speaker,
  text: r.text,
  ...override,
});
const temp = (fn) => {
  const d = mkdtempSync(join(tmpdir(), 'kanto-dialogue-test-'));
  try {
    return fn(d);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
};

test('the production scan matches the checked-in inventory, independent of other tests’ trainer registrations', () => {
  const s = Bun.spawnSync([process.execPath, 'tools/dialogue-audit.js', 'check'], {
    cwd: root,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  expect(s.exitCode, s.stderr.toString()).toBe(0);
  const rows = readFileSync(lockPath, 'utf8')
    .split('\n')
    .slice(1)
    .filter(Boolean)
    .map((r) => r.split('\t'));
  const ids = new Set(rows.map((x) => x[0]));
  expect(ids.size).toBe(rows.length);
  for (const id of [
    'out/viridian-oldman/talk',
    'room/rival-home/1/host/talk',
    'room/center-saffron/1/cast/scientist/talk',
    'field/mr-fuji/tower-quiet/result',
    'lavender/home-fuji/first',
    'lavender/home-fuji/repeat',
    'lavender/summit-escort',
    'lavender/purified-zone',
    'room/tower/2/cast/blue/dispatch',
    'celadon/poster/switch',
    'celadon/lift/locked',
    'celadon/key/pickup',
    'celadon/scope/pickup',
    'result/rocket/report',
    'result/catch/report',
    'room/cerulean-cave/2/cast/mewtwo/dispatch',
    'counter/daycare-greeting',
    'service/oak/parcel/out/oak',
    'opening/01',
    'opening/02',
    'pallet/escort/01',
    'room/silph/4/cast/james/appearance',
  ])
    expect(ids.has(id), id).toBe(true);
  expect(rows.find(r => r[0] === 'field/mr-fuji/tower-quiet/result')[2]).toBe('guard');
  expect(rows.find(r => r[0] === 'lavender/home-fuji/first').slice(2,4)).toEqual(['line', 'Mr. Fuji']);
  // The inventory is built with neutral names (tools/dialogue-audit/neutral-names.js): a name that
  // is shown is recorded as the catalog entry it comes from, so no rename moves a row.
  expect(rows.find(r => r[0] === 'celadon/scope/pickup').slice(1,4)).toEqual(['system','line','‹items.silphScope›']);
  for (const r of rows) {
    expect(r).toHaveLength(7);
    expect(r[3].length).toBeGreaterThan(0);
    expect(r[6]).toMatch(/^[a-f0-9]{64}$/);
  }
}, 30000);

test('new JS sinks and newly declared JSON dialogue are indexed without a file allowlist', () =>
  temp((dir) => {
    const src = join(dir, 'src');
    mkdirSync(src);
    writeFileSync(join(src, 'opening.js'), "const cuts=[['Fake place','Dummy','A test cue.']];");
    writeFileSync(join(src, 'main.js'), "const noun={oak:'Test host'};");
    const capture = () => {
      const rows = [];
      scanSources(dir, (id, kind, form, speaker, context, source, text) =>
        rows.push({ id, kind, form, speaker, context, source, digest: hash(text) }),
      );
      return tsv(rows);
    };
    const first = capture();
    writeFileSync(
      join(src, 'new.js'),
      "function scene(){ ui.dialogue('Synthetic actor', 'A new test line.'); }",
    );
    writeFileSync(
      join(src, 'guest.json'),
      '{"id":"stable","speaker":"Invented","text":"A synthetic branch."}',
    );
    const second = capture(),
      added = differences(first, second);
    expect(added.some((x) => x.startsWith('ADDED emit/new/scene/dialog/'))).toBe(true);
    expect(added.some((x) => x.startsWith('ADDED emit/guest/module/declared-text/'))).toBe(true);
    expect(second).toContain('\tsource\tInvented\t');
    writeFileSync(
      join(src, 'guest.json'),
      '{"id":"stable","speaker":"Changed","text":"A synthetic branch."}',
    );
    expect(
      differences(second, capture()).some((x) =>
        x.startsWith('CHANGED emit/guest/module/declared-text/'),
      ),
    ).toBe(true);
    writeFileSync(
      join(src, 'new.js'),
      "function scene(){ ui.dialogue('A different actor', 'A new test line.'); }",
    );
    expect(
      differences(second, capture()).some((x) => x.startsWith('CHANGED emit/new/scene/dialog/')),
    ).toBe(true);
  }));

test('inventory lock notices body, role, condition, source-file, addition and deletion, not a mere line move', () => {
  const a = synth('alpha'),
    b = synth('beta');
  const base = tsv([a]);
  expect(differences(base, tsv([{ ...a, source: 'src/demo.js:99' }]))).toEqual([]);
  for (const change of [
    synth('alpha', 'new words'),
    { ...a, speaker: 'Another' },
    { ...a, context: 'After battle' },
    { ...a, source: 'src/other.js:3' },
  ])
    expect(differences(base, tsv([change]))).toEqual(['CHANGED alpha']);
  expect(differences(base, tsv([b]))).toEqual(['ADDED beta', 'REMOVED alpha']);
  expect(() => differences(tsv([a, a]), base)).toThrow();
});

test('mapped comparisons require exact decoded body AND speaker; no normalization or reference content in a report', () => {
  const a = synth('sample/1', '  Élan\nreturns…', 'Guide'),
    b = synth('sample/2', 'A different sample.');
  let r = compare([a, b], packet(entry(a)));
  expect(r.ok).toBe(true);
  expect(r.stats.untestedEligible).toBe(1);
  for (const text of [
    a.text.trim(),
    a.text.normalize('NFD'),
    a.text.replace('…', '...'),
    a.text.replace('\n', ' '),
    'UNPUBLISHED_TEST_CONTENT',
  ]) {
    r = compare([a, b], packet(entry(a, { text })));
    expect(r.ok).toBe(false);
    expect(r.out).toEqual(['DIFFERENT_BODY sample/1']);
    expect(JSON.stringify(r)).not.toContain(text);
  }
  expect(compare([a], packet(entry(a, { speaker: 'DIFFERENT_PRIVATE_NAME' }))).out).toEqual([
    'DIFFERENT_SPEAKER sample/1',
  ]);
});

test('incomplete mapping, template, hidden branch, original-only event, unknown candidate and invalid edition never get an exact pass', () => {
  const a = synth('known', 'test'),
    src = synth('template', 'x + y', 'Router', 'source'),
    hidden = synth('hidden', 'test', 'Prop', 'guard');
  const r = compare(
    [a, src, hidden],
    packet(
      entry(src),
      entry(hidden),
      entry(a, { candidateId: null }),
      entry(a, { candidateId: 'not-an-id' }),
    ),
  );
  expect(r.ok).toBe(false);
  expect(r.stats).toMatchObject({
    matched: 0,
    untestedEligible: 1,
    unresolved: 2,
    referenceOnly: 1,
    unknown: 1,
  });
  expect(() => compare([a], packet(entry(a), entry(a)))).toThrow();
  expect(() => compare([a], packet())).toThrow();
  expect(() => compare([a], { ...packet(entry(a)), edition: 'RED-BLUE' })).toThrow();
});

test('external UTF-8 JSON only; malformed bytes, repository inputs and parse errors do not leak text', () =>
  temp((d) => {
    const repo = join(d, 'repo');
    mkdirSync(repo);
    const inside = join(repo, 'secret.json'),
      outside = join(d, 'licensed.json');
    writeFileSync(inside, '{}');
    expect(() => loadReference(inside, repo)).toThrow('external');
    writeFileSync(outside, 'PRIVATE_TEST_TEXT');
    expect(() => loadReference(outside, repo)).toThrow('Malformed JSON in external reference.');
    writeFileSync(outside, Buffer.from([0xff, 0xfe]));
    expect(() => loadReference(outside, repo)).toThrow('UTF-8');
    writeFileSync(outside, JSON.stringify(packet(entry(synth('test/1')))));
    expect(loadReference(outside, repo).edition).toBe('GB-YELLOW-EN');
  }));
