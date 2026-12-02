// Offline editorial tool. Only candidate code is parsed. Never import main.js or run its UI.
import { parse } from 'acorn';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { copyBindings, staticCopy } from '../copy-catalog.js';

const one = (s) => s.replace(/\s+/gu, ' ').trim();
const name = (n) => n?.name ?? n?.value;
const rootFile = (f) => f.replace(/^src\//, '').replace(/\.(?:m?js|json)$/, '');
// What the file being scanned binds to the locale catalogs (set per file by scanSources). A line
// read from a catalog, copy('group.key'), or a name lookup, personName('Mr. Fuji'), is as fixed
// as the literal it replaced: it is inventoried by the English it produces.
let bound = new Map();
const fixed = (n) => (n ? staticCopy(n, bound) : undefined);
// What a call names whatever it says today: the ID given to a name lookup or the key given to
// copy(). Rows are classified by this, never by the English a name shows.
const named = (n) => (n?.type === 'CallExpression' && n.arguments[0]?.type === 'Literal' ? n.arguments[0].value : undefined);
const children = (n) =>
  Object.values(n).flatMap((v) =>
    Array.isArray(v) ? v.filter((k) => k?.type) : v?.type ? [v] : [],
  );
const canonical = (n) =>
  JSON.stringify(n, (k, v) =>
    ['loc', 'start', 'end', 'raw'].includes(k) ? undefined : typeof v === 'bigint' ? String(v) : v,
  );
const files = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? files(join(dir, d.name)) : [join(dir, d.name)],
  );
const sourceNames = {
  'src/main.js': ['talk', 'service', 'challenge', 'sourceName'],
  'src/interiors.js': ['floorsOf', 'interiorFor', 'trainersIn'],
  'src/turn.js': ['script'],
  'src/story/pallet-play.js': ['palletPlay'],
  'src/center/visit.js': ['centerVisit'],
  'src/ui/handheld.js': ['splitSpeech'],
  'src/fieldbook.js': ['studyList'],
  'src/core/game.js': ['interact', 'gift', 'objective'],
  'src/expeditions.js': ['useSite', 'querySite', 'revive'],
  'src/core/battle.js': ['victory'],
  'src/ui/pages.js': ['shop', 'savePage'],
  'src/ui/daycare.js': ['dayCarePage'],
  'src/ui/roster.js': ['keyItems', 'notesPage'],
  'src/ui/hall-record.js': ['hallPage'],
  'src/ui/trail-notebook.js': ['notebookPage'],
};

