import { ball, duration, esc, partnerArt, speciesName, trainerName } from './handheld.js';
import { recordFor } from './register.js';
import { SPECIES } from '../core/content.js';
import { placeName, term } from '../locales/names/index.js';
import { copy } from '../locales/ui/index.js';
import './hall-record.css';

export function hallPage(game, info) {
  if (!game.flags?.champion)
    return `<p class="pk-question">${esc(copy('hall.notChampion'))}</p>`;
  const record = info.field?.induction;
  const header = `<header class="pk-hall-head">${ball()}<div><small>${esc(copy('hall.league', { place: placeName('Indigo Plateau').toUpperCase(), region: term('kanto').toUpperCase(), league: term('league').toUpperCase() }))}</small><h3>${esc(copy('hall.title', { trainer: trainerName(game, info) }))}</h3></div></header>`;
  if (!record)
    return `${header}<p class="pk-footnote">${esc(copy('hall.oldSave'))}</p>`;
  const team = record.team
    .map(
      (m, i) =>
        `<li><div class="pk-hall-mon" aria-hidden="true">${partnerArt({ species: m.species, types: SPECIES[m.species].types })}</div><div><small>${copy('hall.partner', { slot: i + 1, number: String(recordFor(m.species)?.id ?? '–').padStart(3, '0') })}</small><b>${esc(speciesName(m))}</b><span>${copy('hall.level', { level: m.level })}</span></div></li>`,
    )
    .join('');
  return `${header}<p class="pk-hall-line">${copy('hall.firstInduction')} <span>${copy('hall.playTime')} <b>${duration(record.seconds)}</b></span></p><ol class="pk-hall-team" aria-label="${copy('hall.teamLabel')}">${team}</ol><p class="pk-footnote">${esc(copy('hall.defeated'))}</p>`;
}
