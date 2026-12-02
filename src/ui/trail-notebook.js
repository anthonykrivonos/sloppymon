import { temperaments } from '../core/temperament.js';
import { trailQuestions, pageCount } from '../trail-survey.js';
import { esc, icon, partnerArt, placeLabel, speciesName } from './handheld.js';
import { temperamentName } from '../locales/names/index.js';
import './trail-notebook.css';
const emblems = ['run', 'trail', 'grass', 'compass'];
// Ink diagrams, not a second HUD: trainer stands at left; each arrow shows the observed reaction.
const paths = [
  '<path d="M80 13C66 15 55 6 27 10m7-4-7 4 7 2"/>',
  '<path d="M84 13Q67 6 44 11m6-4-6 4 7 2" stroke-dasharray="3 2"/>',
  '<path d="M32 13c18-2 29 4 48-6m-8-1 8 1-4 5"/>',
  '<path d="M59 11q9-11 19 0-10 10-19 0Z"/><circle cx="68.5" cy="11" r="2"/>',
];
const inkDiagram = (i) =>
  `<svg class="sv-diagram" viewBox="0 0 95 21" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16h10M6 16V9m0 1-3 3m3-3 4 2"/><circle cx="6" cy="5.7" r="2.3"/><path d="M3 5.2h7"/>${paths[i]}</svg>`;
export function notebookPage(info = {}) {
  const book = info.field?.survey,
    count = pageCount(book);
  const list = temperaments
    .map((k, i) => {
      const row = book?.pages?.[k],
        q = trailQuestions[k];
      return `<li class="sv-page ${row ? 'sv-inked' : ''}"><div class="sv-number" aria-hidden="true">0${i + 1}</div><div class="sv-figure" aria-hidden="true">${row ? partnerArt({ species: row.species }) : icon(emblems[i])}</div><div class="sv-copy"><small>${esc(temperamentName(k))} · ${row ? 'OBSERVED' : 'LOOK FOR'}</small><h4>${esc(q.title)}</h4><p>${row ? `A ${esc(speciesName(row))} ${esc(q.verb)}.` : esc(q.hint)}</p>${row ? `<span class="sv-place">${icon('pin')} ${esc(placeLabel(row.place))}</span>${inkDiagram(i)}` : ''}</div></li>`;
    })
    .join('');
  return `<article class="sv-book" aria-label="Field behaviour notebook"><header class="sv-letterhead"><div>${icon('journal')}<span>PALLET FIELD STATION</span></div><small>SURVEY No. 01</small></header><div class="sv-intro"><h3>On the trail</h3><p>Keep a wild Pokémon in view long enough to see how it reacts. No battle or catch needed. Two of the same species can act differently.</p></div><div class="sv-progress"><b>${count} / 4 field notes</b><span aria-hidden="true">${temperaments.map((k) => `<i class="${book?.pages?.[k] ? 'ink' : ''}"></i>`).join('')}</span></div><ol class="sv-pages">${list}</ol><footer class="sv-signature ${book?.filed ? 'sv-filed' : ''}">${icon(book?.filed ? 'badge' : 'journal')}<p><b>${book?.filed ? 'Filed by Professor Oak' : count === 4 ? 'Ready for Oak' : 'Fieldwork in progress'}</b><span>${book?.filed ? 'Pallet Laboratory · Behaviour survey complete.' : count === 4 ? 'Speak to Oak in Pallet with your Pokédex to sign the completed sheet.' : 'Bring all four observations back to Oak in Pallet Town.'}</span></p></footer></article>`;
}
