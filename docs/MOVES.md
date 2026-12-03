# Moves

All 165 moves of the original Yellow are moves of the rules. Each one is learned by some
SloppyMon, behaves in a fight as it did in 1998, and plays its own animation.

This page is in IDs (`Thunderbolt`, `Leech Seed`); what a player reads is the joke name from
`src/locales/names/copy.en.json` (`docs/renames.tsv`).

## Where the numbers come from

| Part | File | What it is |
| --- | --- | --- |
| Import | `tools/moves-import.js` | Run by hand. Reads the public disassembly of the game at the commit `tools/music-import.js` pins: the move table, the list of frequent critical hits, the type chart, and for every species its types, base stats, four starting moves, machine list and level-up list. Nothing is interpreted. |
| Reference | `src/core/yellow/moves.json`, `src/core/yellow/learnsets.json` | What the importer wrote. Never edited by hand. |
| Move rules | `src/core/moves.js` | Says what each of the original's effect constants means, and builds the move table from the reference. |
| Learn rules | `src/core/learnsets.js` | Builds what each species knows and learns from the reference. |
| Arithmetic | `src/core/strike.js` | Damage, the roll, critical hits, accuracy and stat stages, in whole numbers as the original does them. |
| The fight | `src/core/battle.js` | The turn and every effect family. |

To import again: `bun tools/moves-import.js` (or `--from <folder>` with a local copy of the pinned
commit, or `--check` to compare with the committed data).

## The table

`tests/moves-table.test.js` compares the table of the rules with the reference for all 165, by ID:
type, power, accuracy, PP and effect. **164 are equal. One differs on purpose:**

| Move | Field | Original | Here | Why |
| --- | --- | --- | --- | --- |
| Struggle | type | Normal | none | A Normal move cannot touch a Ghost, so two Ghosts out of PP could never end their fight. Everything else about it is the original's: power 50, and the user loses half of the damage it deals. |

The same test holds the type chart pair for pair, that a move is physical or special by its type
(as before 1999), the four frequent-critical-hit moves, and the types and base stats of all 151
species. A second, older record of the table (`tests/fixtures/yellow-moves.tsv`) agrees with the
import.

Before this, 83 of the 165 were defined, 57 of those with other numbers than the original, and 82
were animations only.

## Who learns what

Every species has the original's four starting moves and its level-up list, in order.

### Learn levels

This game's levels are about half the original's. Its trainers stand at 8, 12, 15, 18, 28, 34 and
35 where the original's stood at 12, 21, 28, 32, 55, 62 and 65. A move the original teaches at
level `L` is learned here at

- `L`, up to level 5 (the first routes were not compressed), and
- `5 + (L - 5) / 2` above it, a half rounded up.

