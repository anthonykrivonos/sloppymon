# Balance

How fast a team grows, and how strong the wild places are. The trainers' and the leaders' teams
are data of their own (`src/core/content.js`, `src/towns.js`, `src/interiors/trainers.js`) and
are not part of this: nothing here changes a team or a level of one.

| Part | File |
| --- | --- |
| What a knock-out pays, who shares | `src/core/battle.js` (`xpFor`, `BENCH_SHARE`, `awardXp`) |
| What a level costs, what badges vouch for | `src/core/state.js` (`xpForNext`, `vouchedLevel`, `vouchFactor`, `grantXp`) |
| The wild places and their levels | `src/core/content.js` (`BIOMES`, `ROAD_HABITATS`), `src/atlas.js` (`habitat` of a road) |
| The journey that measures it | `tests/fixtures/journey.js`, `tools/balance-report.js` |
| The tests | `tests/balance.test.js`, `tests/core-campaign.test.js` |

## What was wrong

A whole playthrough in a browser (3 December, `.playtest/campaign-1203/`) fought only whoever
saw the player and never practised. The party was level 16 at Brock (his strongest: 8), 24 at
Misty (12), 31 at Surge (15), 35 at Erika (18), 49 at Koga (21), 53 at Giovanni (28) and 59 to 64
at the Champion (35): 87 fights, none lost. The causes:

- the trainers' levels are about half the original's, and experience was not: one knock-out
  of an opponent of one's own level paid more than a whole level, at every level;
- whoever sat a fight out earned 70 percent of it, so a party of six grew at once;
- every trainer of a road now comes over and fights (docs/TRAINER-SIGHT.md);
- the wild places were seven habitats for thirty roads: Mt. Moon had the Rock Tunnel's levels
  (a Geodude of 18 beside trainers of 9 to 11), Route 22 beside Viridian was 15 to 21.

## The rules now

**A level costs what it always did**: 12 + 4 × the level. Nothing in a save changes: a
creature keeps its level and its progress, and the figure a save holds (`xpNext`) is the same.

**A knock-out pays less.** To one that fought:

| Opponent | Pays | Was |
| --- | --- | --- |
| a trainer's, of level F | 20 + 2.3 × F | 10 + 5 × F |
| a wild one | 14 + 1.9 × F | 6 + 4 × F |

So the first win in the laboratory is still exactly one level (a level 5 pays 32, and level 5
costs 32), and from there a level takes more and more: 1.2 knock-outs of a trainer's of one's
own level at 10, 1.4 at 20, 1.5 at 30 (it was 0.9 at every level).

**The difference in level counts for more.** With gap = (F + 4) / (level + 4): a stronger
opponent pays gap times as much, up to half again (it was up to 1.8 times); a weaker one pays
gap × gap, down to a fifth (it was gap, down to three tenths). Beating things far below one's
level is worth little; being behind is made up quickly.

**Whoever sits a fight out earns half** (it was 70 percent), of the experience and of the EVs.
Exp. Share is still a setting and still on unless turned off.

**Badges vouch for a level.** Two above the strongest of the next leader: 10 before the first
badge, then 14, 17, 20, 23, 25, 27 and 30, and 37 with all eight (the Champion's strongest is
35). A Champion has no limit. A party member **above** that level keeps 3 percent of the
experience it earns, in a fight and in the Day Care, and the fight's report says so
("… gained 1 XP. It has outgrown your badges and is coasting."). Experience earned at or below
the level and left over on the level above is cut the same way. The next badge lifts the limit.

