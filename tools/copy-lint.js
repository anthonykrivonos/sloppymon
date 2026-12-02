// bun tools/copy-lint.js            every finding: file:line<TAB>rule<TAB>text; exit 1 when a finding is not in a baseline
// bun tools/copy-lint.js --report   write docs/copy-lint-report.tsv (file, line, rule, text)
// bun tools/copy-lint.js --baseline a|b|c|d|all   rewrite docs/copy-lint-baseline-<list>.tsv from the tree
// bun tools/copy-lint.js --strict   also fail when a baseline lists text that is no longer there
//
// Inline-text lint: player-facing English belongs in src/locales, not in the source. A finding
// is a string or template literal in src/**/*.js (tests and catalogs excluded) that
//   prose   reads like words: two or more words of letters with a space between them;
//   markup  is HTML with text between its tags, or an aria-label/title/alt/placeholder value;
//   word    is one word in capitals or with a capital (a menu label such as 'FIGHT' or 'Back');
//   sink    is written straight to the screen: assigned to textContent/innerHTML/title/placeholder,
//           set as aria-label/title/alt/placeholder, or passed to dialog/say/toast/area/prompt.
// Not findings: registered name IDs (src/locales/names/ids.json) outside a sink, catalog keys,
// thrown errors and console text, comparisons, import paths, property keys, CSS/DOM selectors,
// shader source, SVG path data and lists of lowercase identifiers. What remains and is truly
// not copy goes in docs/copy-lint-allow-<list>.tsv with a reason.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { copyBindings, copySources, parseSource, root } from './copy-catalog.js';
import { listOf, lists } from './copy-lists.js';
import { NAME_KEYS } from '../src/locales/names/index.js';

export const reportPath = 'docs/copy-lint-report.tsv';
export const baselinePath = (list) => `docs/copy-lint-baseline-${list}.tsv`;
export const allowPath = (list) => `docs/copy-lint-allow-${list}.tsv`;

