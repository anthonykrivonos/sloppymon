// Which of the four area tasks owns the remaining inline text of a source file (docs/copy-split.md).
// First match wins. Used by tools/copy-lint.js and tests/copy.test.js.
export const lists = {
  a: 'town interiors → src/locales/world/interiors.en.json',
  b: 'outdoor world and story, Tower and Hideout rooms → src/locales/world/copy.en.json, src/locales/story/copy.en.json',
  c: 'rules, battle, gyms and trainers, Center, presentation → src/locales/battle/copy.en.json, src/locales/story/quests.en.json, src/locales/world/gyms.en.json',
  d: 'interface and system → src/locales/ui/copy.en.json, src/locales/system/copy.en.json',
};
const rules = [
  ['c', /^src\/interiors\/(gym-[a-z]+|gymkit|trainers|league|guardians|hall|hallkit|halls-[a-z]+)\.js$/],
  ['b', /^src\/interiors\/(tower|tower-upper|tower-signs|hideout-wings|spinner-floor)\.js$/],
  ['a', /^src\/interiors(\/|\.js$)/],
  ['b', /^src\/(towns|atlas|world|expeditions|lavender|hideout|setpieces|trail-survey)\.js$/],
  ['b', /^src\/(story|cast|spinners)\//],
  ['c', /^src\/(core|moves|presentation|center)\//],
  ['c', /^src\/(turn|arena|encounter-scene)\.js$/],
  ['d', /^src\//], // src/ui, interface, main, specimen, fieldbook, music, art, render, opening and the rest
  ['d', /^index\.html$/],
];
export const listOf = (file) => rules.find(([, pattern]) => pattern.test(file))?.[0] ?? null;
