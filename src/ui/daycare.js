import {
  boardIssue,
  pickupIssue,
  careFee,
  careCeiling,
  CARE_BASE,
  CARE_PER_LEVEL,
  CARE_MAX,
  CARE_METRES_PER_XP,
} from '../core/daycare.js';
import { knownTemperament } from '../core/temperament.js';
import { credits } from './marks.js';
import { esc, expStrip, menuRow, speciesName, statusTag } from './handheld.js';
import { temperamentName, term } from '../locales/names/index.js';
import { copy } from '../locales/ui/index.js';

const trait = (mon) =>
  knownTemperament(mon.temperament)
    ? copy('daycare.temperament', { temperament: esc(temperamentName(mon.temperament)) })
    : '';
const identify = (mon, slot) => [copy('daycare.partySlot', { slot: slot + 1 }), trait(mon)].filter(Boolean).join(' · ');

export function dayCarePage(state, local) {
  const stay = state.dayCare,
    money = `<div class="pk-shop-money">${copy('daycare.money')} <strong>${credits(state.money)}</strong></div>`,
    question = (text) => `<p class="pk-question">${text}</p>`,
    note = (text) => `<p class="pk-footnote">${text}</p>`,
    costs = copy('daycare.costs', { base: credits(CARE_BASE), perLevel: credits(CARE_PER_LEVEL), max: credits(CARE_MAX) }),
    bye = menuRow('close', copy('daycare.notNow'), undefined, { extra: 'data-initial' });
  if (stay) {
    const { mon, startLevel } = stay,
      issue = pickupIssue(state),
      gained = mon.level - startLevel;
    return (
      money +
      question(copy('daycare.guest', { species: `<b>${esc(speciesName(mon))}</b>`, level: mon.level, status: statusTag(mon) })) +
      (trait(mon) ? note(trait(mon)) : '') +
      note(
        gained
          ? copy('daycare.arrivedGained', { level: startLevel, count: gained })
          : copy('daycare.arrivedNoGain', { level: startLevel }),
      ) +
      expStrip(mon) +
      note(
        mon.level >= careCeiling(mon)
          ? mon.level === 100
            ? copy('daycare.complete')
            : copy('daycare.completeHere')
          : copy('daycare.progress', { xp: mon.xp, next: mon.xpNext }),
      ) +
      `<p class="pk-total">${copy('daycare.pickupFee')} <b>${credits(careFee(stay))}</b></p>` +
      (issue ? note(esc(issue)) : '') +
      menuRow('care-collect', copy('daycare.payAndCollect', { fee: credits(careFee(stay)) }), undefined, {
        disabled: !!issue,
      }) +
      bye
    );
  }
  if (local.section === 'care-confirm' && state.party[local.careSlot]) {
    const mon = state.party[local.careSlot];
    return (
      money +
      question(copy('daycare.leaveQuestion', { species: `<b>${esc(speciesName(mon))}</b>`, level: mon.level })) +
      note(identify(mon, local.careSlot)) +
      note(costs) +
      menuRow('care-board', esc(copy('daycare.leaveThis', { pokemon: term('pokemon').toUpperCase() })), local.careSlot) +
      menuRow('back', copy('daycare.chooseAgain'))
    );
  }
  return (
    money +
    question(esc(copy('daycare.whoStays'))) +
    note(
      copy('daycare.rate', { metres: CARE_METRES_PER_XP }),
    ) +
    note(costs) +
    state.party
      .map((mon, i) => {
        const issue = boardIssue(state, i);
        return menuRow(
          'care-pick',
          `${copy('daycare.candidate', { species: `<b>${esc(speciesName(mon))}</b>`, level: mon.level, status: statusTag(mon) })}<small>${identify(mon, i)}${issue ? ` · ${esc(issue)}` : ''}</small>`,
          i,
          { disabled: !!issue, extra: issue ? '' : 'data-initial' },
        );
      })
      .join('') +
    bye
  );
}
