// bun run copy:review > /tmp/sloppymon-copy.csv
// Every English message of the game for review: catalog, id, English, placeholders, used in.
// It reads the catalogs directly; there is no second, hand-kept inventory of the copy.
//   used in   where the game reads the message: file:line of each copy('…') call, the name
//             lookups that reach it through an ID (personName('Mr. Fuji')), and the messages of
//             other catalogs that nest it ($t(names:species.cubone)).
import { allCopyUsages, allMessages, nestedKeys, placeholders } from './copy-catalog.js';
import { NAME_KEYS } from '../src/locales/names/index.js';

const usages = allCopyUsages();
const messages = allMessages();
const idOf = new Map(); // names path → IDs that resolve to it
for (const map of Object.values(NAME_KEYS))
  for (const [id, path] of Object.entries(map)) idOf.set(path, [...(idOf.get(path) || []), id]);
const nestedBy = new Map(); // "area:group.key" → messages that nest it
for (const m of messages)
  for (const n of nestedKeys(m.message)) {
    const at = `${n.area}:${n.key}`;
    nestedBy.set(at, [...(nestedBy.get(at) || []), `${m.area}:${m.key}`]);
  }
const rows = [['catalog', 'id', 'English', 'placeholders', 'used in']];
for (const m of messages) {
  const where = usages
    .filter((u) =>
      u.area
        ? u.area === m.area && (u.key === m.key || u.key === m.base)
        : m.area === 'names' &&
          (u.lookup === 'term' ? `terms.${u.id}` === m.key : (idOf.get(m.key) || []).includes(u.id)),
    )
    .map((u) => `${u.file}:${u.line}`);
  const nests = (nestedBy.get(`${m.area}:${m.key}`) || []).map((k) => `in ${k}`);
  rows.push([m.area, m.key, m.message, placeholders(m.message).join(', '), [...where, ...nests].join('; ')]);
}
process.stdout.write(
  rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\n') + '\n',
);
