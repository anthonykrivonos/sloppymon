# Places ahead of the story

The world is open: nothing stops a new player walking to the last town. So every place has a
**stage**, the point of the story at which a player is meant to arrive there. Arrive earlier
and the place is *ahead* of you: a local walks up and says so, the place board and the Town
Map say so, and the wild SloppyMon and the trainers there do the rest. Nothing is blocked and
no level is changed. The gates of the gyms and the League are the rules' own, as before.

| Part | File |
| --- | --- |
| The stages and `ahead(state, placeId)` | `src/story/stages.js` |
| Who warns where, what is remembered | `src/story/early.js` |
| Their lines, and the ordinary lines of the nine new locals | `src/locales/world/early.en.json` |
| The walk up and the text window | `src/spot.js` (docs/TRAINER-SIGHT.md) |
| The board's line, the map's mark | `src/interface.js` (`area`), `src/ui/atlas.js`, `src/ui/early.css` |

## The stages

A player's progress is the last stage reached: nothing, the Sloppydex, then one for each
badge in the order the gyms are fought, then the title. `ahead` is the place's stage minus
that, never below 0. From the original's order (docs/YELLOW-SCENE-COVERAGE.md) and this game's
order of gyms.

| Stage | You have | Places due |
| --- | --- | --- |
| 0 start | nothing | Pallet, Route 1, Viridian |
| 1 dex | the Sloppydex | Route 2, Viridian Forest, Pewter (its gym, the museum), Route 22 |
| 2 boulder | 1 badge | Route 3, Mt. Moon, Route 4, Cerulean (its gym), Routes 24 and 25 |
| 3 cascade | 2 badges | Route 5 (the Day Care, the Underground Path), Route 6, Vermilion (its gym), Route 11 |
| 4 thunder | 3 badges | Route 9, Rock Tunnel, Route 10, Lavender, Route 8, Saffron (the city), Route 7, Celadon (its gym, the Game Corner) |
| 5 rainbow | 4 badges | the tower, Routes 12 to 15, Routes 16 to 18, Fuchsia (its gym), the Safari Zone |
| 6 soul | 5 badges | Routes 19 and 20, the Power Plant; in Saffron: its gym, Silph, the dojo |
| 7 marsh | 6 badges | Route 21, Cinnabar (its gym, the mansion) |
| 8 volcano | 7 badges | Viridian Gym |
| 9 earth | 8 badges | Route 23, Victory Road, Indigo Plateau, the League |
| 10 champion | the title | the cave under the bridge |

A building has its town's stage unless it is listed. Each gym is due exactly when the rules
let it be fought. Saffron is due with Celadon, as its guards have had their drink by then in
the original: the way from Lavender to Celadon comes up out of the Underground Path inside
Saffron's bounds. Before that the way round it is the Underground Path, whose doors stand on
ground that is already due.

## The warning

When a player is in a place that is ahead of them and comes within a warden's notice (8 m,
10 m for a few who stand back, with nothing between the two), the warden walks up with a "?",
says their line and lets the player go. The line ends in the player's own objective
(`objective(state)`, by name). There is no fight and no theme, only the sound of a word.
The player has control again as soon as the line is read, and may walk on.

| Place | Who | The idea |
| --- | --- | --- |
| Route 2 | the old man on the road north (`viridian-oldman`) | the original's: he has had his coffee, so he only judges |
| Viridian Forest | the bug catcher at its mouth (`forest-tip`) | |
| Pewter | the trainer on the road in (`pewter-trainer`) | |
| Route 22 | a youngster by a fence post (`route22-youngster`, new) | |
| Route 3 | the boy at the east gate (`pewter-guide`) | the original's: he is supposed to walk you back to the gym |
| Mt. Moon | a hiker at the mouth (`moon-mouth-hiker`, new) | |
| Cerulean | the neighbour by the Center (`cerulean-witness`) | |
| Route 5 | a traveller (`route5-traveller`, new) | points at the Underground Path |
| Vermilion | a sailor on the road in (`vermilion-north-sailor`, new) | |
| Route 9 | a gardener by a stump (`route9-gardener`, new) | the original's tree to cut: nobody came, so they chewed through it |
| Lavender | the man by the tower (`lavender-scope`) | |
| Celadon | the man with the Poliwrath (`celadon-poliwrath-man`) | |
| Saffron | its four gate guards (`saffron-guard-*`) | the original's: too thirsty to stop anybody |
| Route 16 | a sightseer by the sleeper (`route16-sightseer`, new) | the original's sleeper on the road |
| Route 12 | a fisherman by the sleeper (`route12-fisherman`, new) | the same |
| Fuchsia | the swimmer in the west, the boy in the east | |
| Safari Zone | the fisherman watching the Slowpoke | |
| Power Plant | a researcher (`plant-researcher`, new) | |
| Cinnabar | the islander | |
| Route 23 | a gate guard (`route23-guard`, new) | the original's badge check: he may only sigh |
| Indigo Plateau | the veteran trainer | |

Twenty-five wardens for twenty-one places: every town a journey can be early in, the first
road, cave or zone of each stretch, and every place where the original turned players back.
The roads between a warned way in and its town (Routes 4, 6, 7, 8, 10, 11, 13 to 15, 17, 18,
24, 25, Rock Tunnel, Victory Road) have the place board's line and no warden; the open sea
(Routes 19 to 21) has nobody standing on it. `tests/story-stages.test.js` lists both sets, so
a new place has to be decided.

## What is remembered

In the journey's save, beside the rules' state and not in it: `early: { known, places }`.

- `places`: place id to the progress at which its warning was last given. **A warning is given
  once a place at each stage of the journey**: early in Cerulean before the Sloppydex, and
  once more with it (the objective has changed), and never again once Cerulean is due.
