# Trainers see you

As in the original, a trainer who has not been beaten watches the ground in front of them. Step
into it and they come over and the fight starts. Keep out of it and you may pass.

| Part | File |
| --- | --- |
| Who watches, how far, who turns, what is in the way | `src/trainer-sight.js` |
| The way to the player and the walk along it | `src/walk-up.js` |
| The scene: mark, walk, turn, line, ending; the walk home | `src/spot.js` |
| The "!" and the "?" | `src/ui/spot-mark.js`, `src/ui/spot-mark.css` |
| The game's side of it (controls, sound, text window, fight) | `src/main.js` (`createSpot`) |
| How people are turned, paced and posed | `src/world.js` (`face`, `pace`, `mood`, `passing`) |

## Sight

A lane one tile wide in the direction the trainer faces, starting 0.3 m in front of them.

- **A tile** is 1.5 m outdoors and 1 m in a room (Route 1 is 36 tiles in the original and 55 m
  here; a gym is about 13 by 10 m). The lane is 1.5 m wide outdoors and 1 m wide in a room.
- **Range by class**, in tiles, as the original's ran from 1 to 5:

  | Tiles | Classes (the role a trainer is cast in) |
  | --- | --- |
  | 4 | ace, juggler, rocket, tamer, youngster |
  | 3 | beauty, blackbelt, bugcatcher, hiker, lass, psychic, sailor, scientist, supernerd, swimmer, and any other |
  | 2 | channeler, fisher, gentleman |

  A few differ by id: `trail-17-redge` (a biker on Cycling Road) and `trail-23-vesper` (the last
  check before Victory Road) see 5; the anglers `trail-13-reed` and `trail-12-len` see 1.
  So a lass sees 4.5 m on a route and 3 m in a gym; the longest sight in the game is 7.5 m.
- **What hides you.** Outdoors: a building, and anything standing on the ground that reaches
  eye height (a trunk, a rock, a wall); a rise of the ground between you; a ledge or the edge of
  a terrace (a step steeper than 50 degrees). An arch overhead and a fence you can look over
  hide nobody. In a room: every piece of furniture and every partition. Another floor is
  another room.
- **Turning.** Eight turn on the spot, a quarter turn to each side and back, 2.6 s each way:
  `trail-forest-rue`, `trail-09-dex`, `trail-17-lyn`, `trail-23-pax`, `trail-victory-uma`, and in
  the gyms `gym-fuchsia:kayden`, `gym-fuchsia:nate` and `gym-viridian:jason`. Everybody else
  keeps to the way they face (and looks about a little, which sees nothing extra).

## The spot

1. **Mark** (0.85 s). You stop: controls are taken, run and the stream are released, the camera
   still turns. A "!" pops over their head and their encounter theme starts (the cue the fight's
   entrance uses, by class: `encounterCue` in `src/music/cues.js`). They turn to you.
2. **Walk.** They walk over at 2.6 m/s (2.3 m/s in a room) with a real walk cycle, turning into
   each stretch of the way, round what is in it, to a pace in front of you (1.15 m; 1 m in a
   room). The way is found once, on a 35 cm grid about the two of you.
3. **Turn** (0.3 s). You face each other.
4. **Line.** Their own line in the shared text window. The window's controls are yours; the
   text can be hurried as everywhere. Everybody who can walk up has one
   (`tests/spot.test.js`): the three roadside trainers the rules keep by a flag came over
   without a word until a playthrough found it, and now say theirs (`challenge` on the person,
   `towns.roadsideBugcatcher`, `roadsideHiker`, `roadsideSwimmer` in the world catalog), also
   when they are spoken to first.
5. **Fight.** The rules start the fight (`interact`) and it opens through `enterBattle` with the
   usual entrance. The encounter theme plays on into it.

Nothing in it can be skipped. From the mark to the first word takes at most 6.2 s.

**Where the way is blocked** (water, a ledge, a wall, or a way longer than five seconds of
walking) they walk as far as the ground lets them, stop there, turn to you and call the same
line from where they stand. The fight then begins as usual. It never hangs: the walk is cut at
5 s whatever happens.

**Afterwards** the trainer walks back to their post and turns the way they faced. While they
walk home you can walk through them, so nobody is ever shut in. If you leave the area first
(a door, a stair, a pad, the map, a lost fight) they are simply back at their post.
**Lost:** you wake in the Center as before; the trainer is at their post, unbeaten, and will
see you again.

Two who see you at once take turns: the nearer first. The other sees you 1.5 s after the fight
if you are still in their lane. A wild SloppyMon's approach card is dropped the moment you are
held.

## Who

Every ordinary trainer: 80 on the routes and in the caves (77 with a team of their own and the
three the rules keep by a flag: `trainer-bugcatcher`, `trainer-hiker`, `trainer-swimmer`), 25
in the gyms, the dojo and Silph's lobby, and the 13 Channelers of the tower.

The tower keeps its own rule for who has seen you (`src/story/tower-step.js`: a lane 2.1 m
long and 0.9 m wide, crossed on a step); the walk over, the line and the start of the fight are
this scene. Where the scene may not be played there (you have just arrived on the floor) the
fight begins at once, as it always did.

Never:

| Who | Why |
| --- | --- |
| Gym leaders, the League, the Champion | they wait at the back of their rooms to be spoken to |
| The rival, Jessie and James, Giovanni | set pieces with their own triggers |
| Legendary SloppyMon, the sleepers | not people |
| `cerulean-rocket` | a story fight: the burglar hides behind the burgled house |
| `hideout:guard` | a story fight: he guards the poster |
| `dojo:koichi` | the master of the dojo waits at the back, as a leader does |
| The upstairs people of Silph, the mansion and the hideout | the rules do not know their teams yet: they only talk |

