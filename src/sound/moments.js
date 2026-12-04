// Every moment at which SloppyMon asks for one of the original's sound effects: the effect ID
// the original's code uses at that moment and what its code does around the sound. The game
// plays a moment by its key (FieldSound.play, FieldSound.cry). What each moment is, and where
// the original does it, is in docs/sound-moments.tsv (one row per key, held to this table by
// tests/sound-moments.test.js) and docs/SOUND-EFFECTS.md.
//   wait   the original waits for the sound to end (a text holds until then)
//   after  the original first waits for the sound before it
//   force  the original clears the effect channels first, so nothing can refuse it
//   pitch, tempo   the two modifier bytes the original sets before a battle effect
//   bank   the sound bank the original has loaded at that moment, when the song here differs
const m = (id, how = {}) => Object.freeze({ id, ...how }),
  c = (how = {}) => Object.freeze({ ...how });

export const MOMENTS = Object.freeze({
  'menu.press': m('SFX_PRESS_AB'),
  'text.next': m('SFX_PRESS_AB', { after: true }),
  'menu.start': m('SFX_START_MENU'),
  'menu.swap': m('SFX_SWAP', { after: true }),
  'menu.save': m('SFX_SAVE', { after: true, wait: true }),
  'pc.on': m('SFX_TURN_ON_PC', { wait: true }),
  'pc.off': m('SFX_TURN_OFF_PC', { wait: true }),
  'item.heal': m('SFX_HEAL_HP', { after: true }),
  'mart.purchase': m('SFX_PURCHASE', { after: true, wait: true }),
  'daycare.pay': m('SFX_PURCHASE', { after: true }),
  'field.inside': m('SFX_GO_INSIDE'),
  'field.outside': m('SFX_GO_OUTSIDE'),
  'field.collision': m('SFX_COLLISION'),
  'field.warp': m('SFX_GO_OUTSIDE'),
  'field.arrow': m('SFX_ARROW_TILES'),
  'field.fly': m('SFX_FLY'),
  'field.land': m('SFX_FLY'),
  'field.horn': m('SFX_SS_ANNE_HORN', { after: true }),
  'field.switch': m('SFX_SWITCH', { after: true, wait: true }),
  'field.unlock': m('SFX_GO_INSIDE'),
  // (the original names the first bank for both: a lift is under a song of the third, where
  // the bell's number is another sound)
  'lift.rattle': m('SFX_COLLISION', { force: true, bank: 1 }),
  'lift.arrive': m('SFX_SAFARI_ZONE_PA', { force: true, wait: true, bank: 1 }),
  'item.found': m('SFX_GET_ITEM_1', { wait: true }),
  'item.key': m('SFX_GET_KEY_ITEM', { wait: true }),
  'battle.trainer': m('SFX_TRAINER_APPEARED', { pitch: 0, tempo: 0x80, wait: true, bank: 2 }),
  'battle.hit': m('SFX_DAMAGE', { pitch: 32, tempo: 48, force: true, bank: 2 }),
  'battle.hit.super': m('SFX_SUPER_EFFECTIVE', { pitch: 224, tempo: 255, force: true, bank: 2 }),
  'battle.hit.weak': m('SFX_NOT_VERY_EFFECTIVE', { pitch: 80, tempo: 1, force: true, bank: 2 }),
  'battle.toss': m('SFX_BALL_TOSS', { bank: 2 }),
  'battle.poof': m('SFX_BALL_POOF', { bank: 2 }),
  'battle.shake': m('SFX_TINK', { bank: 2 }),
  'battle.caught': m('SFX_CAUGHT_MON', { wait: true, bank: 2 }),
  'battle.dex': m('SFX_DEX_PAGE_ADDED', { wait: true, bank: 2 }),
  'battle.fall': m('SFX_FAINT_FALL', { pitch: 0, tempo: 0, after: true, bank: 2 }),
  'battle.thud': m('SFX_FAINT_THUD', { wait: true, bank: 2 }),
  'battle.run': m('SFX_RUN', { after: true, wait: true, bank: 2 }),
  'battle.heal': m('SFX_HEAL_HP', { after: true, bank: 2 }),
  'battle.level': m('SFX_LEVEL_UP', { wait: true, bank: 2 }),
  'battle.learned': m('SFX_GET_ITEM_1', { wait: true, bank: 2 }),
  'battle.forgot': m('SFX_SWAP', { after: true, wait: true, bank: 1 }),
  'evolve.begin': m('SFX_TINK', { force: true }),
  'evolve.done': m('SFX_GET_ITEM_2', { after: true, wait: true }),
  'oak.ball': m('SFX_BALL_TOSS', { bank: 2 }),
  'oak.poof': m('SFX_BALL_POOF', { bank: 2 }),
});

/** Where a species' call is heard. `pitch` and `tempo` are what a move adds to the call's own. */
export const CRY_MOMENTS = Object.freeze({
  'cry.wild': c({ wait: true }),
  'cry.foe': c({ wait: true }),
  'cry.own': c({ wait: true }),
  'cry.faint': c({ wait: true }),
  'cry.move': c(),
  'cry.dex': c({ wait: true }),
  'cry.deposit': c({ wait: true }),
  'cry.evolve.old': c({ wait: true }),
  'cry.evolve.new': c(),
  'cry.field': c({ wait: true }),
  'cry.starter': c(),
  'cry.legend': c({ wait: true }),
  'cry.daycare': c(),
  'cry.gift': c(),
});

