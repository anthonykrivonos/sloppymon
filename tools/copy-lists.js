// Which of the four area tasks owns the remaining inline text of a source file (docs/copy-split.md).
// One rule per line, first match wins. Used by tools/copy-lint.js and tests/copy.test.js.
export const lists = {
  a: 'interiors → world (src/locales/world/interiors.en.json)',
  b: 'outdoor world and story → world, story (src/locales/world/copy.en.json, src/locales/story/copy.en.json)',
  c: 'rules and battle → battle, story quests (src/locales/battle/copy.en.json, src/locales/story/quests.en.json)',
  d: 'interface and system → ui, system (src/locales/ui/copy.en.json, src/locales/system/copy.en.json)',
};
const rules = [
  ['a', /^src\/interiors(\/|\.js$)/],
  ['b', /^src\/(towns|atlas|world|expeditions|lavender|hideout|setpieces|trail-survey)\.js$/],
  ['b', /^src\/(story|cast|spinners)\//],
  ['c', /^src\/(core|moves|presentation|center)\//],
  ['c', /^src\/(turn|arena|encounter-scene)\.js$/],
  ['d', /^src\//], // src/ui, interface, main, specimen, fieldbook, music, art, render, opening and the rest
  ['d', /^index\.html$/],
];
export const listOf = (file) => rules.find(([, pattern]) => pattern.test(file))?.[0] ?? null;
