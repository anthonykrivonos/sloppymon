// The IV and EV page of a party member's summary (src/core/values.js). Five rows in the order
// HP, Attack, Defense, Speed, Special: the IV from 0 to 15 and the EV counter. One that has no
// IVs of its own (it joined before there were any, or was given or met at a set place) shows
// them as unknown; its EVs count from now on.
import { VALUE_STATS, individualValues } from '../core/values.js';
import { esc, speciesName } from './handheld.js';
import { term } from '../locales/names/index.js';
import { copy } from '../locales/ui/index.js';
import './values.css';

const labels = {
  hp: () => copy('roster.statHp'),
  attack: () => copy('roster.statAttack'),
  defense: () => copy('roster.statDefense'),
  speed: () => copy('roster.statSpeed'),
  special: () => copy('roster.statSpecial'),
};
export function valuesPanel(mon) {
  const v = individualValues(mon),
    unknown = `<span aria-label="${esc(copy('values.unknownLabel'))}">${esc(copy('values.unknown'))}</span>`;
  const rows = VALUE_STATS.map(
    (stat) =>
      `<tr><th scope="row">${esc(labels[stat]())}</th><td>${v.neutral ? unknown : v.ivs[stat]}</td><td>${v.evs[stat]}</td></tr>`,
  ).join('');
  return `<table class="pk-values" data-tip="summary-tab:values"><caption>${esc(copy('values.caption', { species: speciesName(mon) }))}</caption><thead><tr><th scope="col">${esc(copy('values.stat'))}</th><th scope="col">${esc(term('iv'))}</th><th scope="col">${esc(term('ev'))}</th></tr></thead><tbody>${rows}</tbody></table><p class="pk-values-note" data-tip="kw:${v.neutral ? 'term.iv' : 'term.ev'}">${esc(v.neutral ? copy('values.noteNeutral') : copy('values.note'))}</p>`;
}
