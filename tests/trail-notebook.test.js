import { test, expect } from 'bun:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { createGame } from '../src/core/game.js';
import { fieldBook } from '../src/fieldbook.js';
import { createObserver, fileSurvey, pageCount, readSurvey } from '../src/trail-survey.js';
import { studySight } from '../src/survey-sight.js';
import { notebookPage } from '../src/ui/trail-notebook.js';
import * as N from '../src/locales/names/index.js';
const bold = { temperament: 'Bold', species: 'Rattata', behavior: 'chase', speed: 3 },
  curious = { temperament: 'Curious', species: 'Rattata', behavior: 'follow', speed: 1.2 },
  timid = { temperament: 'Timid', species: 'Caterpie', behavior: 'flee', speed: 1 },
  calm = { temperament: 'Calm', species: 'Mankey', behavior: 'watch', speed: 0 };
const yes = () => true,
  area = () => 'Route 1';
function view(o, b, e, frames = 24, vis = yes, dt = 1 / 30) {
  const notes = [];
  for (let i = 0; i < frames; i++) {
    const k = o.step(b, [e], dt, vis, area);
    if (k) notes.push(k);
  }
  return notes;
}
test('observations require the actual behaviour, locomotion for moving notes, and a sustained view of one individual', () => {
  const b = readSurvey(),
    o = createObserver();
  for (const e of [
    { ...bold, behavior: 'alert' },
    { ...bold, behavior: 'watch' },
    { ...bold, speed: 0 },
    { ...timid, behavior: 'roam' },
    { ...bold, temperament: 'unknown' },
  ])
    expect(view(o, b, e)).toEqual([]);
  expect(view(o, b, bold, 6)).toEqual([]);
  expect(view(o, b, bold, 9, () => false)).toEqual([]);
  expect(view(o, b, bold, 6)).toEqual([]);
  o.reset();
  for (let i = 0; i < 12; i++) expect(view(o, b, { ...bold }, 3)).toEqual([]);
  expect(pageCount(b)).toBe(0);
  expect(view(o, b, bold)).toEqual(['Bold']);
  expect(view(o, b, { ...bold, species: 'Mankey' })).toEqual([]);
  expect(view(o, b, curious)).toEqual(['Curious']);
  expect(b.pages.Bold).toEqual({ species: 'Rattata', place: 'Route 1' });
  expect(b.pages.Curious.species).toBe('Rattata');
});
test('zero clocks, suspension and fabricated species/locations do not generate observations', () => {
  const b = readSurvey(),
    o = createObserver();
  for (const dt of [0, -1, 3, Infinity, NaN]) expect(view(o, b, bold, 60, yes, dt)).toEqual([]);
  for (let i = 0; i < 35; i++)
    o.step(b, [bold, { ...timid, species: 'MissingNo' }], 1 / 30, yes, () => '<unlisted>');
  expect(pageCount(b)).toBe(0);
  expect(view(o, b, calm)).toEqual(['Calm']);
  expect(view(o, b, timid)).toEqual(['Timid']);
});
test('four honest notes survive save normalization; a legacy game never invents sightings from a party or a dex', () => {
  const game = createGame(),
    before = JSON.stringify(game),
    b = fieldBook().survey,
    o = createObserver();
  for (const e of [bold, curious, timid, calm]) view(o, b, e);
  expect(pageCount(b)).toBe(4);
  expect(fieldBook(JSON.parse(JSON.stringify({ survey: b }))).survey).toEqual(b);
  expect(JSON.stringify(game)).toBe(before);
  expect(fieldBook({}).survey).toEqual({ pages: {}, filed: false });
  expect(
    readSurvey({
      pages: {
        Bold: { species: '<name>', place: 'Route 1' },
        Curious: { species: 'Pidgey', place: '<script>' },
        Timid: { species: 'Caterpie', place: 'Viridian Forest', extra: 99 },
        unknown: {},
      },
      filed: true,
    }),
  ).toEqual({ pages: { Timid: { species: 'Caterpie', place: 'Viridian Forest' } }, filed: false });
});
test('only registered, complete and successfully saved reports get one stamp; no mechanical reward, including on retry', () => {
  const b = readSurvey(),
    o = createObserver(),
    g = createGame();
  let writes = 0;
  const save = () => {
    writes++;
    return true;
  };
  expect(fileSurvey(b, g, save)).toBe(null);
  for (const e of [bold, curious, timid, calm]) view(o, b, e);
  expect(fileSurvey(b, g, save)).toBe(null);
  g.flags.dex = true;
  g.battle = {};
  expect(fileSurvey(b, g, save)).toBe(null);
  g.battle = null;
  const pre = JSON.stringify(g);
  expect(fileSurvey(b, g, () => false)).toBe(false);
  expect(b.filed).toBe(false);
  expect(fileSurvey(b, g, save)).toBe(true);
  expect(writes).toBe(1);
  const recovered = fieldBook({ survey: b }).survey;
  expect(fileSurvey(recovered, g, save)).toBe(null);
  expect(writes).toBe(1);
  expect(recovered.filed).toBe(true);
  expect(JSON.stringify(g)).toBe(pre);
});
test('the camera, solid obstacles, terrain, distance and actor visibility gate a field note', () => {
  const cam = new PerspectiveCamera(52, 1, 0.1, 100);
  cam.position.set(0, 2, 5);
  cam.lookAt(0, 0.3, 0);
  cam.updateMatrixWorld();
  const w = { cam, wildTime: 3, sets: { blocked: () => false } },
    player = { x: 0, z: 0 };
  const e = {
    ...bold,
    x: 0,
    z: 0,
    hidden: 0,
    obj: { visible: true, position: new Vector3(0, 0, 0) },
  };
  expect(studySight(w, player, e, () => 0)).toBe(true);
  w.sets.blocked = (_x, z) => z > 2 && z < 3;
  expect(studySight(w, player, e, () => 0)).toBe(false);
  w.sets.blocked = () => false;
  expect(studySight(w, player, e, (_x, z) => (z > 2 && z < 3 ? 9 : 0))).toBe(false);
  for (const mut of [
    { hidden: 7 },
    { x: 9 },
    { obj: { visible: false } },
    { obj: { visible: true, position: new Vector3(0, 0, 8) } },
    { obj: { visible: true, position: new Vector3(8, 0, 0) } },
  ])
    expect(studySight(w, player, { ...e, ...mut }, () => 0)).toBe(false);
});
test('the notebook presents leads, individual field records and the filed seal distinctly even without colour', () => {
  expect(notebookPage()).toContain('0 / 4 field notes');
  const b = readSurvey(),
    o = createObserver();
  for (const e of [bold, curious, timid, calm]) view(o, b, e);
  let html = notebookPage({ field: { survey: b } });
  expect(html).toContain('4 / 4 field notes');
  expect(html).toContain(`Ready for ${N.personName('Oak')}`);
  expect(html).toContain(`A ${N.speciesName('Rattata')} gave chase.`);
  expect(html).toContain(`A ${N.speciesName('Rattata')} followed at a distance.`);
  b.filed = true;
  html = notebookPage({ field: { survey: b } });
  expect(html).toContain(`Filed by ${N.personName('Professor Oak')}`);
});
