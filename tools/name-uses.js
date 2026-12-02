// bun tools/name-uses.js            lists every place in src where the game computes with a
//                                   DISPLAYED name instead of showing it: compares it, cuts it up,
//                                   measures it, searches in it, or uses it as a key. Clean = no
//                                   output. bun tools/name-uses.js --all also lists the allowed.
//
// A displayed name is what a lookup of src/locales/names/index.js returns (speciesName,
// placeName, personName, itemName, term, displayName …). It is whatever the names catalog says
// today and may be renamed to anything, of any length, so the rules, the layout and the lookups
// of the game work with IDs, and a displayed name is only ever shown. Upper and lower case,
// trimming and escaping are still "showing". The value is followed through one `const`.
// tests/rename-proof.test.js runs this with the suite. Static analysis; nothing runs the game.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { copyBindings, copySources, parseSource, root } from './copy-catalog.js';

const shows = new Set(['toUpperCase', 'toLowerCase', 'toLocaleUpperCase', 'toLocaleLowerCase', 'trim', 'trimStart', 'trimEnd', 'normalize', 'toString', 'valueOf']);
const cuts = new Set([
  'split', 'slice', 'substring', 'substr', 'charAt', 'charCodeAt', 'codePointAt', 'at', 'indexOf', 'lastIndexOf', 'includes',
  'startsWith', 'endsWith', 'match', 'matchAll', 'search', 'localeCompare', 'replace', 'replaceAll', 'padEnd', 'padStart', 'length',
]);
const finds = new Set(['get', 'set', 'has', 'add', 'delete', 'indexOf', 'lastIndexOf', 'includes', 'test', 'exec', 'find', 'findIndex', 'filter', 'some', 'every']);
const compares = new Set(['===', '!==', '==', '!=', '<', '>', '<=', '>=', 'in']);

/**
 * Uses that are display after all, each with its reason: `file`, the `use` the scan reports and a
 * piece of the source `line`. An entry that no longer matches anything fails the test.
 */
export const ALLOWED = [];

function useOf(node, stack) {
  // Climb through what is still "showing": case changes and trimming.
  let at = stack.length - 1;
  for (;;) {
    const p = stack[at],
      call = stack[at - 1];
    if (p?.type === 'MemberExpression' && p.object === node && !p.computed && shows.has(p.property.name) && call?.type === 'CallExpression' && call.callee === p) {
      node = call;
      at -= 2;
    } else if (p?.type === 'ParenthesizedExpression' || (p?.type === 'ChainExpression')) {
      node = p;
      at -= 1;
    } else break;
  }
  const p = stack[at],
    gp = stack[at - 1];
  if (!p) return null;
  if (p.type === 'MemberExpression' && p.object === node) {
    if (p.computed) return { use: 'indexed [ ]', node: p };
    if (cuts.has(p.property.name)) return { use: `.${p.property.name}`, node: p };
    return null;
  }
  if (p.type === 'MemberExpression' && p.property === node && p.computed) return { use: 'used as a key', node: p };
  if (p.type === 'Property' && p.key === node && p.computed) return { use: 'used as a key', node: p };
  if (p.type === 'BinaryExpression' && compares.has(p.operator)) return { use: `compared (${p.operator})`, node: p };
  if (p.type === 'SwitchStatement' && p.discriminant === node) return { use: 'switched on', node: p };
  if (p.type === 'SwitchCase' && p.test === node) return { use: 'a switch case', node: p };
  if (p.type === 'NewExpression' && p.callee.type === 'Identifier' && ['RegExp', 'Map', 'Set'].includes(p.callee.name) && p.arguments.includes(node))
    return { use: `new ${p.callee.name}`, node: p };
  if (p.type === 'CallExpression' && p.arguments.includes(node) && p.callee.type === 'MemberExpression' && !p.callee.computed && finds.has(p.callee.property.name))
    return { use: `looked up with .${p.callee.property.name}()`, node: p };
  if (p.type === 'VariableDeclarator' && p.init === node && p.id.type === 'Identifier' && gp?.type === 'VariableDeclaration') return { variable: p.id.name };
  return null;
}

// A function that only hands a displayed name on is a lookup too: `const titleOf = (o) =>
// (o.label ? displayName(o.label) : '')`. Found per file, and across files by its exported name.
const unwrapped = (n) => {
  while (n && (n.type === 'ParenthesizedExpression' || n.type === 'ChainExpression')) n = n.expression;
  return n;
};
function isName(n, lookups) {
  n = unwrapped(n);
  if (!n) return false;
  if (n.type === 'CallExpression') {
    if (n.callee.type === 'Identifier') return lookups.has(n.callee.name);
    return n.callee.type === 'MemberExpression' && !n.callee.computed && shows.has(n.callee.property.name) && isName(n.callee.object, lookups);
  }
  if (n.type === 'ConditionalExpression') return isName(n.consequent, lookups) || isName(n.alternate, lookups);
  if (n.type === 'LogicalExpression') return isName(n.left, lookups) || isName(n.right, lookups);
  return false;
}
const returned = (fn) =>
  fn.body.type !== 'BlockStatement' ? fn.body : fn.body.body.length === 1 && fn.body.body[0].type === 'ReturnStatement' ? fn.body.body[0].argument : null;
