// bun tools/copy-snapshot.js > /tmp/copy-before.txt      (edit catalogs or code)
// bun tools/copy-snapshot.js > /tmp/copy-after.txt && diff /tmp/copy-before.txt /tmp/copy-after.txt
// Renders every message of every catalog as a player would read it, one per line and sorted:
//   area:group.key<TAB>English
// Nested names are resolved; each {{value}} is filled with ‹value›; a plural message is rendered
// for 1 and for 3. Moving a sentence between files or re-nesting a name must leave its line as
// it was; only a deliberate rewording or rename may change this output.
import { allMessages, placeholders } from './copy-catalog.js';
import { i18n, locale } from '../src/locales/messages.js';

const plural = /_(zero|one|two|few|many|other)$/;
const escape = (s) => s.replaceAll('\\', '\\\\').replaceAll('\t', '\\t').replaceAll('\n', '\\n');
const lines = [];
const seen = new Set();
for (const m of allMessages()) {
  const values = Object.fromEntries(placeholders(m.message).map((name) => [name, `‹${name}›`]));
  if (plural.test(m.key)) {
    if (seen.has(`${m.area}:${m.base}`)) continue;
    seen.add(`${m.area}:${m.base}`);
    for (const count of [1, 3])
      lines.push(`${m.area}:${m.base}{count=${count}}\t${escape(i18n.t(m.base, { ...values, count, ns: m.area, lng: locale }))}`);
  } else lines.push(`${m.area}:${m.key}\t${escape(i18n.t(m.key, { ...values, ns: m.area, lng: locale }))}`);
}
lines.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
process.stdout.write(lines.join('\n') + '\n');