So the partner learns Tail Whip at 6 as in the original, Thunderbolt at 16 (26), Thunder at 23 (41).
The latest move in the game is learned at 43 (Mewtwo's Amnesia, 81), and every move can be owned
by level 33.

Keeping the original's levels was the other choice. It would have put most signature moves after
the Champion.

### Four moves

**A party member that knows four moves and meets a fifth asks its trainer**, as in the original
(the next section). Everybody else has the automatic rule: every wild SloppyMon, every
trainer's, and a guest of the Day Care. There the move it learned earliest makes room, as in the
original's Day Care, **except that its strongest attack is never the one given up**. A wild one
is built by that rule from its species' list, so one caught knows what one raised without a
single answer would know. (The original gives a wild one plainly its last four, which leaves
some with no attack at all.)

"Strongest" is one figure a move: power times accuracy, half again for the user's own type, with
plain allowances for moves that strike several times, take two turns or knock their user out
(`attackWorth` in `src/core/moves.js`).

### "Forget which move?"

Found by playing the game through: a Geodude gave up Rock Throw for Explosion and was left with
one attack that does not knock it out; the partner lost Thunder Wave and Quick Attack without a
word. Now the player chooses.

| Part | File |
| --- | --- |
| What waits, and the answer | `src/core/state.js` (`grantXp` with `choose`, `pendingMove`, `settleMove`, `mon.learning`) |
| The question on screen | `src/ui/learn-prompt.js`, drawn by `src/interface.js` (`service`) |
| When it is asked | `src/main.js` (`learn`, `idle`) |
| The words | `src/locales/battle/copy.en.json`, group `learnPrompt` |

**The rule.** When a party member earns a level in a fight (it fought, or it shared the
experience) and the level, or the evolution it brings, has a move for it:

- with fewer than four moves it learns the move at once, as before;
- with four it learns nothing and forgets nothing. The move **waits** (`learning`, a list on
  that party member, oldest first, at most eight), and the fight's report says
  "{name} wants to learn {move}."

**The question** is asked when nothing else has the screen: after the fight's report has been
read, after the evolution's scene and its report, and after a reload. One move at a time, for
the party from the front, in the order the moves were met:

1. "{name} wants to learn {move}. But {name} already knows four moves. Forget one to make room
   for {move}?" **Yes** / **No**. Under it, what the new move is: its type, power, accuracy
   and PP from the move table.
2. **Yes**: "Which move should {name} forget?" The four moves with their PP, and **Cancel**.
   A move: "1, 2 and... Poof! {name} forgot {old}. And... {name} learned {move}!" The new move
   takes the old one's place in the list with all its PP; the other three keep theirs.
3. **No**, or **Cancel** (or Back) at the list: "Stop learning {move}?" **Yes** / **No**.
   **Yes**: "{name} did not learn {move}." It is not offered again. **No**: back to 1.

Each answer is saved at once. Continue goes on to the next move that waits, or back to the game.

**How it is drawn.** It has no window of its own: the question is the interface's text window
and its rows are the interface's choice window (`ui.service`), as at a Center's counter. So it
answers to keys (the cursor and Confirm; Back is No, and at the list it is Cancel), to a tap
on a row, and to a pad (A). The rows wait for the question to be printed; what happened is
typed like speech and can be hurried, never skipped. While it is open nothing else the game is
sent reaches the field, and if anything takes the text window away it is put back. With Hints on,
each of the four moves has its card. `tests/menu-system.test.js` walks its five windows with
every other surface, and `/menus?show=move%20prompt` on the QA server shows them: nothing is
painted off the system at 1348 x 890, 390 x 844 or 844 x 390, and the five rows of the list stand
clear of the text window at each (`docs/screens/move-prompt-desktop.jpg`, `-phone.jpg`,
`-landscape.jpg`).

**In a save.** `learning` is a new optional field of a party member (a list of move IDs), in
the same save version. A save without it loads as it did. A save with it reads back byte for
byte, in the field and in the middle of a fight, so closing the game on the question loses
nothing: the question is asked again when the journey is continued. Unknown moves and repeats
in it are dropped on loading. A party member put in storage keeps what waits and is asked when
it is back in the party. An answer is refused during a fight.

`tests/learn-prompt.test.js` holds the rule at cases worked out from the learn lists (Pikachu at
10, Mankey that evolves at 26 and wants Rage, Abra that becomes a Kadabra with two moves
waiting, a Geodude that gains two levels, the bench), the save, and the question by taps, by
keys and by a pad in the real interface.

### Evolving

In the original a SloppyMon that evolves learns only a move listed at exactly its new level. This
game's evolution levels and learn levels were compressed apart (Abra evolves at 16 as ever, but
Kadabra's Confusion is now a level-11 move), so the rule is wider: on evolving it learns every move
the new form has by that level that the form it was could not have had by then. Three starting
moves that neither form learns by level come with it too: Harden for Kakuna, Screech for Golbat,
and Kinesis for Kadabra, which the original only shows on a Kadabra met wild.

### Moves the original taught only by machine

Seventeen moves are in no level-up list of the original. There are no machines here. A few of the
species that could take the machine learn the move by level, at the level this game reaches the
place the original handed it out. `tests/learnsets.test.js` checks each species against the
original's machine lists.

| Move | Level | Learned by |
| --- | --- | --- |
| Bide | 8 | Onix |
| Bubble Beam | 12 | Staryu, Starmie |
| Flash | 14 | Abra |
| Cut | 15 | Farfetch'd |
| Mega Drain | 16 | Tangela |
| Soft-Boiled | 18 | Chansey |
| Toxic | 19 | Venonat, Venomoth |
| Fly | 20 | Pidgeotto, Pidgeot, Fearow |
| Mimic | 20 | Mr. Mime |
| Razor Wind | 21 | Golbat |
| Surf | 21 | Wartortle, Blastoise, Lapras, Gyarados |
| Egg Bomb | 22 | Chansey, Exeggutor |
| Psywave | 22 | Kadabra, Alakazam |
| Strength | 24 | Machoke, Machamp |
| Fire Blast | 25 | Arcanine, Magmar |
| Fissure | 25 | Dugtrio |
| Rock Slide | 28 | Rhydon, Golem |

The leaders who handed those machines out show them: Brock's Onix has Bide, Misty's Starmie Bubble
Beam, Erika's Tangela Mega Drain, Koga's Venomoth Toxic, Sabrina's Kadabra Psywave, Blaine's
Arcanine Fire Blast, Giovanni's Dugtrio Fissure and his Rhydon Rock Slide.

### One change to the fields

Jynx also appears on the coastal routes (levels 12 to 19, rarely). The original hands one over in
Cerulean. Met only at Cinnabar, at 23 and up, it would have given up Lovely Kiss already.

### Every move can be owned

`tests/learnsets.test.js` proves it for 164 moves: each is known by a SloppyMon a player meets, or
learned by one they own, by level 35 (the Champion's strongest). Struggle is not learned: it is what
a SloppyMon with no PP left does.

## The rules

As in the original, for every effect family the 165 use (`tests/moves-rules.test.js` holds each at
cases worked out by hand; the arithmetic is written beside every number):

| Family | Rule |
| --- | --- |
| Damage | The original formula in whole numbers, the roll from 217 to 255 out of 255, half again for the user's type, the type chart one type at a time, stats above 255 quartered. |
| Critical hits | Half the species' base Speed out of 256. Slash, Karate Chop, Razor Leaf and Crabhammer have eight times that. The level counts twice, and stages, a burn and both screens are ignored. |
| Accuracy and evasion | Stages like any stat. Swift never misses. |
| Stat stages | Six up and six down by the original's table, and no stat above 999. An opponent's stat-lowering move misses a quarter of the time besides, as the original's do. |
| Sleep | One to seven turns. The turn it wakes on is spent waking. |
| Poison, bad poison | A sixteenth after the bearer's own move. Toxic's grows by a sixteenth a turn. |
| Burn | A sixteenth, and half Attack. |
| Paralysis | A quarter of the turns lost, a quarter of the Speed. Thunder Wave does nothing to Ground and does work on Electric. |
| Freeze | Never thaws by itself. A Fire blow that can burn thaws it, and Haze. |
| Confusion | Two to five turns, half the time a typeless blow of power 40 at itself. |
| Flinch | Takes the move of the one that has not moved yet. |
| Leech Seed | A sixteenth, given to the other side. Not on Grass. |
| Binding (Wrap, Bind, Fire Spin, Clamp) | Two to five turns of the same damage. The target cannot move. |
| Several hits | Two to five (two or three, three times in eight each; four or five, once in eight each), the same damage each. Double Kick and Bonemerang twice; Twineedle twice and may poison. |
| Two turns | Gather, then strike; the PP is spent once. Fly and Dig are out of reach in between, except for Swift. |
| Hyper Beam | A turn of recharging after it lands, unless it knocked the target out. |
| Set damage | Sonic Boom 20, Dragon Rage 40, Seismic Toss and Night Shade the user's level, Super Fang half of what is left, Psywave up to one and a half levels. No type chart: immunities are ignored, as in the original. |
| One-hit knock-outs | Everything the target has, 30 times in 100, never on a faster target, and not against an immune type. |
| Recoil, crash | A quarter of the damage dealt (Struggle: half). A Jump Kick that misses costs 1 HP. |
| Drain | Half of the damage dealt. Dream Eater only on a sleeper. |
| Self-Destruct, Explosion | The user faints; the target's Defense counts as half. |
| Healing | Recover and Soft-Boiled half of the maximum. Rest all of it and two turns of sleep. |
| Substitute | A quarter of the maximum HP for a stand-in with one HP more. It takes the blows; behind it no poison, no confusion, no lowered stat. Sleep and paralysis get through. |
| Reflect, Light Screen | Double Defense or Special while the user stays. |
| Mist, Haze, Focus Energy | Mist stops stat-lowering moves. Haze wipes stages and passing states and cures the other side only. Focus Energy: see below. |
| Disable | One of the target's moves, at random, for one to eight turns. |
| Mimic, Mirror Move, Metronome | A borrowed move for the fight; the opponent's last move; any move but itself and Struggle. |
| Transform, Conversion | The opponent's stats, types and moves at 5 PP; the opponent's types. |
| Counter, Bide | Twice the last Normal or Fighting blow taken, going last; twice what was taken over two or three turns. |
| Rage, Thrash, Petal Dance | Rage for the rest of the fight, Attack up with every blow taken. Three or four turns of Thrash, then confusion. |
| Teleport, Whirlwind, Roar | End a wild fight (by the original's level rule) and fail against a trainer. A wild Abra does teleport away. |
| Pay Day | Twice the user's level in coins a use, picked up by the winner. |
| The turn | Quick Attack first, Counter last, otherwise by Speed; equal Speeds are a coin toss. What a condition takes, it takes after the bearer's own move. |

### Where the original is not followed

Known slips of the cartridge that are deliberately not reproduced, and a few simplifications:

1. **Focus Energy** multiplies the chance of a critical hit by four. On the cartridge it divides it
   by four.
2. A move of 100 accuracy never misses. (The cartridge misses one time in 256.)
3. Paralysis always costs Speed and a burn always costs Attack. (On the cartridge a later stat
   change can undo or double them.)
4. Fly and Dig: a user that falls asleep, is frozen, is fully paralysed or hurts itself in confusion
   comes down. (The cartridge can leave it out of reach for good.)
5. Recover, Soft-Boiled and Rest do not fail at the HP differences where the cartridge's do.
6. Substitute needs more HP than it costs. (The cartridge lets the user faint making one.)
   Confusion damage goes to the confused one, never to the opponent's stand-in.
7. Bad poison does not share its counter with Leech Seed, and Rest ends it.
8. Psywave deals at least 1 for both sides. (The opponent's can deal 0 on the cartridge.)
9. Binding begins only when the first blow lands, and never on a target the move cannot touch.
10. Explosion's user faints even when it only broke a stand-in.
11. Counter answers the last blow the user took since it last acted. (The cartridge reads the last
    damage anyone dealt, which carries over turns in odd ways.)
12. Mimic borrows a move at random for the player too. (The cartridge lets the player choose.)
13. Struggle has no type (above).
14. A copied form ends when the opponent it was copied from faints, as it did before these rules.
15. The original's badge boosts, its trainer AI classes and its items are not part of this game.
    Trainers choose by the game's own simple scorer, which only ever picks a move that can be
    used and goes on with a move it is locked into.

## The turn, as it is told

The rules report a turn as beats (`src/turn.js`, `src/moves/stage.js`). New with these rules:

- a `move` beat for every blow of a move that strikes more than once (`hit`, `of`), then a line
  saying how often it hit; each blow plays the move's score, and Double Kick shows one leg a blow;
- a `move` beat with `result: 'charge'` for the gathering turn of a two-turn move, held at the
  user's side with its own line ("took in sunlight", "flew up high" …), and an ordinary one for
  the strike;
- `result: 'done'` for a move on the user or the field that worked, `'call'` for Metronome and
  Mirror Move handing over to another move;
- `stuck` beats for sleep, waking, freeze, flinch, recharging, being bound and a disabled move;
- `ail` beats when a blow leaves a condition behind (a burn, a freeze, confusion, a lowered stat);
- `hurt` beats for a burn, Leech Seed, confusion and a crash, beside poison and recoil.

Every line is in `src/locales/battle/copy.en.json`. A move's result is typed on from its "used"
line, so nothing is typed twice and a long line is read in full. Nothing can be skipped.

While a SloppyMon gathers a move, is locked into one or must recharge, the original shows no menu.
Here FIGHT is the one command left and it goes on with the move. A disabled move is greyed out.

## Saves

The format is the same version, with new optional fields only:

- a monster's `status` may be `burn` or `freeze`, and sleep may last up to 7;
- a fight has `playerVol` and `enemyVol` (the turn states of each side, every key always present),
  `coins`, and `accuracy` and `evasion` among its stages. A fight saved before reads back with all
  of them neutral.

**A SloppyMon in a save keeps the moves it was saved with**, in order, with their PP. It is never
given its species' list again. (Before, moves were made again from the species and level at every
load and every level.) A move's power, accuracy and PP limit always come from the table, never from
the save, so an older save shows the original's numbers for the moves it already had.

A fight saved in any turn state reads back byte for byte and goes on as it would have
(`tests/moves-saves.test.js`, 21 states). A fight that cannot be kept leaves nothing borrowed
behind: a mimicked move and a copied form go back.

## Balance

How fast a team grows and how strong the wild places are is docs/BALANCE.md: experience was
retuned on 4 December (a knock-out pays less, badges vouch for a level, the bench earns half,
every road has the wild levels of its stage), with the tables before and after.

When the 165 moves came in (before that retuning), `tests/core-campaign.test.js` played a
journey that fought only the leaders: 9 to 11 practice fights and 0 or 1 retries before and
after the moves, team at the end 46 to 50 before and 44 to 51 after. The opening duel in Oak's
lab is closer than it was then: the partner's Thunder Shock and Eevee's Tackle are the
original's. Losing it is allowed, as in the original.

## Not done

- **Fly and Dig are not drawn out of reach.** The gathering turn plays the move's score held at the
  user's side; the model stays on its spot until the strike.
- **No machines as items.** The seventeen machine moves are learned by level.
