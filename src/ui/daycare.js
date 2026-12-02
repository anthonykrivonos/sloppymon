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
import { temperamentName } from '../locales/names/index.js';

const trait = (mon) =>
  knownTemperament(mon.temperament) ? `Field temperament: ${esc(temperamentName(mon.temperament))}` : '';
const identify = (mon, slot) => [`Party slot ${slot + 1}`, trait(mon)].filter(Boolean).join(' · ');

export function dayCarePage(state, local) {
  const stay = state.dayCare,
    money = `<div class="pk-shop-money">MONEY <strong>${credits(state.money)}</strong></div>`,
    question = (text) => `<p class="pk-question">${text}</p>`,
    note = (text) => `<p class="pk-footnote">${text}</p>`,
    costs = `Pay at pickup: ${credits(CARE_BASE)} plus ${credits(CARE_PER_LEVEL)} per level gained. Never more than ${credits(CARE_MAX)}.`,
    bye = menuRow('close', 'NOT NOW', undefined, { extra: 'data-initial' });
  if (stay) {
    const { mon, startLevel } = stay,
      issue = pickupIssue(state),
      gained = mon.level - startLevel;
    return (
      money +
      question(`<b>${esc(speciesName(mon))}</b> · Lv. ${mon.level} ${statusTag(mon)}`) +
      (trait(mon) ? note(trait(mon)) : '') +
      note(
        `Arrived at Lv. ${startLevel}. ${gained ? `Gained ${gained} level${gained === 1 ? '' : 's'}.` : 'No levels gained yet.'}`,
      ) +
      expStrip(mon) +
      note(
        mon.level >= careCeiling(mon)
          ? mon.level === 100
            ? 'Training complete.'
            : 'Training complete here. The remaining levels are yours to earn together so your partner can evolve.'
          : `${mon.xp} / ${mon.xpNext} EXP toward the next level.`,
      ) +
      `<p class="pk-total">Pickup fee <b>${credits(careFee(stay))}</b></p>` +
      (issue ? note(esc(issue)) : '') +
      menuRow('care-collect', `PAY ${credits(careFee(stay))} AND COLLECT`, undefined, {
        disabled: !!issue,
      }) +
      bye
    );
  }
  if (local.section === 'care-confirm' && state.party[local.careSlot]) {
    const mon = state.party[local.careSlot];
    return (
      money +
      question(`Leave <b>${esc(speciesName(mon))}</b> (Lv. ${mon.level}) with the keeper?`) +
      note(identify(mon, local.careSlot)) +
      note(costs) +
      menuRow('care-board', 'LEAVE THIS POKÉMON', local.careSlot) +
      menuRow('back', 'CHOOSE AGAIN')
    );
  }
  return (
    money +
    question('I can raise one Pokémon. Who will stay?') +
    note(
      `One EXP for every ${CARE_METRES_PER_XP} metres you walk. Guests learn moves as they grow, but don’t evolve here.`,
    ) +
    note(costs) +
    state.party
      .map((mon, i) => {
        const issue = boardIssue(state, i);
        return menuRow(
          'care-pick',
          `<b>${esc(speciesName(mon))}</b> · Lv. ${mon.level} ${statusTag(mon)}<small>${identify(mon, i)}${issue ? ` · ${esc(issue)}` : ''}</small>`,
          i,
          { disabled: !!issue, extra: issue ? '' : 'data-initial' },
        );
      })
      .join('') +
    bye
  );
}