- `known`: the stage of the furthest town the journey had already been to when the record was
  first read. Nothing at or below it is ever warned about. A new journey starts at 0.

A save from before this has no `early`: `known` is worked out from the towns on its map, so
somebody already living in a late town is not told they are early there or anywhere on the
way to it. The field is optional and unknown values are dropped; the rules' state is untouched
and old saves load as they did. It is written with the next save.

Warnings obey the same rules as a trainer's spot (docs/TRAINER-SIGHT.md, Never unfair), except
that they do not wait for the Sloppydex.

## The place says so too

- **The place board** gains a second line under a rule, in its own style: "Recommended: the
  Sloppydex", "Recommended: 1 Badge", "Recommended: 4 Badges". It stays up 4.6 s (2.7 s
  without). Buildings have it too (a gym that is not the next one, Silph).
- **The Town Map** strikes through the square of every town ahead of the story, has "Ahead of
  you" in its legend, and says why under the selected town: "Ahead of your story: 4 Badges
  recommended." The button of each such town says it to a screen reader.
- **The objective** in the Start menu and the navigation target are the real objective, as
  before.
- The partner's idle behaviour is unchanged: a hang-back was not cheap to do well and was left
  out.

## The danger

Levels are not scaled. With a party at the level of its stage (the ace of the gym just
beaten), two stages ahead looks like this:

| You are at | Party | Two stages ahead | Wild there | Trainers there |
| --- | --- | --- | --- | --- |
| start | Lv. 5 | Route 3 to Cerulean | 6 to 12 | 7 to 11 |
| dex | Lv. 7 | Routes 5, 6, 11 | 10 to 15 | 12 to 15 |
| boulder | Lv. 8 | Route 9 to Celadon | 13 to 18 | 14 to 17 (the Rocket by Silph 20 to 22) |
| cascade | Lv. 12 | Routes 12 to 18, Safari | 17 to 21 | 17 to 20 |
| thunder | Lv. 15 | Routes 19, 20, Power Plant | 19 to 23 | 15 to 24 |
| rainbow | Lv. 18 | Route 21 | 21 to 25 | 22 to 24 |
| marsh | Lv. 23 | Route 23, Victory Road | 27 to 34 | 25 to 29 |

Trainers climb steadily, and since 4 December so do the wild places: every road has the wild
levels of its own stage (docs/BALANCE.md has the whole table). Two things hold for every road
and are tested (`tests/balance.test.js`): no wild one of a stage is stronger than the leader
that stage leads to, and from stage 3 on the weakest wild one of a place is at least as strong
as the strongest of the leader two stages before. So going two stages early is dangerous in
the grass as well as against trainers, and nothing caught where one is due is past what the
badges vouch for.

What that replaced: seven habitats served thirty roads. Route 22 beside Viridian was 15 to 21;
Mt. Moon had the Rock Tunnel's 12 to 18 between roads of 8 to 13; Routes 5, 6 and 11, Rock
Tunnel, Routes 7 and 8 and Routes 12, 13, 16 and 17 were no harder than Route 24; Routes 19 and
21 were 12 to 19, easier than the marsh before them.

## Where a town ends

A town's level ground is wide and the roads between towns are short, so a place is not simply
"inside the town's circle": Route 5 read as Cerulean for its north half and as Saffron for its
south half, the place board said "Recommended: 3 Badges" on a road that was due, and the
trainers of Routes 5 and 7 fought "in" the city. A town now ends at a **gate** on each road
that needs one (`GATES` in `src/atlas.js`): so many metres along the road from the town's
centre. Past the gate the bed of the road (7 m to each side of its line, 12 m for a sea road) is
the road: its name, its stage, its fights. Beside the bed the ground is still the town's, and
the doorstep of every building of the town is the town whatever road passes it.

| Town | Gates |
| --- | --- |
| Pewter | Viridian Forest 20 m |
| Cerulean | Route 4 25.5 m, Route 24 13.5 m, Route 5 20 m (the Day Care and the Underground Path house are on Route 5) |
| Saffron | Route 5 22 m, Route 6 19 m, Route 7 25 m, Route 8 26 m: the city is what is inside its four guards |
| Lavender | Route 8 23 m, Route 10 15.5 m, Route 12 16 m |
| Fuchsia | Route 15 25.5 m, Route 18 13 m, Route 19 12.9 m |
| Cinnabar | Route 20 14 m, Route 21 14.6 m |
| Indigo Plateau | Victory Road 9.5 m |

`tests/atlas.test.js` holds the map to it: every one of the 77 trainers of a road stands on
that road and in no town; every gate stands past the town's last door and before the road's
first trainer; every door and every inhabitant of a gated town reads as the town; along every
road the names come in order (a town, the road, a town) and never back and forth; Route 5 is
itself for more than 25 m and Route 7 for more than 16 (they were 7 and 11).

## Never trapped

A warning ends with control given back. Nothing closes behind a player who goes on: the way
back is open, the Center of the town treats, and the game saves as anywhere.

## Looking at it

`kantoDiagnostics().early` has the place, how far ahead it is, and the record. On the QA
server, stage a save and take away its Sloppydex before storing it (the fixtures have one):

```js
const f = await fetch('/fixtures/at?x=99&z=-79.5&level=5&party=Pikachu').then((r) => r.json());
const g = JSON.parse(f.game);
g.flags.dex = false;
f.game = JSON.stringify(g);
f.visited = ['pallet', 'viridian'];
f.early = { known: 0, places: {} };
localStorage.setItem('kanto.field.journey.v1', JSON.stringify(f));
```

Walk east: the board reads "Cereal City / Recommended: 1 Badge" at x = 104, and the neighbour
by the Center comes over at about x = 116. (A fixture save without `early` has every town on
its map, so it knows everything and is never warned.)
