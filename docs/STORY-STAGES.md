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

| You are at | Party | Two stages ahead | Wild there | Aura | Trainers there |
| --- | --- | --- | --- | --- | --- |
| start | Lv. 5 | Route 3 to Cerulean | 8 to 21 | none to blue | 8 to 11 |
| dex | Lv. 7 | Routes 5, 6, 11 | 12 to 21 | none to blue | 12 to 15 |
| boulder | Lv. 8 | Route 9 to Celadon | 12 to 26 | none to blue | 13 to 22 |
| cascade | Lv. 12 | Routes 12 to 18, Safari | 12 to 25 | none to blue | 18 to 22 |
| thunder | Lv. 15 | Routes 19, 20, Power Plant | 12 to 30 | none to blue | 16 to 24 |
| rainbow | Lv. 18 | Route 21 | 12 to 19 | none | 24 |
| marsh | Lv. 23 | Route 23, Victory Road | 27 to 34 | none to blue | 26 to 29 |

Trainers climb steadily (their teams as they stood when this was written: they are being
retuned), so being early is dangerous where there are trainers. The wild
habitats do not: seven of them serve thirty routes, and two (coast 12 to 19, meadow 15 to 21)
cover most of stages 2 to 7. Where a far place is no harder than a due one:

- Route 22 beside Viridian (stage 1) is meadow, 15 to 21: harder than anything else before
  stage 4.
- Mt. Moon uses the Rock Tunnel habitat (12 to 18), above the routes either side of it (8 to 13).
- Routes 5, 6 and 11 (stage 3), Rock Tunnel and Routes 7 and 8 (stage 4), Routes 12, 13, 16 and
  17 (stage 5) are no harder in the wild than Route 24 at stage 2.
- Routes 19 and 21 (stages 6 and 7) are coast, 12 to 19: easier than the marsh before them.
- An aura above blue needs a gap of more than 20 levels: only a starting party on Routes 9 and
  10 or the Power Plant (19 to 26) or further sees pink.

Nothing was rebalanced: another piece of work owns the rules.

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
