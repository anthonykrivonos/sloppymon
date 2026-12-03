# Individual values (IVs and EVs)

Two SloppyMon of the same species and level are no longer always equal. The rule is the original
game's own, under the names players use today. It lives in `src/core/values.js`.

## The rule

- **IVs.** Four numbers from 0 to 15 (Attack, Defense, Speed, Special) that an individual has
  from the moment it is met and keeps for life. Its HP value is made of the low bit of each:
  Attack × 8 + Defense × 4 + Speed × 2 + Special × 1.
- **EVs.** Five counters from 0 to 65535 (HP, Attack, Defense, Speed, Special), all 0 on a
  SloppyMon that has just been met. When an opponent goes down, every party member that earns
  experience for it adds that species' five base stats to its counters: the ones that fought
  add them in full, a benched one sharing through Exp. Share adds half (rounded down; 70 percent until 4 December, docs/BALANCE.md), as
  with the experience. With Exp. Share Off only those that fought earn. A fainted member, one
  at level 100 and anyone in storage or at the Day Care earn nothing.
- **Stats.**
  `floor(((base + IV) * 2 + floor(ceil(sqrt(EV)) / 4)) * level / 100) + 5`, and for HP the same
  with `+ level + 10` in place of `+ 5`. The root is capped at 255, so EVs add at most 63
  before the level is applied.
- **When.** Stats are made when a SloppyMon is made and again each time it gains a level or
  evolves, from the EVs it has then. EVs earned since the last level wait for the next one. An
  opponent's EVs are added before its experience, so a level won from it already counts it.

## Who has values of their own

| | IVs | EVs |
| --- | --- | --- |
| A wild SloppyMon met from now on, roaming in the field or stepped on in grass or water, and so anything caught from now on | its own | start at 0, earned once it is the player's |
| Every SloppyMon of a save made before this rule | neutral | earned from now on |
| The starter, the story gifts, a trainer's gift, a revived fossil | neutral | earned from now on |
| Trainers, Gym Leaders, the League | neutral | none |
| Set encounters: the legendary sites, the sleepers, the Tower spirit, the first Route 2 fight | neutral, also once caught | earned once caught |

**Neutral** means the monster has no `ivs`. It computes with the constant 15 in place of
`IV * 2`, an IV of 7.5, which is exactly the game's formula from before:
`floor((2 * base + 15) * level / 100) + 5`. Nothing that existed was re-rolled or changed, and
no trainer's team moved. A neutral SloppyMon still earns EVs and grows with them.

## Where a wild one's IVs come from

A wild SloppyMon draws one number between 0 and 1. Its level comes from that number as before,
and its IVs from a hash of the same number and its species (`wildIvs(species, roll)`), a stream
of its own that takes nothing from the rng of a fight.

- A roaming individual draws the number when it appears (`wildRoll` in `src/wild-behavior.js`,
  from who it is and which appearance this is). What the field shows is what is fought and what
  is caught.
- A step encounter draws two numbers from the rng as it always did, the species and the level.
  The IVs come from the second. No further number is drawn, so every seeded fight has the
  species and level it had.

## On the monster and in a save

```js
mon.ivs        // { attack, defense, speed, special }, 0 to 15. Absent: neutral.
mon.evs        // { hp, attack, defense, speed, special }, 0 to 65535. Absent: none earned.
mon.evsApplied // the EVs its present stats were made with. Absent: none.
```

They are plain fields of the monster and travel with it: party, storage, the Day Care (levels
gained there use them), evolution, a fight saved in the middle, a borrowed form
(`form.ivs`, `form.evs`), and the Hall of Fame record (`ivs`, `evs` of each inductee).

The save version is unchanged (2) and there is no migration step: a missing field is neutral, so
an older save loads to the same stats. On load every value is checked (damaged IVs are neutral,
counters are held to their range, applied EVs cannot exceed earned ones) and the stats are made
again from them. No stat is read from a save. A trainer's team and a set encounter cannot be
given values by a save, and a wild opponent cannot be given EVs.

## For the interface

From `src/core/game.js`:

```js
individualValues(mon)
// { neutral,                                  true when it has no IVs of its own
//   ivs: { hp, attack, defense, speed, special } | null,   null when neutral (show unknown)
//   evs: { hp, attack, defense, speed, special },           0 when none
//   applied: { hp, attack, defense, speed, special } }      EVs its present stats count

wildPreview(state, biome, species, roll)
// The monster a roaming individual will be in a fight started now: species, level, stats,
// moves and IVs, exactly what `encounter` gives when its rng returns `roll` and what a catch
// puts in the party. For a field individual `e`:
//   wildPreview(game, e.biome, e.species, wildRoll(e))
// Starts nothing and changes nothing. Null where no fight would start. A set encounter
// (legendary, the first Route 2 Mankey) comes back neutral, as it is fought.

VALUE_STATS  // ['hp', 'attack', 'defense', 'speed', 'special'], the display order
IV_MAX, EV_MAX            // 15, 65535
statsFor(species, level, ivs, evs)   // { maxHp, attack, defense, special, speed }
statValue(base, iv, ev, level, hp)   // one stat; iv null is neutral
baseStats(species)                   // { hp, attack, defense, special, speed }
wildIvs(species, roll)               // the four IVs of that draw
```

The labels are `term('iv')` and `term('ev')` in the names catalog. The party summary has an
`IV/EV` page (`src/ui/values.js`): five rows, HP, Attack, Defense, Speed, Special. A neutral
SloppyMon shows a dash for each IV.

## Balance

Wild IVs average 7.5, so a wild SloppyMon is on average as strong as before. One individual
differs from neutral by about `15 * level / 100` in a stat at most: ±1 or 2 at level 10, ±3 at
level 20 and ±5 at level 35.

EVs make the player's team stronger as it fights. In the seeded campaign of
`tests/core-campaign.test.js` the team has about +1 in each stat by the third gym (level 17),
+2 by the sixth (level 25), +3 to +4 at the eighth (level 33) and +6 to +7 against the Champion
(level 48), about 5 to 7 percent. Over 22 seeds the campaign needed the same practice fights
and retries as before. Nothing was rebalanced.

Tests: `tests/individual-values.test.js`.
