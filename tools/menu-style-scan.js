// bun tools/menu-style-scan.js [--write]
// Reads the game's style sheets and lists every declaration that is not of the menu system
// (docs/MENU-SYSTEM-AUDIT.md): a font stack beside the two faces of the system, a rounded
// corner, a soft shadow, a colour beside the four shades. tests/menu-system.test.js holds the
// result against two lists: the exceptions the system has on purpose (EXCEPTIONS below, each
// with its reason) and docs/menu-style-baseline.tsv, the declarations of the older sheets that
// the Game Boy layer overrides or its LCD filter repaints. The baseline only shrinks.
// --write rewrites the baseline from the sheets as they are (after removing declarations).
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
export const BASELINE = 'docs/menu-style-baseline.tsv';
/** The four shades of the handheld, darkest first. Any of them may be thinned (an alpha). */
export const SHADES = ['#081820', '#346856', '#88c070', '#e0f8d0'];
/** The lettering: the pixel face for headings and controls, the text face for lines. */
const FACES = new Set(['pocketink', 'ui-monospace', 'menlo', 'consolas', 'monospace', 'inherit', 'var(--font)']);
// Sheets that are not the game's interface at all.
export const OUTSIDE = [
  ['src/site/', 'the public website (Sloppydex pages, guide): pages of their own, not the game'],
];
// What is off the system on purpose. [file, selector (a text it contains, or '*'), kind, reason]
export const EXCEPTIONS = [
  ['src/interface.css', '.pk-ui', 'font', 'the older definition of --font; src/ui/classic.css replaces it with the text face of the system'],
  ['src/ui/classic.css', '.pk-brand .word', 'colour', 'the yellow and blue wordmark, when its image cannot be shown: the title, not a menu'],
  ['src/boot.css', '*', 'radius', 'the loading screen is a drawing of the handheld: a rounded body, round buttons, lamps'],
  ['src/boot.css', '*', 'colour', 'the loading screen: the red battery lamp and the tints of the drawn handheld'],
  ['src/boot.css', '*', 'shadow', 'the loading screen: the drawn handheld'],
  ['src/presentation/evolution.css', '.ev-plate', 'colour', 'the backdrop of the evolution photographs: part of the picture, in colour'],
  ['src/presentation/evolution.css', '.ev-dust i', 'colour', 'the flecks of the dissolve: part of the picture'],
  ['src/presentation/evolution.css', '.ev-dust i', 'radius', 'a fleck is a small leaf shape'],
  ['src/specimen.css', '.sp-view:before', 'radius', 'the turntable under the 3D model is a ring'],
  ['src/ui/trail-notebook.css', '.sv-filed > svg', 'radius', 'the stamp of a filed survey is a ring'],
  ['src/ui/approach-card.css', '.pk-seen-dot', 'radius', 'the mark of a species seen but not caught is the ring it has in the Sloppydex list, beside the round ball of one that is owned; one never seen has a square dotted mark'],
  ['src/shell.css', '*', 'colour', 'the page behind the 3D picture and the focus ring drawn on the picture itself'],
];
const NAMED = /\b(white|black|red|green|blue|yellow|orange|gray|grey|silver|gold|navy|teal|purple|pink|brown)\b/gi;
const sheets = (dir = join(root, 'src')) =>
  readdirSync(dir).flatMap((f) => {
    const path = join(dir, f);
    return statSync(path).isDirectory() ? sheets(path) : f.endsWith('.css') ? [path] : [];
  });
