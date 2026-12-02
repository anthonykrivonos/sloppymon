// Shared by the copy tools, tests/copy.test.js and tools/dialogue-audit: finds where the game
// reads its catalogs and what a call would say. Static analysis only; nothing here runs the game.
import { parse } from 'acorn';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { catalogs } from '../src/locales/catalogs.js';
import { i18n, locale } from '../src/locales/messages.js';
import * as names from '../src/locales/names/index.js';

export const root = fileURLToPath(new URL('../', import.meta.url)).replace(/\/$/, '');
export const areaNames = Object.keys(catalogs);
/** The name lookups of src/locales/names/index.js that take one ID and return display text. */
export const lookups = [
  'speciesName', 'moveName', 'itemName', 'typeName', 'statusName', 'statusCode', 'temperamentName', 'badgeName',
  'badgeShortName', 'personName', 'trainerClassName', 'placeName', 'term', 'displayName',
];
const walkDir = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walkDir(join(dir, d.name)) : [join(dir, d.name)],
  );
/** Every game source file (repo-relative), without tests and without the catalogs themselves. */
export const copySources = (base = root) =>
  walkDir(join(base, 'src'))
    .map((f) => relative(base, f).replaceAll('\\', '/'))
    .filter((f) => /\.m?js$/.test(f) && !/\.test\.m?js$/.test(f) && !f.startsWith('src/locales/'))
    .sort();
/** Every catalog file: [{ area, file, resource }]. */
export const catalogFiles = (base = root) =>
  walkDir(join(base, 'src/locales'))
    .map((f) => relative(base, f).replaceAll('\\', '/'))
    .filter((f) => /\.en\.json$/.test(f))
    .sort()
    .map((file) => ({
      area: file.split('/')[2],
      file,
      resource: JSON.parse(readFileSync(join(base, file), 'utf8')),
    }));
export const parseSource = (text) =>
  parse(text, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
const fixedText = (n) =>
  n?.type === 'Literal' && typeof n.value === 'string'
    ? n.value
    : n?.type === 'TemplateLiteral' && !n.expressions.length
      ? n.quasis[0].value.cooked
      : undefined;

/**
 * What the imports of one file bind: local name → { area } for a `copy` reader or
 * { lookup } for a names lookup. `import { copy as say } from './locales/world/index.js'` and
 * `import { personName } from '../locales/names/index.js'` are both understood.
 */
export function copyBindings(ast) {
  const bound = new Map();
  for (const node of ast.body) {
    if (node.type !== 'ImportDeclaration') continue;
    const area = /(?:^|\/)locales\/([a-z]+)\/index\.js$/.exec(String(node.source.value))?.[1];
    if (!area || !areaNames.includes(area)) continue;
    for (const s of node.specifiers) {
      if (s.type !== 'ImportSpecifier') continue;
      const imported = s.imported.name ?? s.imported.value;
      if (imported === 'copy') bound.set(s.local.name, { area });
      else if (area === 'names' && lookups.includes(imported))
        bound.set(s.local.name, { lookup: imported });
    }
  }
  return bound;
}
/**
 * The English a call expression produces when everything in it is written out:
 * copy('group.key'), copy('group.key', { place: placeName('Pallet Town') }),
 * personName('Mr. Fuji'). undefined when a value is only known at run time.
 */
export function staticCopy(node, bound) {
  const literal = fixedText(node);
  if (literal !== undefined) return literal;
  if (node?.type !== 'CallExpression' || node.callee.type !== 'Identifier') return undefined;
  const use = bound.get(node.callee.name);
  if (!use) return undefined;
  const [first, second] = node.arguments;
  const id = fixedText(first);
  if (id === undefined) return undefined;
  if (use.lookup) return node.arguments.length === 1 ? names[use.lookup](id) : undefined;
  const values = {};
  if (second) {
    if (second.type !== 'ObjectExpression') return undefined;
    for (const p of second.properties) {
      if (p.type !== 'Property' || p.computed) return undefined;
      const v = p.value.type === 'Literal' && typeof p.value.value === 'number'
        ? p.value.value
        : staticCopy(p.value, bound);
      if (v === undefined) return undefined;
      values[p.key.name ?? p.key.value] = v;
    }
  }
  return i18n.t(id, { ...values, ns: use.area, lng: locale });
}
const children = (n) =>
  Object.values(n).flatMap((v) =>
    Array.isArray(v) ? v.filter((k) => k?.type) : v?.type ? [v] : [],
  );
/**
 * Every catalog read in one file:
 *   { file, line, area, key, values, dynamic }   copy('group.key', { … })
 *     key      the literal key, or null when it is computed (dynamic: true);
 *     values   the names of the values given, or null when they are not an object literal.
 *   { file, line, lookup, id }                   personName('Mr. Fuji'); id null when computed.
 */
export function copyUsages(file, ast, bound = copyBindings(ast)) {
  const found = [];
  (function visit(n) {
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && bound.has(n.callee.name)) {
      const use = bound.get(n.callee.name),
        id = fixedText(n.arguments[0]) ?? null,
        line = n.loc.start.line;
      if (use.lookup) found.push({ file, line, lookup: use.lookup, id });
      else {
        const second = n.arguments[1];
        found.push({
          file,
          line,
          area: use.area,
          key: id,
          dynamic: id === null,
          values:
            !second
              ? []
              : second.type === 'ObjectExpression' &&
                  second.properties.every((p) => p.type === 'Property' && !p.computed)
                ? second.properties.map((p) => p.key.name ?? p.key.value)
                : null,
        });
      }
    }
    for (const child of children(n)) visit(child);
  })(ast);
  return found;
}
/** All catalog reads in the game: copyUsages over copySources. */
export function allCopyUsages(base = root) {
  return copySources(base).flatMap((file) =>
    copyUsages(file, parseSource(readFileSync(join(base, file), 'utf8'))),
  );
}
const plural = /_(zero|one|two|few|many|other)$/;
/** {{value}} names a message declares (nested $t(...) references are not values). */
export const placeholders = (message) =>
  [...new Set([...message.matchAll(/{{\s*([^},\s]+)[^}]*}}/g)].map((m) => m[1]))];
/** $t(area:group.key) references inside a message. */
export const nestedKeys = (message) =>
  [...message.matchAll(/\$t\(\s*([a-z]+):([A-Za-z0-9_]+\.[A-Za-z0-9_]+)\s*(?:,[^)]*)?\)/g)].map(
    (m) => ({ area: m[1], key: m[2] }),
  );
/** Every message: [{ area, group, name, key, base, message }]; base drops a plural suffix. */
export function allMessages() {
  const rows = [];
  for (const [area, groups] of Object.entries(catalogs))
    for (const [group, entries] of Object.entries(groups))
      for (const [name, message] of Object.entries(entries)) {
        const key = `${group}.${name}`;
        rows.push({ area, group, name, key, base: key.replace(plural, ''), message });
      }
  return rows;
}
