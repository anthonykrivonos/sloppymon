// For the browser checks (tools/qa*.js, tools/release-checks.js): they find a prompt, a speaker or
// a line by what it SAYS, and whatever a name says is the names catalog's business. So a check
// reads each name through its lookup, exactly as the game does, and a rename breaks no check.
//
//   await talk(said`Talk to ${personName('Professor Oak')}`);        // a pattern
//   words().includes(`Without a ${itemName('Silph Scope')}`)         // a plain string
//
// The checks are bundled with the same catalogs as the game they drive.
export {
  speciesName,
  personName,
  placeName,
  itemName,
  moveName,
  temperamentName,
  term,
} from '../src/locales/names/index.js';

const quoted = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pattern = (flags) => (strings, ...names) =>
  new RegExp(strings.raw.map((part, i) => part + (i < names.length ? quoted(names[i]) : '')).join(''), flags);
/** A pattern written as usual, with each ${name} matched literally: said`^${a} used ${b}\.$`. */
export const said = pattern('');
/** The same, in any case. */
export const saidAnyCase = pattern('i');