Why a limit and not only a slower curve: the world is open and the story's own fights are not
in step with the gyms. Between Erika (18) and Koga (21) stand the rival in the tower (25), the
hideout (Giovanni's Persian is 29), the Marowak (30), the Rockets on the roof (27) and a
sleeper (30): forty knock-outs far above Koga, on any way to him. No curve keeps a team that
wins those within three levels of Koga and still lets a team catch up after Giovanni (28) for
the League (30 to 35). The limit does, by construction, whatever road is taken and however
many fights are fought. It is one figure a player can read: Hints explains it on `XP`.

**The Day Care** gives one XP for every two metres walked, as before, and keeps to the same
limit. (A level there costs half as many knock-outs' worth of walking as it did, since a
knock-out pays less: a guest still cannot outgrow the badges.)

## The wild places

Every road has a habitat (`habitat` of the road in `src/atlas.js`). Eleven **families** say who
lives in a kind of country (`BIOMES`: Route 1, Route 2, the forest, the mountain, caves, the
shores, the meadows, the marsh, the Power Plant, the island, Victory Road). Nineteen roads have
a habitat of their own (`ROAD_HABITATS`): the residents of a family at the levels of the
stage the story reaches that road (docs/STORY-STAGES.md). A resident below the level it would
have evolved at is the form it grew from (Nugget Bridge has Pidgey where Cycling Road has
Pidgeotto). The Sloppydex and the site list where a species lives by family, as before.

| Road | Stage | Trainers there | Wild before | Wild now | The leader that stage leads to |
| --- | --- | --- | --- | --- | --- |
| Route 1 | 0 start | 3 to 4 | 2 to 5 | 2 to 5 | 8 |
| Route 2 | 1 dex | 4 to 5 | 5 to 8 | 4 to 7 | 8 |
| Viridian Forest | 1 dex | 5 to 7 | 5 to 9 | 4 to 7 | 8 |
| Route 22 | 1 dex | 5 to 6 | 15 to 21 | 3 to 6 | 8 |
| Route 3 | 2 boulder | 7 to 9 | 8 to 13 | 6 to 9 | 12 |
| Mt. Moon | 2 boulder | 9 to 10 | 12 to 18 | 7 to 10 | 12 |
| Route 4 | 2 boulder | 10 to 11 | 8 to 13 | 8 to 11 | 12 |
| Route 24 | 2 boulder | 8 to 11 | 15 to 21 | 8 to 12 | 12 |
| Route 25 | 2 boulder | 10 to 11 | 12 to 19 | 8 to 12 | 12 |
| Route 5 | 3 cascade | 12 to 13 | 15 to 21 | 10 to 14 | 15 |
| Route 6 | 3 cascade | 12 to 14 | 12 to 19 | 10 to 14 | 15 |
| Route 11 | 3 cascade | 14 to 15 | 15 to 21 | 11 to 15 | 15 |
| Route 7 | 4 thunder | 16 to 17 | 15 to 21 | 14 to 18 | 18 |
| Route 8 | 4 thunder | 16 to 17 | 15 to 21 | 14 to 18 | 18 |
| Route 9 | 4 thunder | 14 to 16 | 19 to 26 | 13 to 17 | 18 |
| Rock Tunnel | 4 thunder | 15 to 17 | 12 to 18 | 14 to 18 | 18 |
| Route 10 | 4 thunder | 16 | 19 to 26 | 13 to 17 | 18 |
| Route 12 | 5 rainbow | 17 to 19 | 12 to 19 | 17 to 21 | 21 |
| Route 13 | 5 rainbow | 18 to 19 | 12 to 19 | 17 to 21 | 21 |
| Route 14 | 5 rainbow | 19 | 18 to 25 | 17 to 21 | 21 |
| Route 15 | 5 rainbow | 19 to 20 | 18 to 25 | 17 to 21 | 21 |
| Route 16 | 5 rainbow | 17 to 18 | 15 to 21 | 17 to 21 | 21 |
| Route 17 | 5 rainbow | 18 to 19 | 15 to 21 | 17 to 21 | 21 |
| Route 18 | 5 rainbow | 18 to 20 | 18 to 25 | 17 to 21 | 21 |
| Safari Zone | 5 rainbow | 19 to 20 | 18 to 25 | 17 to 21 | 21 |
| Power Plant | 6 soul | 15 to 17 | 19 to 26 | 19 to 23 | 23 |
| Route 19 | 6 soul | 21 to 22 | 12 to 19 | 19 to 23 | 23 |
| Route 20 | 6 soul | 22 to 24 | 23 to 30 | 19 to 23 | 23 |
| Route 21 | 7 marsh | 22 to 24 | 12 to 19 | 21 to 25 | 25 |
| Route 23 | 9 earth | 25 to 27 | 27 to 34 | 27 to 34 | 35 |
| Victory Road | 9 earth | 27 to 29 | 27 to 34 | 27 to 34 | 35 |

Two things hold for every road and are tested (`tests/balance.test.js`):

- no wild one of a stage is stronger than the leader that stage leads to (so nothing caught
  where one is due is above what the badges vouch for);
- from stage 3 on, the weakest wild one of a place is at least as strong as the strongest of
  the leader of two stages before: somebody two stages early meets nothing in the grass that is
  not a match for the leader they are on their way to.

Mt. Moon has the mountain's residents now (Geodude, Zubat, Sandshrew, Machop, Clefairy,
Jigglypuff, Paras), as the original's did, and no longer the Rock Tunnel's (Diglett, Onix,
Cubone). A fight there still looks like a cave. Route 22 has the residents of Route 2.