export function scanSources(root, add) {
  const strings = new Map(),
    cuts = [],
    nouns = Object.create(null),
    signBodies = new Map();
  for (const absolute of files(join(root, 'src'))
    .filter((f) => /\.(?:m?js|json)$/.test(f) && !/\.test\.m?js$/.test(f))
    // The catalogs are not dialogue declarations: their lines are indexed where the game reads them.
    .filter((f) => !f.slice(root.length + 1).startsWith('src/locales/'))
    .sort()) {
    const file = absolute.slice(root.length + 1);
    let js = readFileSync(absolute, 'utf8');
    if (file.endsWith('.json')) {
      if (!/"(?:speaker|text|line|dialogue|speech|message|after|before|intro)"\s*:/.test(js))
        continue;
      js = '(' + js + ')'; // a JSON object is a JS expression; skip unrelated baked mesh arrays
    }
    const ast = parse(js, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
    bound = file.endsWith('.json') ? new Map() : copyBindings(ast);
    const counts = new Map(),
      location = (n) => `${file}:${n.loc.start.line}`,
      raw = (n) => js.slice(n.start, n.end);
    function ref(n) {
      return fixed(n) ?? (n ? one(raw(n)) : '');
    }
    function emit(node, tag, fn, stack, speaker, kind, expression, detail = '') {
      if (!expression) return;
      const path = [];
      for (let i = 0; i < stack.length; i++) {
        const a = stack[i],
          b = stack[i + 1] ?? node;
        if (a.type === 'IfStatement' && b !== a.test)
          path.push(`${b === a.alternate ? 'not ' : ''}${one(raw(a.test))}`);
        if (a.type === 'SwitchCase' && a.test) path.push(`case ${ref(a.test)}`);
        if (a.type === 'ConditionalExpression' && b !== a.test)
          path.push(`${b === a.alternate ? 'not ' : ''}${one(raw(a.test))}`);
      }
      const key = `emit/${rootFile(file)}/${fn}/${tag}`,
        count = 1 + (counts.get(key) || 0);
      counts.set(key, count);
      function arm(e, branch = '', cond = []) {
        if (e.type === 'ConditionalExpression') {
          arm(e.consequent, branch + 'Y', [...cond, one(raw(e.test))]);
          arm(e.alternate, branch + 'N', [...cond, 'not ' + one(raw(e.test))]);
          return;
        }
        const comment = [fn, ...path, ...cond, detail].filter(Boolean).join(' · ');
        // Source expressions are NOT delivered strings, even when a literal happens to stand alone.
        add(
          `${key}/${String(count).padStart(2, '0')}${branch}`,
          kind,
          'source',
          speaker,
          comment,
          location(e),
          raw(e),
        );
      }
      arm(expression);
    }
    function visit(n, stack, fn) {
      const p = stack.at(-1),
        literal = fixed(n);
      if (literal) {
        const refs = strings.get(literal) ?? [];
        if (!refs.includes(location(n))) {
          refs.push(location(n));
          strings.set(literal, refs);
        }
      }
      if (/^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type)) {
        fn = n.id?.name || name(p?.id) || name(p?.key) || fn;
        if (sourceNames[file]?.includes(fn) && (n.id || p?.type === 'VariableDeclarator'))
          add(
            `binding/${rootFile(file)}/${fn}`,
            'system',
            'binding',
            'Router',
            fn + ' · code governing delivery',
            location(n),
            canonical(n),
          );
      }
      // The shipped loop calls trainersIn(b) with the default (first) floor. A change to the
      // registration call must trigger review even if the single-floor fixture still imports.
      if (
        file === 'src/main.js' &&
        n.type === 'ForOfStatement' &&
        !stack.some((a) => a.type === 'ForOfStatement') &&
        raw(n).includes('registerTrainer(')
      )
        add(
          `binding/main/register-${name(n.right) ?? n.loc.start.line}`,
          'system',
          'binding',
          'Router',
          'registration sweep',
          location(n),
          canonical(n),
        );
      if (n.type === 'VariableDeclarator' && file === 'src/opening.js' && name(n.id) === 'cuts') {
        if (n.init?.type !== 'ArrayExpression')
          throw Error('Opening data layout changed; review its dialogue adapter.');
        for (const [i, cut] of n.init.elements.entries()) {
          const values = cut?.elements?.map(fixed);
          if (values?.length !== 3 || values.some((v) => typeof v !== 'string'))
            throw Error('Opening cue is not a static location/speaker/body triple; review it.');
          cuts.push({
            i: i + 1,
            context: values[0],
            speaker: values[1],
            line: values[2],
            source: location(cut.elements[2]),
          });
        }
      }
      if (n.type === 'VariableDeclarator' && file === 'src/center/visit.js' && name(n.id) === 'labels') {
        for (const row of n.init.properties) {
          const phase = name(row.key);
          const values = row.value.type === 'ConditionalExpression' ? [row.value.consequent, row.value.alternate] : [row.value];
          for (const [i, v] of values.entries()) {
            if (!fixed(v)) throw Error('Review the Center status adapter: ' + phase);
            add(`center/status/${phase}${values.length > 1 ? '-' + i : ''}`, 'system', 'line', 'Center treatment', 'Treatment status · ' + phase, location(v), fixed(v));
          }
        }
      }
      if (n.type === 'VariableDeclarator' && file === 'src/main.js' && name(n.id) === 'noun') {
        for (const k of n.init?.properties ?? []) {
          if (!name(k.key) || fixed(k.value) === undefined)
            throw Error('Review the service-speaker adapter.');
          nouns[name(k.key)] = fixed(k.value);
        }
      }
      const E = (tag, speaker, kind, expr, detail) =>
        emit(n, tag, fn, stack, speaker, kind, expr, detail);
      if (n.type === 'CallExpression') {
        const op = n.callee.name ?? name(n.callee.property),
          owner = name(n.callee.object),
          a = n.arguments;
        if (['dialog', 'dialogue'].includes(op)) {
          E(
            'dialog',
            ref(a[0]),
            fn === 'fight' || named(a[0]) === 'save.heading'
              ? 'system'
              : (fn === 'service' && raw(n).includes('filed')) || named(a[0]) === 'Ferry captain'
                ? 'fan'
                : 'narrative',
            a[1],
          );
          if (
            file === 'src/main.js' &&
            fn === 'talk' &&
            named(a[0]) === 'Ferry captain' &&
            fixed(a[1])
          )
            add(
              'direct/ferry/refused',
              'fan',
              'line',
              fixed(a[0]),
              'Board a southern ferry without its required badge',
              location(a[1]),
              fixed(a[1]),
            );
          if (
            file === 'src/main.js' &&
            fn === 'service' &&
            name(a[1]?.test) === 'filed' &&
            fixed(a[1].consequent)
          )
            add(
              'direct/oak/survey-filed',
              'fan',
              'line',
              nouns.oak,
              'Speak to Oak after four notebook pages; filing the survey succeeds',
              location(a[1].consequent),
              fixed(a[1].consequent),
            );
          if (file === 'src/main.js' && fn === 'talk' && ref(a[0]).includes('Trail sign')) {
            // Resolve the actual route-sign fallbacks; no second copy of their wording.
            let e = a[1];
            while (e?.type === 'ConditionalExpression') {
              if (
                e.test.type === 'BinaryExpression' &&
                e.test.left?.property?.name === 'label' &&
                fixed(e.test.right) !== undefined &&
                fixed(e.consequent) !== undefined
              )
                signBodies.set(fixed(e.test.right), fixed(e.consequent));
              e = e.alternate;
            }
            if (fixed(e) !== undefined) signBodies.set('*', fixed(e));
          }
        } else if (file === 'src/ui/daycare.js' && ['question', 'note'].includes(op))
          E('counter-' + op, 'Day Care keeper', op === 'question' ? 'narrative' : 'system', a[0]);
        else if (op === 'toast')
          E(
            'toast',
            'Status notice',
            /Field note:|giving chase/.test(raw(n)) ? 'fan' : 'system',
            a[0],
          );
        else if (op === 'message') {
          const actor = file.endsWith('/daycare.js')
            ? 'Day Care keeper'
            : file.endsWith('/game.js') && ['interact', 'gift'].includes(fn)
              ? 'Service (see encounter links)'
              : 'Game system';
          E('message', actor, actor.startsWith('Service') ? 'narrative' : 'system', a[0]);
        } else if (op === 'say') {
          if (file === 'src/expeditions.js') E('say', ref(a[0]), 'fan', a[1]);
          else if (file === 'src/story/pallet-play.js') {
            E('say', ref(a[0]), 'narrative', a[1], 'live Pallet story interaction');
            if (fixed(a[0]) && fixed(a[1])) {
              const k = `pallet/${fn}`;
              const i = (counts.get(k) || 0) + 1;
              counts.set(k, i);
              add(`${k}/${String(i).padStart(2, '0')}`, 'narrative', 'line', fixed(a[0]), 'Live Pallet scene · ' + fn, location(a[1]), fixed(a[1]));
            }
          }
          else
            E(
              'say',
              file === 'src/ui/fight.js' ? 'Battle interface' : 'Unbound speaker',
              file === 'src/ui/fight.js' ? 'system' : 'narrative',
              a.length > 1 ? a[1] : a[0],
            );
        } else if (op === 'view' && file === 'src/expeditions.js')
          E('prompt', 'Interaction prompt', 'system', a[0]);
        else if (op === 'push' && owner === 'lines')
          for (const e of a) E('report', 'Battle narrator', 'system', e);
        else if (op === 'outcome' && a[1]?.type === 'ArrayExpression')
          for (const e of a[1].elements) E('outcome', 'Battle narrator', 'system', e);
        else if (
          ['etch', 'letters', 'plaque'].includes(op) ||
          (op === 'plate' && file === 'src/interiors/route-services.js')
        )
          E('lettering', 'World lettering', 'system', a[1], 'drawn label; not a dialogue box');
        // Guard every familiar room-authoring surface, including a newly authored but unplaced room.
        else if (owner === 'r' && ['use', 'company', 'fighter', 'stairs'].includes(op)) {
          const col = { use: 4, company: 5, fighter: 0, stairs: 0 }[op];
          E(
            `room-${op}`,
            op === 'use' ? ref(a[3]) : op === 'company' ? ref(a[0]) : 'Room binding',
            op === 'stairs' ? 'system' : 'narrative',
            a[col],
            'authoring site; see placed room IDs',
          );
        }
      }
      if (
        n.type === 'ReturnStatement' &&
        ['objective', 'pikaNote', 'boardIssue', 'pickupIssue', 'blackout', 'saveWarning'].includes(
          fn,
        ) &&
        n.argument
      )
        E(
          'return',
          fn === 'pikaNote'
            ? 'Pikachu (observed)'
            : fn.endsWith('Issue')
              ? 'Day Care keeper'
              : 'Game system',
          fn === 'pikaNote' ? 'fan' : 'system',
          n.argument,
        );
      if (n.type === 'VariableDeclarator') {
        const k = name(n.id);
        if (file === 'src/expeditions.js' && /^at[A-Z]/.test(k))
          E('directions-' + k, 'Field directions', 'fan', n.init);
        if (
          file === 'src/core/battle.js' &&
          ((fn === 'startBattle' && k === 'text') ||
            (fn === 'performMove' && ['label', 'change', 'phrase'].includes(k)))
        )
          E('battle-' + k, 'Battle narrator', 'system', n.init);
        if (file === 'src/main.js' && k === 'text' && fn === 'dispatch')
          E('receipt', 'Day Care keeper', 'system', n.init);
        if (file === 'src/turn.js' && k === 'lead')
          E('lead', 'Battle narrator', 'system', n.init.body);
      }
      if (
        n.type === 'AssignmentExpression' &&
        ((file === 'src/core/battle.js' && n.left.property?.name === 'text') ||
          (file === 'src/main.js' && fn === 'dispatch' && name(n.left) === 'text'))
      )
        E(
          'composed',
          file.includes('battle') ? 'Battle narrator' : 'Day Care keeper',
          'system',
          n.right,
        );
      if (
        n.type === 'Property' &&
        name(n.key) === 'text' &&
        file === 'src/expeditions.js' &&
        !n.shorthand
      )
        E('text', 'Field report', 'system', n.value);
      if (n.type === 'Property' && name(n.key) === 'line' && file === 'src/core/game.js')
        E('gift-preface', 'Gift donor', 'narrative', n.value);
      // A new data file may not have a placed fixture or a recognized display function yet.
      if (
        n.type === 'Property' &&
        ['text', 'line', 'after', 'before', 'dialogue', 'speech', 'message', 'intro'].includes(
          name(n.key),
        ) &&
        !n.shorthand &&
        (typeof fixed(n.value) === 'string' || n.value.type === 'TemplateLiteral')
      ) {
        const owner = ['speaker', 'name', 'label', 'id']
          .map((key) => p?.properties?.find((k) => name(k.key) === key && fixed(k.value)))
          .find(Boolean);
        E(
          'declared-' + name(n.key),
          owner ? fixed(owner.value) : 'Unbound source',
          'narrative',
          n.value,
          'declaration; not proof of delivery',
        );
      }
      stack.push(n);
      for (const child of children(n)) visit(child, stack, fn);
      stack.pop();
    }
    visit(ast, [], 'module');
  }
  if (!cuts.length || !nouns.oak)
    throw Error('No opening cues or service speakers found; review source adapters.');
  return {
    cuts,
    nouns,
    signBodies,
    locate(text, fallback) {
      return strings.get(text)?.join(';') || fallback;
    },
  };
}