Talking to an unbeaten trainer from the side or from behind starts the fight as before.

## Never unfair

Nobody looks at you:

- before you have the Sloppydex (they have nobody to fight);
- during a fight, a scene, a menu or a text window, photo mode, a spinner ride, the Center
  treatment, an evolution, the opening, while surfing or on the ferry, or when the whole party
  has fainted (`unseen` in `src/spot.js`);
- on the spot where you arrive, however long you stand there: within 0.9 m of where a save
  was loaded or a door, a stair, a lift, a pad, the Town Map, a ferry or a Center set you
  down. An arrival is another room or floor, or a move of more than 2.5 m in one frame, so a
  new kind of warp is covered too;
- for 2.5 s after you arrive, **while you are still within 2 m of that spot**
  (`SPOT.grace`, `SPOT.clear`). The seconds are for getting your bearings, not for running:
  whoever has gone 2 m from where they were set down has set out across the room and is seen
  like anybody;
- for 1.5 s after a fight, a ride or a scene, and 0.4 s after a menu.

The grace was 2.5 s wherever you went, and a playthrough ran Pewter Gym from its door to
Brock inside it (a jog is 4 m/s indoors, the room is 7 m): no gym fight. Now a runner meets
whoever a walker meets, at the same place. `tests/spot.test.js` goes the shortest way from the
door to the keeper of every room with trainers at a walk (after waiting out the grace), at a
jog and at an outdoor run from the frame of arrival:

| Room | Who watches the straight way to its leader |
| --- | --- |
| Pewter Gym | Liam (and Ren behind him) |
| Cerulean Gym | Luis |
| Celadon Gym | Mary |
| Fuchsia Gym | Nate, when he is turned that way |
| Cinnabar Gym | Erik |
| Vermilion Gym, Viridian Gym, the dojo, Silph's lobby | nobody: their trainers watch other ground, and are met by going near them. This is how they are placed, not the grace: a walker passes them too |
| Saffron Gym | its rooms are joined by pads; there is no way to run |

Standing at the door, nobody ever comes.

And by measurement, not only by that grace: no trainer's lane, in any way they ever face,
covers a door mat, the inside of a door, the foot of a stair or a lift, the place a pad lets
go, the middle of a town (the map and the ferries) or the start of a journey, and none covers
the first step away from a Center's door. No trainer stands in a Center.
`tests/trainer-sight.test.js` proves it for every trainer against every such place.

## Seeing it coming

No icon. A trainer still looking for a fight stands ready (knees unlocked, hands half raised)
facing their lane and looks a little to each side of it, and does not turn round to you when
you come near. One who is done stands at ease and has turned well away from the lane (about
110 degrees), and looks round at you like any townsperson when you come up to them.

## The mark

A bubble of the interface, in its paper shade with the double ink border and a square tail,
the "!" in ink in the interface's face: 34 by 36 px (30 by 32 on a phone). It is hung over the
top of their head on every frame, so it follows them. When they are out of the picture (a
phone held upright shows little to either side) it stands at the edge they will come in by.
A screen reader is told once: "{name} has seen you and is coming over to fight."
A warning (docs/STORY-STAGES.md) is the same bubble turned over, ink with a paper "?".

## Looking at it

`kantoDiagnostics()` has `spot` (who, kind, phase, called, where they are), `held`, and
`sight`: who is within 12 m, their range, whether they see you now, what keeps them from
looking and for how long, and `ms`, what looking costs a frame.

On the QA server (`/replay.html`, the stepped clock):

- a route: `/fixtures/at?x=4.5&z=69.5&level=5&party=Pikachu`, wait three seconds, walk north:
  Lass Nell sees you at z = 66.4. From `x=4.5&z=77.5` the same walk north passes the first
  trainer outside his lane;
- a gym: `/fixtures/at?x=-13.4&z=-65.9&level=8&party=Pikachu,Mankey&room=gym-pewter&rx=0&rz=3`,
  walk or run up the middle, at once or after a wait: the camper on the left sees you at
  z = 0.75 (2.25 m from where the door set you down).

## Cost

Looking is a distance for each of the area's trainers and a lane test for those within their
range plus a metre: 0.7 to 0.9 microseconds a frame over the 80 people of the open world,
measured headless. In the game `kantoDiagnostics().sight.ms` reports it, timer and all:

| Where (1440 by 900, the QA server's stepped clock) | `kantoBench()` | Looking, `sight.ms` |
| --- | --- | --- |
| Route 1 between its two trainers | 4.4 to 4.6 ms | 0.007 ms |
| Nugget Bridge, three within 12 m | 3.1 to 3.5 ms | 0.015 ms |
| Pewter Gym, two trainers | 2.6 to 2.7 ms | 0.001 ms |

`kantoBench()` times the drawing only, which this did not change: a person standing still
costs what they did, and one walking uses the walk cycle the player uses. There is no figure
from the build before to set beside these: it would have needed a second copy of the game to
build. What was added is the right-hand column. The way is searched once a scene (about a
millisecond).

## Tests

- `tests/trainer-sight.test.js`: the geometry (in the lane, beside it, behind, too far, a wall,
  a building, a tree, another floor); who comes over and who never does; beaten trainers;
  the turners; no sight over any arrival; everybody can be walked past.
- `tests/spot.test.js`: every one of the 80 and the 38 walks their whole scene on the real
  ground and in the real rooms: seen in the lane, held once, a walk with no step longer than
  the pace allows and none on blocked ground, a pace in front of the player or a call, one
  line, one fight, bounded time, the walk home. Water, a ledge and a wall in the way; a small
  thing walked round; each condition of "never unfair"; two at once; a lost fight; the two
  stances; the tower's hook. That all 118 have a line. The grace of an arrival both ways, and
  every gym from its door at a walk, a jog and a run.
