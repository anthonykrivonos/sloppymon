// bun tools/scan-franchise-d.js          prints every place where list D (interface and system,
//                                        docs/copy-split.md) would show the franchise word from a
//                                        literal instead of the names catalog. Clean = no output.
// bun tools/scan-franchise-d.js --ids    lists the internal IDs that contain it and why each stays.
//
// What is scanned, for /pok[eé]/i:
//   every string and template literal of list D's source files (comments are not literals);
//   list D's style sheets and index.html, without their comments;
//   every value of src/locales/ui/*.en.json and src/locales/system/*.en.json outside $t(…)
//   references and {{placeholders}} (key and placeholder names are never shown).
// A literal is an internal ID, not text, when it is
//   key         the catalog key given to copy(), or the name ID given to a names lookup
//               (term, placeName, itemName, …): the lookup returns what is shown;
//   comparison  compared with ===/!==, a switch case, or a property key;
//   cue         a music or sound cue ID in CONSTANT_CASE;
//   name ID     exactly a registered name ID of src/locales/names/ids.json, kept in data and
//               shown only through its lookup;
//   species     a list of species IDs or of their lower-case model keys in which the only hit
//               is the species Slowpoke;
//   kind key    one lower-case identifier (a building kind or its alias);
//   data        a base64 blob.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { catalogFiles, copyBindings, copySources, parseSource, root } from './copy-catalog.js';
import { listOf } from './copy-lists.js';
import { NAME_KEYS } from '../src/locales/names/index.js';

const word = /pok[eé]/i;
const nameIds = new Set(Object.values(NAME_KEYS).flatMap((map) => Object.keys(map)));
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)]));
const oneLine = (s) => s.replace(/\s+/g, ' ').trim();

function classify(n, text, stack, bound) {
  const p = stack.at(-1);
  if (p?.type === 'CallExpression' && p.callee.type === 'Identifier' && bound.has(p.callee.name) && p.arguments[0] === n)
    return bound.get(p.callee.name).lookup ? `key: name ID given to ${p.callee.name}()` : 'key: catalog key given to copy()';
  if (p?.type === 'BinaryExpression' && ['===', '!==', '==', '!='].includes(p.operator)) return 'comparison';
  if (p?.type === 'SwitchCase' && p.test === n) return 'comparison';
  if (p?.type === 'Property' && p.key === n && !p.computed) return 'comparison: property key';
  if (/^[A-Z][A-Z0-9_]*$/.test(text)) return 'cue: cue ID';
  if (nameIds.has(text)) return 'name ID: registered in src/locales/names/ids.json';
  if (!word.test(text.replace(/slowpoke/gi, ''))) return 'species: the species ID Slowpoke or its model key, in data';
  if (/^[a-z0-9]+$/.test(text)) return 'kind key: lower-case identifier';
  if (/^[A-Za-z0-9+/=]{200,}$/.test(text)) return 'data: base64 blob';
  return null;
}

/** { shown: text a player could meet from a literal, ids: internal IDs, each { at, text, why } }. */
export function scanFranchise(base = root) {
  const shown = [],
    ids = [];
  for (const file of copySources(base).filter((f) => listOf(f) === 'd')) {
    const ast = parseSource(readFileSync(join(base, file), 'utf8')),
      bound = copyBindings(ast);
    (function visit(n, stack) {
      if ((n.type === 'Literal' && typeof n.value === 'string') || n.type === 'TemplateLiteral') {
        const text = n.type === 'Literal' ? n.value : n.quasis.map((q) => q.value.cooked ?? '').join('${…}');
        if (word.test(text)) {
          const why = classify(n, text, stack, bound),
            row = { at: `${file}:${n.loc.start.line}`, text: oneLine(text).slice(0, 90), why };
          (why ? ids : shown).push(row);
        }
      }
      stack.push(n);
      for (const v of Object.values(n))
        if (Array.isArray(v)) { for (const k of v) if (k?.type) visit(k, stack); }
        else if (v?.type) visit(v, stack);
      stack.pop();
    })(ast, []);
  }
  const sheets = walk(join(base, 'src'))
    .map((f) => relative(base, f).replaceAll('\\', '/'))
    .filter((f) => f.endsWith('.css') && listOf(f) === 'd')
    .sort();
  for (const file of [...sheets, 'index.html']) {
    const text = readFileSync(join(base, file), 'utf8').replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ' '));
    for (const [i, line] of text.split('\n').entries())
      if (word.test(line)) shown.push({ at: `${file}:${i + 1}`, text: oneLine(line).slice(0, 90), why: null });
  }
  for (const { area, file, resource } of catalogFiles(base).filter((c) => c.area === 'ui' || c.area === 'system'))
    for (const [group, entries] of Object.entries(resource))
      for (const [key, message] of Object.entries(entries))
        if (word.test(message.replace(/\$t\([^)]*\)/g, '').replace(/{{[^}]*}}/g, '')))
          shown.push({ at: `${file} ${group}.${key}`, text: oneLine(message).slice(0, 90), why: null });
  return { shown, ids };
}

if (import.meta.main) {
  const { shown, ids } = scanFranchise();
  for (const r of process.argv.includes('--ids') ? ids : shown) console.log([r.at, r.why, r.text].filter(Boolean).join('\t'));
  process.exitCode = shown.length ? 1 : 0;
}