A wild fight saved in the middle at a level a habitat used to have is still read back
(`was` on a family in `BIOMES`). The set encounters (the first Mankey of Route 2 at 7, the
sleepers at 30, the Marowak at 30, the legends) are as they were.

## The journey that measures it

`tests/fixtures/journey.js` plays the game from a new save to the Hall of Fame with the rules'
own commands (fight, switch, catch, heal, shop) and never edits a level, an item or a result.
It is a simulation of the rules, not a recording of a walk, but **who is fought comes from the
real map**: the pilot walks the bed of each road on its way (1.6 m to each side of its line),
and every trainer whose lane covers that bed, tried against the real scenery with the game's
own `sees`, comes over and is fought. That is 74 of the 80 who look for a fight; the other six
stand back from a road (a quay, a pier, a side street) and are met by going to them, as the
sailor on Vermilion's quay and the Rocket east of Celadon are. Every trainer of a gym is fought before its leader.

The seed gives the rolls and the choices of the way that the open world leaves:

- the rival on Route 22 before Brock, after him, or on the way to the League;
- Nugget Bridge and the cape before Misty or after her;
- to Celadon by the tunnel and Lavender (the story's way) or straight through Saffron;
- to Fuchsia past the sleeper of Route 12 or the one of Route 16;
- to Cinnabar over Routes 19 and 20 or down Route 21;
- Route 11, the Safari Zone, the dojo, the Power Plant road, and how many Channelers.

The pilot catches a Mankey and a Geodude and takes the three gifts. It answers every "forget
which move?" (docs/MOVES.md): it gives up whichever of the five moves is worth least. It
heals in towns and before a leader, buys Potions, mends a partner on the road while Potions
last, and uses a move that puts an opponent to sleep or paralyses it against one that is
quicker. A fight lost on the road is fought again; after three losses to somebody of the road
it walks round them and comes back with the next badge. After a second loss to anybody it
fights two wild ones before trying again (the "practice fights" below).

**Careless** play (`--careless`): whoever is in front, its most powerful move whatever the
opponent, no switch that is not forced, no Potion, and the old automatic rule for a fifth move.
**Avoiding** (`--avoid`): nobody of the roads and no gym trainers, only the leaders, the rival,
the Rocket pair and the League.

```sh
bun tools/balance-report.js 10              # the table below, for 10 seeds
bun tools/balance-report.js 40 --careless
bun tools/balance-report.js 10 --avoid --lost
```

## Before and after

Ten seeds (1947 and every 389th after it), the same journeys on the rules of `31f2734` and on
these. "Strongest" is the highest level in the party on the way in.

| Opponent | Strongest of theirs | Strongest partner before | Strongest partner now | Weakest of the party now | Attempts now |
| --- | --- | --- | --- | --- | --- |
| Brock | 8 | 13 to 15 | 11 | 10 | 1 |
| Misty | 12 | 23 to 27 | 15 | 13 to 14 | 1 |
| Lt. Surge | 15 | 30 to 31 | 18 | 14 to 16 | 1 |
| Erika | 18 | 36 to 41 | 21 | 15 to 18 | 1 |
| Koga | 21 | 51 to 54 | 24 | 21 to 24 | 1 |
| Sabrina | 23 | 54 to 56 | 26 | 22 to 25 | 1 to 3 |
| Blaine | 25 | 56 to 59 | 28 | 24 to 26 | 1 |
| Giovanni | 28 | 59 to 62 | 30 to 31 | 25 to 27 | 1 |
| Lorelei | 30 | 63 to 66 | 35 | 27 to 29 | 1 |
| Bruno | 31 | 65 to 68 | 36 to 37 | 29 to 31 | 1 |
| Agatha | 32 | 66 to 69 | 37 to 38 | 30 to 32 | 1 |
| Lance | 34 | 67 to 70 | 38 | 31 to 34 | 1 |
| The Champion | 35 | 68 to 71 | 38 | 31 to 36 | 1 or 2 |

| Over the ten journeys | Before | Now | Now, careless | Now, avoiding |
| --- | --- | --- | --- | --- |
| Fights | 106 to 115 | 109 to 118 | 116 to 134 | 40 to 79 |
| Fights lost | 0 | 0 to 5 | 5 to 11 | 5 to 18 |
| of them to a leader or the League | 0 | 0 to 2 | 1 to 8 | 5 to 18 |
| Practice fights | 0 | 0 to 4 | 2 to 16 | 19 to 45 |
| Team at the end | 52 to 73 | 32 to 38 | 31 to 38 | 27 to 38 |

Before, the player who avoided everybody needed 9 to 13 practice fights for the whole game and
ended at 39 to 50; now 19 to 45, most of them before Sabrina.

Over forty seeds seven of the eight leaders fall at the first attempt in every journey, and
so do the first three of the League; Lance takes a second attempt in 2 journeys and the
Champion in 5. The tests hold ten seeds to the band: the strongest partner from two below a
leader's strongest to three above it, and 33 to 38 at the Champion.

### What is still hard, and what is not level

- **Sabrina.** Her Kadabra (22) and Alakazam (23) know Psychic and Recover, outrun every
  partner the journey has and knock most of them out in one or two blows. At level 25 the
  pilot beat her at the first attempt in a quarter of the journeys; at 26, where the limit
  lets a team arrive, in 28 of forty at the first attempt, 6 at the second and 6 at the third
  or fourth. (That is why badges vouch for two levels past a leader and not for one.) A level
  more would settle it, and so would a level less on her side: her team was not to be changed
  here. A player who avoids trainers and arrives at 20 needs many attempts.
- **The story's fights above their gym.** The hideout's Giovanni (Persian 29) and the pair
  before him are lost about once a journey with a party of 21 to 24, and so is the Rocket by
  Silph in Saffron (20 to 22), whose lane crosses the end of Route 7: he is met by a party of
  18 on the way to Erika, and is walked round until the next badge in some journeys.
- **A sleeper is level 30.** A player who catches one before Koga has a partner nine levels
  above his strongest. It earns 3 percent until the eighth badge, and it is the best answer to
  Sabrina there is. The journey does not catch it.
- **Careless play loses fights, and seldom a gym.** With a party of six two or three levels
  above a leader's two or three, the first attempt usually wins whatever is pressed. The
  losses are on the road and in the League.

## In a browser

`.playtest/campaign-1204/` replayed the game from a new save with the pilot of the 3 December
playthrough (real key presses and clicks, the game's own collision map, the stepped clock), on
the build of this change, to the fourth badge and into the tower:

| Leader | Their strongest | Party on the way in, 3 December | Party on the way in, now |
| --- | --- | --- | --- |
| Brock | 8 | 15, 15 | 11, 11 |
| Misty | 12 | 23, 22, 19, 13 | 15, 15, 15, 12 |
| Lt. Surge | 15 | 31, 29, 27, 24, 20 | 18, 18, 18, 18, 16 |
| Erika | 18 | 34, 31, 33, 28, 25, 23 | 21, 21, 20, 20, 20, 19 |

58 fights, 56 won. Lost: Youngster Lark on Route 4, met with a party at 1, 0 and 2 HP after the
Rocket pair and the hiker (17 turns each) and no Potion left; and the rival in the tower
(20 to 25) against a whole party of 21 to 23. On 3 December nothing was lost in 87 fights. Each
leader fell at the first attempt. Running in from the door, the pilot was seen by Liam and Ren
in Pewter, Luis in Cerulean and Dwayne in Vermilion (Brock had been reached with no gym fight).
The Geodude of Mt. Moon was level 10 (it had been 18). "Forget which move?" was asked 21 times
and answered by clicks on its rows. No script error. The replay stops in the tower: the pilot's
own script does not yet know what to do when it wakes in a Center there (it never lost before).
Badges 5 to 8 and the League were not replayed in a browser.