/** [{ selector, prop, value }] of a sheet: every declaration with the rule it stands in. */
export function declarations(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, ''),
    out = [],
    stack = [];
  let buf = '';
  for (const ch of text) {
    if (ch === '{') {
      stack.push(buf.trim().replace(/\s+/g, ' '));
      buf = '';
    } else if (ch === '}' || ch === ';') {
      const d = buf.trim(),
        colon = d.indexOf(':'),
        selector = stack.filter((s) => !s.startsWith('@')).at(-1);
      if (d && colon > 0 && selector && !/^(from|to|\d+%)/.test(selector))
        out.push({
          selector,
          prop: d.slice(0, colon).trim().toLowerCase(),
          value: d.slice(colon + 1).trim().replace(/\s+/g, ' '),
        });
      buf = '';
      if (ch === '}') stack.pop();
    } else buf += ch;
  }
  return out;
}
const hex = (c) => {
  c = c.toLowerCase();
  if (c.length <= 5) c = '#' + [...c.slice(1, 4)].map((x) => x + x).join('');
  return c.slice(0, 7);
};
const rgbHex = (r, g, b) => '#' + [r, g, b].map((n) => Math.round(+n).toString(16).padStart(2, '0')).join('');
/** The colours a value names that are not one of the four shades. */
export function offColours(value) {
  const found = [];
  const rest = value
    .replace(/url\([^)]*\)/g, '')
    .replace(/var\([^)]*\)/g, '')
    .replace(/#[0-9a-f]{3,8}\b/gi, (c) => (SHADES.includes(hex(c)) || found.push(c), ''))
    .replace(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)[^)]*\)/gi, (c, r, g, b) => (SHADES.includes(rgbHex(r, g, b)) || found.push(c), ''))
    .replace(/hsla?\([^)]*\)/gi, (c) => (found.push(c), ''));
  for (const m of rest.match(NAMED) || []) found.push(m);
  return found;
}
/** Splits at the given separator where it is not inside brackets or quotes. */
function top(value, separator) {
  const parts = [];
  let depth = 0,
    quote = '',
    cur = '';
  for (const ch of value) {
    if (quote) {
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (!quote && !depth && ch === separator) {
      parts.push(cur);
      cur = '';
    } else cur += ch;
  }
  parts.push(cur);
  return parts.map((p) => p.trim()).filter(Boolean);
}
function offFaces(prop, value) {
  if (prop !== 'font' && prop !== 'font-family' && prop !== '--font') return [];
  if (/^(inherit|initial|unset)$/.test(value)) return [];
  const families = top(value, ',');
  if (prop === 'font') {
    // In the shorthand the first family follows the size: weight, size and line height are
    // numbers, lengths, a slash or a function of them.
    const words = top(families[0], ' '),
      measure = (w) => /^[\d.\/]/.test(w) || /^(clamp|calc|min|max)\(/.test(w) || /^var\(--(?!font\))/.test(w) || /^(normal|bold|italic|small-caps)$/.test(w);
    let i = words.length;
    while (i > 0 && !measure(words[i - 1])) i--;
    families[0] = words.slice(i).join(' ');
  }
  return families.map((f) => f.replace(/^["']|["']$/g, '')).filter((f) => f && !FACES.has(f.toLowerCase()));
}
function softShadow(prop, value) {
  const lists =
    prop === 'box-shadow' || prop === 'text-shadow'
      ? [value]
      : prop === 'filter'
        ? [...value.matchAll(/drop-shadow\(((?:[^()]|\([^()]*\))*)\)/g)].map((m) => m[1])
        : [];
  return lists.some((list) =>
    top(list, ',').some((part) => {
      // Offsets, blur and spread are the lengths that remain when the colour is taken away.
      const lengths = part
        .replace(/(rgba?|hsla?|var)\([^)]*\)/g, ' ')
        .replace(/#[0-9a-f]{3,8}\b/gi, ' ')
        .split(/\s+/)
        .filter((w) => /^-?[\d.]+(px|em|rem)?$/.test(w))
        .map(parseFloat);
      return lengths.length >= 3 && lengths[2] > 0;
    }),
  );
}
/** Every off-system declaration of the game's sheets: { file, selector, prop, value, kind }. */
export function scan() {
  const out = [];
  for (const path of sheets()) {
    const file = relative(root, path);
    if (OUTSIDE.some(([dir]) => file.startsWith(dir))) continue;
    for (const d of declarations(readFileSync(path, 'utf8'))) {
      const kinds = [];
      if (offFaces(d.prop, d.value).length) kinds.push('font');
      if (/^border(-\w+)*-radius$/.test(d.prop) && /[1-9]/.test(d.value.replace(/var\([^)]*\)/g, ''))) kinds.push('radius');
      if (softShadow(d.prop, d.value)) kinds.push('shadow');
      if (!d.prop.startsWith('--') || /^--(ink|paper|mist|line|red|bright|yellow|cyan|dim|lamp|ball|element)/.test(d.prop)) {
        if (offColours(d.value).length) kinds.push('colour');
      }
      for (const kind of kinds) out.push({ file, kind, ...d });
    }
  }
  return out;
}
export const excepted = (f) =>
  EXCEPTIONS.find(([file, selector, kind]) => file === f.file && kind === f.kind && (selector === '*' || f.selector.includes(selector)));
export const row = (f) => [f.file, f.kind, f.selector, `${f.prop}: ${f.value}`].join('\t');
export const readBaseline = () =>
  readFileSync(join(root, BASELINE), 'utf8')
    .split('\n')
    .slice(1)
    .filter(Boolean);
if (import.meta.main) {
  const rows = [...new Set(scan().filter((f) => !excepted(f)).map(row))].sort();
  if (process.argv.includes('--write')) {
    writeFileSync(join(root, BASELINE), ['file\tkind\tselector\tdeclaration', ...rows].join('\n') + '\n');
    console.log(`Wrote ${rows.length} rows to ${BASELINE}.`);
  } else {
    const counts = {};
    for (const r of rows) {
      const [file, kind] = r.split('\t');
      (counts[file] ||= {})[kind] = (counts[file][kind] || 0) + 1;
    }
    console.table(counts);
    console.log(`${rows.length} declarations outside the exceptions.`);
  }
}