function wrappers(ast, lookups) {
  const out = new Map(); // local name → exported?
  for (let grew = true; grew; ) {
    grew = false;
    for (const top of ast.body) {
      const exported = top.type === 'ExportNamedDeclaration',
        d = exported ? top.declaration : top;
      const made = [];
      if (d?.type === 'FunctionDeclaration') made.push([d.id.name, d]);
      if (d?.type === 'VariableDeclaration')
        for (const v of d.declarations) if (v.id.type === 'Identifier' && /Function/.test(v.init?.type || '')) made.push([v.id.name, v.init]);
      for (const [name, fn] of made)
        if (!out.has(name) && isName(returned(fn), new Set([...lookups, ...out.keys()]))) {
          out.set(name, exported);
          grew = true;
        }
    }
  }
  return out;
}

/** [{ file, line, lookup, use, text, allowed }] */
export function nameUses(base = root, files = copySources(base)) {
  const found = [],
    parsed = new Map(),
    shared = new Map(); // file → Set of exported functions that return a displayed name
  for (const file of files) {
    const source = readFileSync(join(base, file), 'utf8'),
      ast = parseSource(source),
      lookups = new Set([...copyBindings(ast)].filter(([, b]) => b.lookup).map(([name]) => name));
    parsed.set(file, { source, ast, lookups });
  }
  const importsOf = (file, ast) => {
    const out = [];
    for (const node of ast.body)
      if (node.type === 'ImportDeclaration' && String(node.source.value).startsWith('.')) {
        const from = join(file, '..', String(node.source.value)).replaceAll('\\', '/');
        for (const sp of node.specifiers) if (sp.type === 'ImportSpecifier') out.push([sp.local.name, from, sp.imported.name]);
      }
    return out;
  };
  for (let round = 0; round < 4; round++)
    for (const [file, p] of parsed) {
      for (const [local, from, imported] of importsOf(file, p.ast)) if (shared.get(from)?.has(imported)) p.lookups.add(local);
      const made = wrappers(p.ast, p.lookups);
      for (const [name, exported] of made) {
        p.lookups.add(name);
        if (exported) shared.set(file, (shared.get(file) || new Set()).add(name));
      }
    }
  for (const file of files) {
    const { source, ast, lookups } = parsed.get(file),
      lines = source.split('\n');
    if (!lookups.size) continue;
    const report = (lookup, use, node) => found.push({ file, line: node.loc.start.line, lookup, use, text: lines[node.loc.start.line - 1].trim().slice(0, 160) });
    (function visit(n, stack) {
      if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && lookups.has(n.callee.name)) {
        const u = useOf(n, stack);
        if (u?.use) report(n.callee.name, u.use, u.node);
        else if (u?.variable) {
          // Follow the constant through the function (or module) it is declared in.
          const scope = [...stack].reverse().find((s) => /Function|Program/.test(s.type));
          (function follow(m, trail) {
            if (m.type === 'Identifier' && m.name === u.variable) {
              const parent = trail.at(-1);
              const declared = parent?.type === 'VariableDeclarator' && parent.id === m;
              const property = (parent?.type === 'MemberExpression' && parent.property === m && !parent.computed) || (parent?.type === 'Property' && parent.key === m && !parent.computed && parent.value !== m);
              if (!declared && !property) {
                const v = useOf(m, trail);
                if (v?.use) report(n.callee.name, `${v.use} (as ${u.variable})`, v.node);
              }
            }
            trail.push(m);
            for (const v of Object.values(m))
              if (Array.isArray(v)) { for (const k of v) if (k?.type) follow(k, trail); }
              else if (v?.type) follow(v, trail);
            trail.pop();
          })(scope, []);
        }
      }
      stack.push(n);
      for (const v of Object.values(n))
        if (Array.isArray(v)) { for (const k of v) if (k?.type) visit(k, stack); }
        else if (v?.type) visit(v, stack);
      stack.pop();
    })(ast, []);
  }
  for (const f of found) f.allowed = ALLOWED.find((a) => a.file === f.file && a.use === f.use && f.text.includes(a.line))?.why ?? null;
  return found;
}

if (import.meta.main) {
  const all = nameUses(),
    open = all.filter((f) => !f.allowed);
  for (const f of process.argv.includes('--all') ? all : open) console.log(`${f.file}:${f.line}\t${f.lookup} ${f.use}${f.allowed ? `\tallowed: ${f.allowed}` : ''}\n\t${f.text}`);
  console.error(open.length ? `${open.length} places compute with a displayed name.` : `Clean: ${all.length} allowed uses.`);
  process.exitCode = open.length ? 1 : 0;
}
