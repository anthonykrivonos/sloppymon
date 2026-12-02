import { ball, duration, esc, partnerArt, speciesName, trainerName } from './handheld.js';
import { recordFor } from './register.js';
import { SPECIES } from '../core/content.js';
import './hall-record.css';

export function hallPage(game, info) {
  if (!game.flags?.champion)
    return '<p class="pk-question">Only the Champion and their team are inducted here.</p>';
  const record = info.field?.induction;
  const header = `<header class="pk-hall-head">${ball()}<div><small>INDIGO PLATEAU · KANTO LEAGUE</small><h3>${esc(trainerName(game, info))} · Champion</h3></div></header>`;
  if (!record)
    return `${header}<p class="pk-footnote">Your Champion title is on record. This older save did not record your winning team.</p>`;
  const team = record.team
    .map(
      (m, i) =>
        `<li><div class="pk-hall-mon" aria-hidden="true">${partnerArt({ species: m.species, types: SPECIES[m.species].types })}</div><div><small>PARTNER ${i + 1} · No. ${String(recordFor(m.species)?.id ?? '–').padStart(3, '0')}</small><b>${esc(speciesName(m))}</b><span>Level ${m.level}</span></div></li>`,
    )
    .join('');
  return `${header}<p class="pk-hall-line">First induction <span>Play time <b>${duration(record.seconds)}</b></span></p><ol class="pk-hall-team" aria-label="Inducted partners">${team}</ol><p class="pk-footnote">These are the partners who defeated Champion Blue.</p>`;
}