const ids = new Set(Object.values(NAME_KEYS).flatMap((map) => Object.keys(map)));
const sinkProps = new Set(['textContent', 'innerHTML', 'innerText', 'title', 'placeholder', 'alt', 'ariaLabel']);
const sinkAttrs = new Set(['aria-label', 'title', 'alt', 'placeholder', 'aria-description']);
const sinkCalls = new Set(['dialog', 'dialogue', 'say', 'toast', 'area', 'prompt']);
const quietCalls = new Set([
  'Error', 'TypeError', 'RangeError', 'SyntaxError', 'assert', 'require', 'querySelector', 'querySelectorAll',
  'getElementById', 'createElement', 'createElementNS', 'closest', 'matches', 'matchMedia', 'getContext',
  'addEventListener', 'removeEventListener', 'dispatchEvent', 'setProperty', 'getPropertyValue', 'getAttribute',
  'removeAttribute', 'hasAttribute', 'toggleAttribute', 'add', 'remove', 'toggle', 'contains', 'includes',
  'startsWith', 'endsWith', 'indexOf', 'split', 'join', 'replace', 'replaceAll', 'match', 'test', 'getItem',
  'setItem', 'removeItem', 'getObjectByName', 'hasOwn', 'has', 'get', 'define', 'postMessage', 'URL',
  'RegExp', 'getUniformLocation', 'getAttribLocation', 'getExtension', 'padStart', 'padEnd', 'localeCompare',
  'toLocaleString', 'normalize', 'Euler', 'reorder', 'Symbol', 'CustomEvent', 'Event', 'fetch', 'importScripts', 'setPointerCapture',
]);
const quietObjects = new Set(['console', 'classList', 'dataset', 'style', 'localStorage', 'sessionStorage', 'performance', 'Math', 'JSON', 'Object', 'Number']);
const quietProps = new Set(['className', 'id', 'type', 'name', 'font', 'fillStyle', 'strokeStyle', 'textAlign', 'textBaseline', 'lineCap', 'lineJoin', 'cssText', 'src', 'href', 'rel', 'role', 'htmlFor', 'value', 'colorSpace', 'globalCompositeOperation', 'filter', 'display', 'cursor', 'position', 'transform', 'background', 'backgroundColor', 'width', 'height', 'kind', 'key', 'code', 'tag', 'cls', 'op', 'mode', 'state', 'stage', 'phase', 'easing', 'direction']);
const keyNames = new Set(['Enter', 'Space', 'Escape', 'Tab', 'Backspace', 'Shift', 'Control', 'Alt', 'Meta', 'Delete', 'Home', 'End', 'Insert', 'Clear', 'Dead', 'Process', 'Unidentified', 'Object', 'Array', 'String', 'Number', 'Boolean', 'Function', 'Module', 'Literal', 'Property', 'Identifier', 'Group', 'Mesh', 'Float', 'Linear', 'Nearest', 'Infinity']);
const techWords = new Set(['XYZ', 'XZY', 'YXZ', 'YZX', 'ZXY', 'ZYX', 'NFC', 'NFD', 'NFKC', 'NFKD', 'RGB', 'RGBA', 'GET', 'POST', 'PUT', 'HEAD', 'RIFF', 'WAVE', 'PCM', 'UTF', 'NE', 'NW', 'SE', 'SW']);
const word = /\p{L}{2,}/u;
const twoWords = /\p{L}{2,}[’']?\p{L}*[,.;:!?…]?\s+[(“‘"']?\p{L}{2,}/u;
const shader = /(#(define|undef|include|ifdef|ifndef|endif|if|else|extension|version)\b)|\b(void\s+main|gl_(Position|FragColor|FragCoord)|uniform\s+\w+|varying\s+\w+|attribute\s+\w+|vec[234]\s*\(|precision\s+(high|medium|low)p|texture2D)\b|\bfloat\s+\w+\s*=|\bvec[234]\s+\w+/;
const codeLike = /[;{}]\s*$|\w+\(\s*\w[^)]*\)\s*;|[*+\-/]=\s|\b(directLight|geometryPosition|sampler2D|smoothstep|gl_\w+)\b/;
const pathData = /^[\sMmLlHhVvCcSsQqTtAaZz0-9.,+-]+$/;
const cssish = /^[a-z-]+\s*:\s*[^;]+;?$|^@?[\w.#\-\[\]="':>*,\s()]+\{|^\s*(translate|rotate|scale|rgba?|hsla?|url|calc|var|linear-gradient|radial-gradient)\(/;
const idToken = /^[a-z0-9][a-z0-9:_.#%()\/+*=,-]*$/;
const lowerIdList = (s) => {
  const tokens = s.trim().split(/\s+/);
  if (!tokens.every((t) => idToken.test(t))) return false;
  return tokens.length >= 8 || tokens.some((t) => /[-_:./#0-9=()]/.test(t));
};
// A string without a capital or punctuation is an identifier or a list of them ('raichu body',
// 'normal ice rock') unless it reads as a clause ('joined your party', 'not recorded').
const functionWords = new Set('a an the your you to of in is was are were and or for with not no on at it its this that from by be been has have had can will would but so up out into than then all here there now yet still off over under again already please do does did'.split(' '));
const lowerNames = (s) => !/[\p{Lu}.!?…,;:’'“”"()]/u.test(s) && !s.split(/\s+/).some((t) => functionWords.has(t));
// A table written as text whose every entry is a registered name ID is data, not copy:
// 'Thunder Shock>Thunderbolt@14', 'Mankey Primeape Spearow', 'Bulbasaur 0.7, Ivysaur 1'.
function idList(s) {
  const strip = (t) => t.replace(/@\d+$/, '').replace(/\s+[\d.]+$/, '').trim();
  const parts = s.split(/[>|,\n]+/).map(strip).filter(Boolean);
  if (parts.length && parts.every((t) => ids.has(t))) return true;
  const tokens = s.split(/[\s,]+/).filter((t) => t && !/^[\d.]+$/.test(t));
  return tokens.length >= 2 && tokens.every((t) => ids.has(t));
}
const oneLine = (s) => s.replace(/\s+/g, ' ').trim();
const fixedText = (n) =>
  n.type === 'Literal' ? (typeof n.value === 'string' ? n.value : undefined) : n.quasis.map((q) => q.value.cooked ?? '').join('\u0001');
const calleeName = (c) => (c?.type === 'Identifier' ? c.name : c?.type === 'MemberExpression' && !c.computed ? c.property.name : undefined);
const calleeObject = (c) => (c?.type === 'MemberExpression' ? (c.object.name ?? c.object.property?.name) : undefined);

/** The text between the tags of an HTML fragment, and its speakable attribute values. */
function markupText(s) {
  const parts = [];
  for (const m of s.matchAll(/\b(aria-label|title|alt|placeholder|aria-description)\s*=\s*"([^"]*)"/g)) parts.push(m[2]);
  // An SVG drawing has no words, except in <title> and <text>.
  const body = s
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<(path|circle|rect|ellipse|line|polygon|polyline|g|defs|use|stop|linearGradient|radialGradient|clipPath|mask|filter|fe\w+)\b[^>]*>/g, ' ')
    .replace(/<[^>]*>/g, '\u0002');
  for (const piece of body.split('\u0002')) parts.push(piece);
  return parts.map((p) => p.replace(/&[a-z#0-9]+;/gi, ' ')).filter((p) => word.test(p.replace(/\u0001/g, ' ')));
}
function classify(text, isTemplate) {
  const plain = text.replace(/\u0001/g, ' ');
  if (!word.test(plain)) return null;
  if (shader.test(plain) || pathData.test(plain) || codeLike.test(plain)) return null;
  if (/<\/?[a-zA-Z][^>]*>/.test(plain)) return markupText(text).length ? 'markup' : null;
  if (techWords.has(plain.trim())) return null;
  const s = plain.trim();
  if (cssish.test(s) || lowerIdList(s) || idList(s)) return null;
  if (/^(https?:|data:|\.{0,2}\/)|\.(js|css|json|png|jpg|webp|svg|txt|html|glb)$/.test(s)) return null;
  if (twoWords.test(s)) return lowerNames(s) ? null : 'prose';
  if (/^\p{Lu}[\p{Lu}\p{M}é’'.!?…-]+$/u.test(s) && /\p{Lu}{2}/u.test(s) && !/^[A-Z]+(_[A-Z0-9]+)+$/.test(s)) return 'word';
  if (!isTemplate && /^\p{Lu}\p{Ll}{2,}[.!?…:]?$/u.test(s) && !keyNames.has(s)) return 'word';
  return null;
}
function readAllow(base) {
  const allow = { file: new Set(), decl: new Set(), text: new Set() };
  for (const list of Object.keys(lists)) {
    const path = join(base, allowPath(list));
    if (!existsSync(path)) continue;
    for (const line of readFileSync(path, 'utf8').split('\n')) {
      if (!line.trim() || line.startsWith('#') || line.startsWith('file\t')) continue;
      const [file, kind, value, reason] = line.split('\t');
      if (!allow[kind] || !reason?.trim()) throw new Error(`${allowPath(list)}: need file, kind (file|decl|text), value and a reason: ${line}`);
      if (listOf(file) !== list) throw new Error(`${allowPath(list)}: ${file} belongs to list ${listOf(file)}`);
      allow[kind].add(kind === 'file' ? file : `${file}\t${value}`);
    }
  }
  return allow;
}
/** Findings of one source text: [{ file, line, rule, text }]. */
export function lintSource(file, source, allow = { file: new Set(), decl: new Set(), text: new Set() }) {
  if (allow.file.has(file)) return [];
  const ast = parseSource(source),
    bound = copyBindings(ast),
    found = [];
  const push = (node, rule, text) => {
    const shown = oneLine(text.replace(/\u0001/g, '${…}'));
    if (allow.text.has(`${file}\t${shown}`)) return;
    found.push({ file, line: node.loc.start.line, rule, text: shown });
  };
  function sinkOf(n, stack) {
    // Climb through the expressions that only pass a string on: a ? b : c, a || b, `${x}`, a + b.
    let child = n;
    for (let i = stack.length - 1; i >= 0; i--) {
      const p = stack[i];
      if (p.type === 'ConditionalExpression' && child !== p.test) child = p;
      else if (p.type === 'LogicalExpression' || (p.type === 'BinaryExpression' && p.operator === '+')) child = p;
      else if (p.type === 'TemplateLiteral' || p.type === 'ParenthesizedExpression') child = p;
      else if (p.type === 'AssignmentExpression' && p.right === child)
        return p.left.type === 'MemberExpression' && !p.left.computed && sinkProps.has(p.left.property.name);
      else if (p.type === 'CallExpression' && p.arguments.includes(child)) {
        const name = calleeName(p.callee);
        if (sinkCalls.has(name)) return true;
        if (name === 'setAttribute' && p.arguments[1] === child) {
          const attr = p.arguments[0];
          return attr.type === 'Literal' && sinkAttrs.has(attr.value);
        }
        return false;
      } else return false;
    }
    return false;
  }
  function quiet(n, stack) {
    const p = stack.at(-1),
      g = stack.at(-2);
    if (!p) return true;
    if (p.type === 'ImportDeclaration' || p.type === 'ExportNamedDeclaration' || p.type === 'ExportAllDeclaration' || p.type === 'ImportExpression') return true;
    if (p.type === 'ExpressionStatement') return true; // a directive
    if (p.type === 'Property' && p.key === n && !p.computed) return true;
    if (p.type === 'MemberExpression' && p.property === n) return true;
    if (p.type === 'BinaryExpression' && ['===', '!==', '==', '!=', 'in', 'instanceof', '<', '>', '<=', '>='].includes(p.operator)) return true;
    if (p.type === 'SwitchCase' && p.test === n) return true;
    if (p.type === 'TaggedTemplateExpression') return true;
    if (p.type === 'AssignmentExpression' && p.right === n && p.left.type === 'MemberExpression' && !p.left.computed && (quietProps.has(p.left.property.name) || calleeObject({ type: 'MemberExpression', object: p.left.object }) === 'style' || p.left.object.property?.name === 'style' || p.left.object.property?.name === 'dataset')) return true;
    if (p.type === 'CallExpression' || p.type === 'NewExpression') {
      const name = calleeName(p.callee),
        owner = calleeObject(p.callee);
      if (p.arguments.includes(n)) {
        if (p.callee.type === 'Identifier' && bound.has(name)) return true; // a catalog key or a name ID
        if (quietObjects.has(owner) || p.callee.object?.property?.name === 'classList') return true;
        if (quietCalls.has(name) && !(name === 'join' || name === 'replace' || name === 'replaceAll' || name === 'padStart' || name === 'padEnd')) return true;
        if (name === 'setAttribute' && p.arguments[0] === n) return true;
        if (name === 'setAttribute' && p.arguments[1] === n && p.arguments[0].type === 'Literal' && !sinkAttrs.has(p.arguments[0].value)) return true;
      }
    }
    if (p.type === 'ThrowStatement' || (g?.type === 'ThrowStatement' && p.type !== 'CallExpression')) return true;
    if (stack.some((a) => a.type === 'ThrowStatement')) return true;
    return false;
  }
  const declOf = (stack) => {
    for (const a of stack) {
      if (a.type === 'VariableDeclarator' && a.id.type === 'Identifier' && allow.decl.has(`${file}\t${a.id.name}`)) return true;
      if (a.type === 'FunctionDeclaration' && a.id && allow.decl.has(`${file}\t${a.id.name}`)) return true;
      if (a.type === 'Property' && !a.computed && allow.decl.has(`${file}\t${a.key.name ?? a.key.value}`)) return true;
    }
    return false;
  };
  (function visit(n, stack) {
    if ((n.type === 'Literal' && typeof n.value === 'string') || n.type === 'TemplateLiteral') {
      const text = fixedText(n);
      if (text !== undefined && word.test(text) && !quiet(n, stack) && !declOf(stack)) {
        const sink = sinkOf(n, stack);
        const isId = n.type === 'Literal' && ids.has(text);
        const rule = sink ? 'sink' : isId ? null : classify(text, n.type === 'TemplateLiteral');
        // Markup is reported text node by text node, so that a change to the tags around a
        // sentence, or to the values put into it, does not make the sentence look new.
        const tagged = /<\/?[a-zA-Z][^>]*>/.test(text);
        if (rule === 'markup' || (rule === 'sink' && tagged)) for (const piece of markupText(text)) push(n, 'markup', piece);
        else if (rule) push(n, rule, text);
      }
    }
    stack.push(n);
    for (const v of Object.values(n))
      if (Array.isArray(v)) { for (const k of v) if (k?.type) visit(k, stack); }
      else if (v?.type) visit(v, stack);
    stack.pop();
  })(ast, []);
  return found;
}
/** Findings of the whole game, in file and line order. */
export function lintAll(base = root) {
  const allow = readAllow(base);
  return copySources(base).flatMap((file) => lintSource(file, readFileSync(join(base, file), 'utf8'), allow));
}
const tally = (rows) => {
  const m = new Map();
  for (const r of rows) m.set(`${r.file}\t${r.text}`, (m.get(`${r.file}\t${r.text}`) || 0) + 1);
  return m;
};
export function readBaseline(list, base = root) {
  const path = join(base, baselinePath(list)),
    m = new Map();
  if (!existsSync(path)) return m;
  for (const line of readFileSync(path, 'utf8').split('\n').slice(1)) {
    if (!line) continue;
    const [file, count, ...text] = line.split('\t');
    m.set(`${file}\t${text.join('\t')}`, Number(count));
  }
  return m;
}
/** { fresh: findings not covered by a baseline, stale: baseline entries no longer found, counts } */
export function compareBaselines(findings = lintAll(), base = root) {
  const fresh = [],
    stale = [],
    counts = {};
  for (const list of Object.keys(lists)) {
    const mine = findings.filter((f) => listOf(f.file) === list),
      now = tally(mine),
      then = readBaseline(list, base);
    counts[list] = { findings: mine.length, baseline: [...then.values()].reduce((a, b) => a + b, 0), files: new Set(mine.map((f) => f.file)).size };
    for (const [key, n] of now) {
      const allowed = then.get(key) || 0;
      if (n > allowed) fresh.push(...mine.filter((f) => `${f.file}\t${f.text}` === key).slice(allowed));
    }
    for (const [key, n] of then) if ((now.get(key) || 0) < n) stale.push({ list, key, extra: n - (now.get(key) || 0) });
  }
  return { fresh, stale, counts };
}
function writeBaseline(list, findings) {
  const rows = [...tally(findings.filter((f) => listOf(f.file) === list))]
    .map(([key, n]) => { const [file, ...text] = key.split('\t'); return [file, n, text.join('\t')]; })
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0));
  const path = join(root, baselinePath(list));
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, 'file\tcount\ttext\n' + rows.map((r) => r.join('\t')).join('\n') + (rows.length ? '\n' : ''));
  return rows.reduce((a, r) => a + r[1], 0);
}
if (import.meta.main) {
  const args = process.argv.slice(2),
    findings = lintAll();
  if (args[0] === '--report') {
    writeFileSync(join(root, reportPath), 'file\tline\trule\ttext\n' + findings.map((f) => [f.file, f.line, f.rule, f.text].join('\t')).join('\n') + '\n');
    console.log(`${findings.length} findings in ${new Set(findings.map((f) => f.file)).size} files written to ${reportPath}`);
  } else if (args[0] === '--baseline') {
    const which = args[1] === 'all' ? Object.keys(lists) : [args[1]];
    if (!which.every((l) => lists[l])) { console.error('Name a list: a, b, c, d or all.'); process.exit(2); }
    for (const list of which) console.log(`${baselinePath(list)}: ${writeBaseline(list, findings)} findings`);
  } else {
    const { fresh, stale, counts } = compareBaselines(findings);
    if (!args.includes('--quiet') && !args.includes('--strict')) for (const f of findings) console.log(`${f.file}:${f.line}\t${f.rule}\t${f.text}`);
    for (const [list, c] of Object.entries(counts)) console.error(`list ${list}: ${c.findings} findings in ${c.files} files (baseline ${c.baseline})`);
    for (const f of fresh) console.error(`NEW ${f.file}:${f.line}\t${f.rule}\t${f.text}`);
    if (args.includes('--strict')) for (const s of stale) console.error(`STALE ${s.list}\t${s.key}`);
    const bad = fresh.length + (args.includes('--strict') ? stale.length : 0);
    console.error(bad ? `FAILED: ${fresh.length} new findings${args.includes('--strict') ? `, ${stale.length} stale baseline entries` : ''}.` : `OK: no new inline text (${findings.length} findings are in the baselines).`);
    process.exit(bad ? 1 : 0);
  }
}
