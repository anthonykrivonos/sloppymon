# Release verification

## Reproduce

```sh
bun install --frozen-lockfile
bun run check        # every automated test, then the production build
bun run qa:browser   # serves the review pages on http://127.0.0.1:4174/
```

The review pages run on their own port, so they keep a separate save from the game on port 4173.
`QA_PORT=4180 bun run qa:browser` moves them, for a second checkout on the same computer.

| Page      | What it does                                                                                |
| --------- | ------------------------------------------------------------------------------------------- |
| `/`       | Plays the game in a frame with real key presses and clicks: choose **Run playtest**.        |
| `/tour`   | Stages saves at selected places, rooms and battles and photographs what the game draws. |
| `/models` | Draws all 151 species and the 37 trainers on one sheet, lit as in the game.                 |
| `/aura`   | The auras in the game's own World, with a chosen herd round the player (see Auras below).   |
| `/card`   | The approach card for any species, measured against the rest of the field interface.        |
| `/menus`  | Every surface of the menu system, read back for anything off it (docs/MENU-SYSTEM-AUDIT.md). |
| `/stream-layout` | The touch pad with and without the P button, measured at three phone shapes (see The stream). |
| `/levels` | The trickle, the songs and every sound effect rendered into memory through the game's own sound graph, and measured (docs/MUSIC.md, docs/SOUND-EFFECTS.md). |

`/tour` and `/models` save their sheets to `.playtest/tour/` (ignored by git). Keep the tab in front
while a page runs: a browser draws about one frame a second for a covered window or locked screen.
The pages allow for that, but they cannot make it faster.

In the game's own console, `kantoDiagnostics()` reports the place, party, triangles and draw calls,
and `kantoBench()` returns what the current view costs to draw in milliseconds a frame. It reads a
pixel back after each frame, which waits for the graphics card, so it also works while the browser
rations frames.
`kantoStep(seconds)` moves the picture on by that much, a sixtieth at a time, and leaves the last
frame on the canvas: animation, effects and camera advance, the game itself does not. It is how
motion is judged where a covered window draws one frame a second: start a move, step 0.1 s, look.

## Sound effects

Every sound effect is the original's, played at the original's moment (docs/SOUND-EFFECTS.md).
Nobody can hear a test, so each layer says what it asked for:

- `kantoDiagnostics().effects`: the sound bank that is loaded, whether the low-health alarm
  sounds, whether a text is being held for a sound, what holds each of the four channels, and
  the last 48 requests (`id`, the second `at`, `why`: the moment of `src/sound/moments.js` that
  asked; `plays` when the bank made it another effect; `pitch` and `tempo` of a call or a
  battle effect; `refused` when the engine's rule turned it down; `jingle` for the ones the
  music player plays). It is the same with the sound off.
- `bun test tests/sound-import.test.js tests/sound-engine.test.js tests/sound-moments.test.js
  tests/sound-render.test.js tests/menu-audio.test.js`: the inventory against the imported
  data, the engine's rules, every moment's effect, what each beat of a fight asks for, every
  effect, call and move sound rendered.
- `tests/sound-reference.test.js`: all 151 calls, every move sound and 159 effects note for
  note against what the original's own code writes to the sound chip (the frame, pitch,
  envelope and duty of every note, every step of a vibrato). The reference is
  `tests/fixtures/yellow-sound-registers.json`; `tools/sound-reference/trace.py` says how it
  is recorded again.
- `/levels` on the QA server, in its console: `await review.effects()` renders all of them
  through the game's own output (main gain, compressor) and lists any that is silent or clips;
  `await review.effect('SFX_PURCHASE')` or `review.effect(25)` (a call by register number)
  renders one. As measured last: 467 renders, none clipped, none silent, peaks at -10.5 dB or
  lower (the music's are -10.7 dB).
- `bun tools/sfx-import.js --check` and `bun tools/sfx-doc.js --check` compare the committed
  data and the inventory with what the tools write (the first needs the pinned sources).
- In the game on `/replay.html` (frames are stepped there: `kantoQAFrame()`), checked on
  4 December at 1920x875 and 390x844: Start opens with `SFX_START_MENU` and closes with
  `SFX_PRESS_AB`, the cursor is silent; a purchase is the press and then `SFX_PURCHASE`; a
  save is `SFX_SAVE` with the text held until it has ended; a door in is `SFX_GO_INSIDE`, the
  way out `SFX_GO_OUTSIDE`; walking into the counter is `SFX_COLLISION`, again while pushing;
  a move is its own sound and modifiers at its start and the sound of its effect when it
  lands; a ball is the toss, the pop, a tink for each rock and the pop again, or the two
  jingles of a catch; a trainer's SloppyMon falls with `SFX_FAINT_FALL` and `SFX_FAINT_THUD`
  and the next one calls; the alarm goes on at 1 of 21 HP and off at the faint, then the
  player's own calls, the ball pops and the next one calls.
- Replayed the same day in the game itself (`/index.html` on the QA server, sound on and the
  audio context running, 1298x890; the storage computer and the lift again at 390x844):
  a trainer's fight opens with the sting, the call of the one met, the pop and the player's
  own call, a wild one with the call, the pop and the call; a level gained in a fight is
  `SFX_LEVEL_UP` after the fall and the thud (after nothing for a wild one), the text held;
  an evolution is `SFX_TINK`, the old call, the scene's song, silence, the new call and
  `SFX_GET_ITEM_2`; a Center's treatment stops the song, sounds `SFX_HEALING_MACHINE` once
  for each ball half a second apart, then the healed jingle, and the song returns; the
  storage computer is `SFX_TURN_ON_PC`, the call of the one moved with no press before it,
  and `SFX_TURN_OFF_PC`; the switch behind the poster is `SFX_SWITCH` and then
  `SFX_GO_INSIDE`, each waited for; the Lift Key on the ground is `SFX_GET_ITEM_1` and a
  fossil `SFX_GET_KEY_ITEM`, the text held; a floor chosen in the Hideout's lift, and the
  lift of the Silk Road office, are the rattle for 200 frames and then `SFX_SAFARI_ZONE_PA`
  of the first bank; walking into the cab and out of its door are `SFX_GO_OUTSIDE`. The
  browser drew one to six frames a second for part of it: a sound that waits its turn then
  starts up to a frame late, in its place in the order.

## The Sloppy Ball

The ball is a striped prison uniform with a number plate (docs/SLOPPY-BALL.md).
`tests/sloppy-ball.test.js` holds the look for every maker of one. To look at it on the QA
server, on `/replay.html`:

- a fight: `/fixtures/at?x=2&z=70&level=5&party=Pikachu&day=0&battle=wild:route1:Pidgey`, then
  Bag and Sloppy Ball. The ball flies, opens (the plate stays on the base), shuts, falls and
  rocks. The plate faces the camera; the stripes are level when it rests.
- the machine of a Center with six balls:
  `/fixtures/at?x=6&z=49.65&level=12&party=Pikachu,Eevee,Pidgey,Mankey,Butterfree,Spearow&room=center-viridian&rx=0&rz=-1.4`,
  then E at the counter and the first row.
- rooms: `room=mart-viridian` (shelves, the counter, the poster), `room=oak-lab`,
  `room=silph&floor=3&badges=8` (the gold ball under glass), `room=viridian-school` (chalk),
  `room=tower&badges=8` (stone).
- signs from the street: `/fixtures/at?x=5.2&z=62.5&level=5&party=Pikachu` (a Center) and
  `x=12.3&z=49` (a Mart).
- the menus: `/menus` (the Start menu's heading, the Bag, the shop, the Hall of Shame).

Read the number in each: it is 0151, not mirrored and not upside down. As measured on
4 December at 1440x900 and 390x844, a fight with the ball in the air costs what it did (108 draw
calls at the desk, 69 on the phone) and 470 triangles fewer; the machine of a Center with six
balls costs 46 draw calls where it cost 58, and 40 where it cost 52 on the phone (a ball is one
mesh, where it was three), and 390 triangles fewer. The rooms keep their draw calls. A Mart
draws 7,000 triangles more of its 262,000: a ball on a shelf is 164 triangles where it was 58,
because each stripe is a band of the shell.

## Auras

A SloppyMon that is not the player's wears an aura when its level is more than 10 (blue), 20
(purple-pink) or 30 (red) above the highest level in the party. `tests/aura-rules.test.js` holds the
rule at every boundary, that a wild one in the field shows the level it then fights at (every
resident, many appearances), a trainer's send-outs, the party changing, and that saves are
unchanged. `tests/aura-view.test.js` holds what is drawn: one shell (one draw call) for each aura
and one batch of sprites for all, who is given one and who never is, coming, changing and going.

`/aura` on the QA server shows them: `?herd=tiers|sizes|ring|none&n=10&top=3&day=300&dist=7`.
`top` is the party's highest level; the herd's levels are ones their habitats give. In its console
`review.put(species, biome, level, dx, dz)` adds one, `review.set({ top, day, yaw, pitch, dist })`
changes the view, `review.step(seconds)` moves the picture on, `review.bench(frames)` measures a
frame as `kantoBench()` does (compare `top: 3` with `top: 90`, the same herd without auras), and
`review.shot(name)` saves the picture to `.playtest/tour/`. A viewport narrower than 760 px shows
the thin device path. In the game itself, stage a save beside a resident with a low party, for
example `/fixtures/at?x=-68.1&z=19.9&badges=8&level=5&party=Pikachu` (purple-pink: a Dragonair
of Route 23; the Nidoran of Route 22 beside it is 3 to 6 now and wears none), or a fight with one far above the party (red):
`/fixtures/at?x=130.1&z=-107&champion=1&level=5&party=Pikachu&room=cerulean-cave&floor=2&rx=2&rz=-1.8&battle=legendary-mewtwo`.
Red in the field needs a party whose highest is level 3 or less: no habitat goes above level 34.

## Approach card

While a wild SloppyMon is coming at the player on purpose (a Bold one charging, a Curious one coming
over), or the A prompt offers one (also a sleeper, or a shrine that would call), the field shows
a card of that individual as the fight would meet it: `src/approach.js` (who and what),
`src/ui/approach-card.js` (the card). `tests/approach-card.test.js` holds who has the card and
when it goes, that its level, stats, moves and IVs are the opponent's over every resident and ten
appearances, that the experience and EVs it promises are what a won fight gives, the Sloppydex
marks, that nothing in it takes focus or a press, that it is down wherever the field interface is,
that a frame on which nothing changed writes nothing, and that it is announced once.

`/card` on the QA server shows the card in the game's interface over a plain backdrop:
`?species=Kakuna&level=30&top=5&side=left|right&mark=owned|seen&set&dress`. In its console
`review.audit()` puts all 151 species on the card at three levels on both sides, with the place
board, the commentary, the A prompt and the pad up, and lists anything that is cut, out of its
box, off the screen, over the player or touching another control; `review.fits()` does it for
the card as it stands. Run it at 1440x900, 390x844, 844x390 and 568x320 (all four list nothing),
and on the phone sizes again as `review.audit({ stream: true })`, with the pad's P button above B.
In the game, on `/replay.html`: `/fixtures/at?x=-44.8&z=37.5&badges=1&level=6&party=Pikachu,Mankey`
and walk north (the Bold Rattata of Route 22 at z = 31.9 charges; the residents changed with the
habitats on 4 December and this spot was chosen from their list, not replayed), or
`/fixtures/at?x=-75.6&z=-11.8&badges=8&level=5&party=Pikachu` (one that wears an aura).
`kantoDiagnostics().approach` is what the card says; the save has the opponent once A is pressed.

## The stream (hold P)

A joke, and cosmetic: hold **P** (a pad's **X**; on a touch screen the **P** button above **B**,
which is there unless Options → P button is Off) and Rick makes water. The party's shortcut moved from P to **T**.
`src/stream` flies the drops, `src/render/stream.js` draws them (two draw calls).

- `tests/stream-sim.test.js`: the flight is the same at 30, 60 and 120 frames a second and with
  uneven frames, and is the closed-form arc without drag; the ramp, the taper and the three last
  drips; the crown where a drop lands; a wall, the top of a thing, water and a body each stop a
  drop; patches grow, run downhill and dry in 22 s (earth) or 36 s (a hard floor); streaks run
  down and drip; rings; the tables never grow, and 3000 warm frames leave no object on the heap.
- `tests/stream-world.test.js`: the same against the real scenery and rooms. Drops stop on the
  terrain mesh, at the wall of Rick's house (inside the box that keeps walkers off it), on the
  bark of a tree, on the water and on a Mart's floor, shelf and wall. Nothing leaves without
  control, and the jet stops on the frame control is taken. Whoever it lands on flinches once; a
  wild one makes off or comes on, and the notebook does not count it; a save cannot tell.
- `tests/stream-ui.test.js`: P and T, the rule that says when it may run, the touch button (only
  with the setting on, held by its own finger, with the stick and B at the same time), the
  Options row and its tooltips, and the trickle on a recording audio context.

`/stream-layout` on the QA server measures the touch pad in a real layout at 390×844, 844×390
and 568×320 with the button off and on, a prompt and a line of commentary up and P held:
nothing may overlap or leave the screen, P must be over the middle of B, and turning it on may
not move A, B, the stick or MENU. Choose **Measure the touch layout**; the result is also
written to `.playtest/tour/stream-layout.txt`.

To look at it: `/fixtures/at?x=-2&z=96&facing=-1.57` (open ground), `x=-12.95&z=90.2&facing=1.5708`
(a wall), `x=-8&z=114.7&facing=0` (water), `x=1.2&z=98.7&facing=1.57` (the Professor is in the
way), `room=mart-viridian&rx=-0.3&rz=2.9&facing=1.5708` (a hard floor). On `/replay.html` send
`keydown` with `code: 'KeyP'` before each `kantoQAFrame()`; `kantoDiagnostics().stream` reports
`{ live, marks, steps, flowing }`. `kantoBench()` with the stream running and without it differ
by less than its own noise (about 0.2 ms) outdoors and in a room, on both device paths; the
stream's own work is about 0.03 ms a frame. The sound was written, not heard: no test listens.
`/levels` measures it: three seconds of the trickle land at -37 dB RMS on earth, -36 on a hard
floor and -33 on water (peaks -25, -24, -20), with no clipping and no DC offset; the music sits
near -24.

## Trainers' sight and places ahead of the story

Trainers who have not been beaten see the player in a lane in front of them and come over
(docs/TRAINER-SIGHT.md); a place ahead of the story has a local who walks up with a warning, a
line on its place board and a mark on the Town Map (docs/STORY-STAGES.md).

- `tests/trainer-sight.test.js`: the lane (in it, beside it, behind, too far, through a wall, a
  building or a tree, another floor); the 118 who come over and those who never do; beaten
  trainers; the eight who turn; that no trainer, in any way they face, sees a door mat, the
  inside of a door, a landing, the place a pad lets go, the middle of a town or the first step
  from a Center's door; that everybody can be walked past.
- `tests/spot.test.js`: every trainer's whole scene on the real ground and in the real rooms
  (held once, a walk with no jump and no step on blocked ground, a pace in front of the player
  or a call from where the ground stops them, one line, one fight, at most 6.2 s, the walk
  home); each thing that keeps the player from being stopped; two at once; a lost fight; how a
  waiting trainer stands against a beaten one; the tower's hook.
- `tests/story-stages.test.js`: a stage for every town, route and building; the intended
  journey in order is never ahead; the gyms and the League keep the rules' gates; the 25
  wardens and their lines; each warden's whole scene on the real ground, once a place at each
  stage; the record in the save, its neutral default and what a save from before it knows.

On a screen (`/replay.html`, stepped): `/fixtures/at?x=4.5&z=69.5&level=5&party=Pikachu`, wait
three seconds (nobody looks for 2.5 s after a load unless you have gone 2 m), walk north: Lass
Nell sees you at z = 66.4. `...&room=gym-pewter&rx=0&rz=3`: walk up the middle of Pewter Gym. From
`x=4.5&z=77.5` the walk north passes the first trainer of Route 1 outside his lane.
`kantoDiagnostics()` has `spot`, `held`, `sight` (who is near, whether they see you, what keeps
them from looking, and `ms`: what looking costs a frame) and `early`. For a warning the save
needs no Sloppydex and an `early` record of its own: docs/STORY-STAGES.md has the lines to
paste. The sound of being seen was written, not heard: no test listens.

## Found by playing it through

A campaign from a new save to the Hall of Fame in a browser (3 December) found things no test
looked at. Each now has one:

- `tests/required-beats.test.js`: Oak's scene at the grass shows one Red (on a new journey the
  player's own figure stayed in the picture beside the scene's).
- `tests/opening-view.test.js`: that scene's camera on a phone, upright and sideways: nobody cut
  by the sides, nobody under the text window.
- `tests/atlas.test.js`: dry ground beside a town is not called by the sea route that starts
  there (the lawn by Red's house read "Route 21 / Recommended: 6 Badges"). A town ends at a gate
  on each road: every trainer of a road stands on that road, Routes 5 and 7 read as themselves
  between the towns (half of each read "Sad Frog City"), and along every road the names come in
  order (docs/STORY-STAGES.md, Where a town ends).
- `tests/spot.test.js`: no gym can be run from its door to its leader inside the grace of an
  arrival (Brock was reached with no gym fight), and everybody who walks up has a line (the
  three roadside trainers kept by a flag had none).
- `tests/rooms.test.js`: the way to Koga is a walkable width (it was 72 cm between the last
  wall of glass and a candle), and his maze is still a maze.
- `tests/tooltip-layout.test.js`: pointing at a move brings three cards, not ten.
- `tests/map.test.js`: no two town names on the Town Map overlap, at the small size either.
- `tests/battle-entry-layout.test.js`, `tests/fight-list-layout.test.js`: the entrance slate's
  place name and a fight's list of six partners on a phone held sideways.
- `tests/speech-pages.test.js`: a page of speech ends with a sentence where one ends in its
  second half.
- `tests/keepers.test.js`: the prompt in Mr. Fuji's house names the Volunteer who speaks.
- `tests/boot-screen.test.js`: a game file that never arrives gets the failure dialog.
- `tests/options-legend.test.js`: Options → Controls brings its list into view (on a laptop it
  opened below the fold and the button seemed to do nothing).

## Balance, and "forget which move?"

How fast a team grows and how strong the wild places are: docs/BALANCE.md.

- `tests/balance.test.js`: what a knock-out pays at cases worked out by hand; what badges vouch
  for (two levels past the next leader's strongest; 3 percent above it), in a fight, in what
  is left over on a level, and in the Day Care; the wild levels of every road against its
  stage; a wild fight saved at a level a habitat used to have.
- `tests/core-campaign.test.js`: ten journeys from a new save to the Hall of Fame. The
  strongest partner arrives at each gym from two levels below its leader's strongest to three
  above, and at the Champion at 33 to 38; leaders fall at the first or second attempt (Sabrina
  at the third at worst); careless play loses more; a player who avoids every trainer needs
  practice fights.
- `bun tools/balance-report.js 10` prints the table (`--careless`, `--avoid`, `--lost`).
- `tests/learn-prompt.test.js`: a party member with four moves that meets a fifth asks
  (docs/MOVES.md): the rule at hand-checked cases, the save, and the question by taps, keys and
  a pad in the real interface.

On a screen: `/menus?show=move%20prompt%3A%20which%20of%20the%20four` on the QA server leaves one
window of the question up (`review.audit()` lists what is painted off the system: nothing). In
the game, a save whose first party member has `"learning":["Slam"]` and four moves is asked
as soon as it is continued; `kantoDiagnostics().learn` says what is being asked.

## Hints (the tooltips)

Off unless the player turns them on in Options (`Hints`, the last setting), per device
(`kanto.yellow.hints`). On: point at an option (hover, rest the cursor, or press and hold) and a
stack of cards says what it is and what each keyword in it means (docs/TOOLTIPS.md).

- `tests/tooltips.test.js`: off on a new device and with unreadable storage; while off, nothing
  shows by hover, cursor rest or press and hold, nothing of the tooltips is in the page (no layer,
  no listener, no timer, no description), and a held press still activates; the Options row takes
  effect at once both ways; the setting is its own key and no part of a save. With Hints on: every
  option of every menu has a card (the real menus are walked row by row), every keyword
  reference resolves, stacks have no cycles, hold does not activate and a tap does, hold to run,
  the stick and the P button are untouched, nothing in a tooltip can be focused.
- `tests/tooltip-rules.test.js`: every figure a card quotes against the rules.
- `tests/tooltip-layout.test.js`: placement at 390 x 844, 844 x 390, 568 x 320 and 1440 x 900,
  and that never more than three cards are up at once, in one column beside a menu.

On a screen: stage a fight with
`/fixtures/at?level=14&party=Pikachu,Pidgey,Oddish&battle=wild:forest:Pidgey&badges=2`, set
`localStorage['kanto.yellow.hints'] = 'on'`, CONTINUE, FIGHT, and point at a move. With the key
absent or `off`, the same pointing shows nothing.

## Moves

All 165 moves of the original are moves of the rules (docs/MOVES.md).

- `tests/moves-table.test.js`: the table against the original, by ID, for all 165; the type chart;
  the species' types and base stats; a score, a name, a card and a rule for every move.
  `YELLOW_MOVES_SOURCE=<a copy of the pinned commit> bun test tests/moves-table.test.js` also reads
  the sources again and compares them with the committed data (skipped without them).
- `tests/moves-rules.test.js`: every effect family at cases worked out by hand, what a trainer
  chooses, and 400 random fights that must each end.
- `tests/learnsets.test.js`: starting and level-up moves of all 151, learn levels, the four-move
  rule, evolving, and that every move can be owned by the Champion's level.
- `tests/moves-saves.test.js`: a save keeps its moves; a fight saved in any of 21 turn states
  reads back byte for byte and goes on the same.

On a screen: `/fixtures/at?level=20&party=Beedrill,Pidgeotto,Butterfree,Bulbasaur&battle=wild:marsh:Chansey&badges=3`
stages a fight with a move that strikes several times (Beedrill's third), a two-turn move
(Pidgeotto's fourth) and a status move (Butterfree's first) against an opponent that lasts.

## Pallet opening (new journeys only)

On a private QA origin: `/?stepped&pallet=win` and `/?stepped&pallet=loss` each start empty, walk to Oak, play the lab battle using legal moves (fixed battle rolls in the two outcome-specific checks; the general playtest accepts either natural outcome), continue through several save points, and deliver the parcel. `/?stepped&pallet=legacy` loads a synthetic completed save from the pre-patch package and checks the team, induction and room after Continue. Select **Run playtest** on each. Use a disposable origin: the QA harness replaces that origin’s test save. These are targeted browser replays, **not** a full campaign. The `createGame()` rules fixtures below start after the original project’s starter handoff; the playable New Game uses `newPalletJourney()`.

## Automated tests

`bun run check` runs the tests below and then builds the game and the single-file edition.

- **Campaign.** A scripted player starts with a level 5 Pikachu and uses only the game's own commands:
  fight, catch, switch, heal, shop. It beats the rival, every trainer of the road who sees it,
  every trainer of each gym, the eight leaders, the story's fights, the Elite Four and the
  Champion on ten fixed seeds, and saves and reloads on the way into every fight. It never edits
  stats, items or results. This is a simulation of the rules, not a recording of somebody walking
  the map, but who is fought comes from the real map: whoever's lane covers the bed of a road
  the journey walks (`tests/fixtures/journey.js`, docs/BALANCE.md).
- **Battle rules and saves.** Turn order, PP, immunities, status, blackout, storage, one-time gifts,
  legendary encounters, Ditto, and broken or incompatible saves. Generation I details such as
  Normal-type Bite, Gust and Karate Chop.
- **Old saves.** A save written before version 2 loads into the state it always gave and is
  stored back as version 2 in both slots; a save of a newer edition is refused and left alone
  (`tests/save-migration.test.js`, docs/ID-MIGRATION.md).
- **Names.** Renaming anything in `src/locales/names/copy.en.json` breaks nothing: the game only
  shows a name and never computes with one, and with every name renamed everything it says reads
  as before once the names are put back (`tests/rename-proof.test.js`). To run the WHOLE suite
  on a renamed working tree, by hand: `bun tools/rename-drill.js --suite` (40 names), `--all`
  (every plain name) or `--flat` (every name); the catalog is put back byte for byte.
  The old franchise word is in no tracked file (`tests/no-old-name.test.js`).
- **Geography.**
  - Every town is connected, and every service a badge needs is behind a reachable door.
  - A flood fill over the real collision shapes reaches every mainland door on foot and every
    expedition site once Surf is available. Cinnabar is cut off by water without it.
  - Every building and its doorstep stand on level, dry ground.
  - No trail is steeper than 24°, and the ground has no sudden step inside a bend, at a junction or
    beside a building.
  - Over water the walking surface is a deck clear of the surface.
- **Expeditions.** Fossil choice and revival, the S.S. Anne and Cut, the Silph Scope and Lavender,
  one-time rewards, legendary retries, and the journal's count of legendary encounters.
- **Camera, picture and pacing.**
  - The follow camera always stops in front of the first wall, however close.
  - The near-camera fade fits the shaders three.js ships for trees, rocks and grass.
  - Surface tests check the material tags, the direction of grain after baking and the night-glow
    mask. Coat tests exercise fur-only triangle selection, clone independence, distance and scene
    budgets, and the low-device setting.
  - Field particles have separate texture masks, fixed local sources and hard instance caps. Tests
    check that boots mark dirt, not paving or fast-travel paths, water produces spray and rings,
    and that no motion setting clears the effects. Feet and marks sample the actual terrain triangles.
  - Trainer tests drive the public animation API: the speaking jaw, the pointing finger and the
    release of the ball from the moving palm. A wild foe never waits for a trainer command.
  - The resolution scaler gives up detail only for a device that is really slow, wins it back after
    a smooth stretch, and ignores a browser that is rationing frames.
- **Rooms.** Each of the 72 buildings has a room; a walk over its floor by the game's own rule
  reaches the doormat, the person inside, anyone else in the room and everything in it that can
  be used. Room geometry is sound and within its drawing budget.
- **Models.** Every species and trainer builds with finite, grounded geometry and animates without
  moving its root. Every species has its own Sloppydex number.
- **Sloppydex sizes.** `tests/scale.test.js` compares all 151 names to the English Yellow
  display and independently measures neutral skin/tapes at the five shipping mesh levels.
  `tests/duel-size.test.js` checks physical scale, spacing, effect anchors and frusta in battle.
  [Measurement conventions, scope and limits](docs/YELLOW-SIZES.md).

## The public site and the share images

`tests/site.test.js` builds the whole site into a temporary folder and checks every page of it
(175 with the 404 page): a title, description and canonical address of its own; a share image
that exists and is 1200 by 630; sound structured data; no dead link, picture or `#place`; the
sitemap lists exactly the indexable pages; no ID shown where a name belongs; the home page
still boots the game; the single file names nothing on the network; analytics is asked for
only where Vercel serves it. `tests/share-images.test.js` fails while a stored share image is
not of the current models, names and card design: run `bun run og` and commit. To look at the
site: `bun tools/serve.js --port 4391` (clean addresses, the 404 page). docs/SEO.md has the rest.

## The menu system

Everything a player reads or presses is inside `#interface.gb-ui`, in four shades and two faces,
square and flat (docs/MENU-SYSTEM-AUDIT.md). `tests/menu-system.test.js` walks every surface the
game builds and fails when words or a control stand beside the interface, when a module mounts a
window there or opens a native dialog, and when a style sheet gains a font, a rounded corner, a
soft shadow or a colour that is not of the system (`bun tools/menu-style-scan.js` lists them by
sheet; `--write` rewrites `docs/menu-style-baseline.tsv` after a declaration has been removed).
`/menus` on the QA server puts the same surfaces up in a real browser:
`await review.walk()` in its console returns what was painted off the system, surface by surface
(nothing, at 1348×890, 390×844 and 844×390); `/menus?show=evolution%20scene` leaves one surface up.

## Scenes that cannot be skipped, and the Center windows

`tests/required-beats.test.js` and `tests/center-menu.test.js` run the game's own interface and scene modules in a small test document (`tests/fixtures/mini-dom.js`): real markup, selectors, focus, key and tap events, native dialogs, media queries and a clock that moves only when a test moves it. Nothing is laid out or painted.

- Oak's scene, the battle entrance, each evolution, the Center treatment, the send-out of a new fight and a busy turn are each pressed with every key, held key, tap and pad button for their whole length; none ends early, and each ends once.
- The battle entrance offers no button and no "Enhanced" label. Enter, Space, Escape, a pad's A and the pointer neither hold it nor end it, and it ends by itself at its normal length.
- The Center offer, treatment, return, blackout recovery and failed save are drawn by the shared text and choice windows inside the Game Boy interface, with one heal, one cue and one blackout fee.
- A hidden page, a changed preference and a reload neither drop a scene that can still be shown nor grant anything twice.
- `tests/full-motion.test.js`: the game has one presentation, full motion. Every scene is also played on a device with an old "Battle animations: Off" in its storage and a system asking for reduced motion, and must be identical. No source file asks the system about motion, and no setting, class or branch for less motion is left.

Sizes, overlap and the look on a phone are **not** checked by these tests. `docs/REQUIRED-BEATS.md` ends with the replay that checks them on a screen, and lists what is still open.

## Browser playtest

The `/` page plays these ten checkpoints in the production build, with WebGL 2:

1. Draw the live 3D title and start a new journey.
2. Play from the upstairs bedroom through Oak’s grass capture, Blue taking Eevee, Oak’s gift and the compulsory laboratory battle.
3. Walk Route 1 on the movement keys, enter the Viridian Mart, collect the parcel, leave by the mat.
4. Be refused travel to an unvisited town; return to Pallet by the map and receive the Sloppydex.
5. Open the party, inspect Pikachu's 3D model, enter and leave photo mode, reload and continue.
6. Walk up to a visible wild SloppyMon, enter battle, reload into the same fight, and escape.
7. Catch a wild SloppyMon through the battle interface, deposit it and withdraw it. The catch uses a
   fixed lucky roll so that it always succeeds.
8. From a save staged at Pewter Gym's door: walk in, beat both of Brock's SloppyMon, receive the badge.
9. From a save staged in Mt. Moon: take the Helix Fossil, find it in the Bag’s Key Items, explicitly save, reload, travel to Cinnabar and revive Omanyte.
10. At the Viridian Mart counter, select two Potions and check the quoted cost, the money spent and the inventory in the saved game.

Checkpoints 8–10 start from staged saves; nobody walks there from Pallet. Add `?release` to the QA home page for eight further checkpoints: all six opponents in the staged Champion battle, winning team on the Trainer Card after reload, a normal postgame win, reloading during a gym blackout, primary-save recovery, quota and stale-tab protection, damaged-save replacement confirmation, and actual WebGL context loss followed by a playable reload. These never touch port 4173. Gyms two to eight and the earlier Elite Four fights are covered by simulation rather than a browser playthrough from Pallet.

`?release&stepped` runs the same app bundle, WebGL renderer, controls and battle timers with a QA-only fixed 30 Hz animation clock. Use it for deterministic walking in a frame-rationed browser, not to measure smoothness or FPS. On success the runner stores the tested app hash, browser and checkpoints in `.playtest/tour/release-checks.txt`. The shipped `index.html` and standalone file do not load the test clock or fixtures. `bun run package:review <new-folder>` builds and reads back the allowlisted static and offline deliverables with SHA-256 checksums; it does not deploy.

## Integrated Celadon and Lavender route

After a production build, choose a fresh unused loopback port (48000–65535): `LAVENDER_PORT=49521 bun tools/qa-lavender-server.js`. On its disposable origin choose **Run private Celadon and Lavender checks**. `/` runs the desktop 21-group route: try the Tower without a Scope, earn the Lift Key and Silph Scope through separate floor pickups, bring it back, then play the Fuji and sleeper path including legacy checks. `/?merged&touch` adds hit-tested touch-only controls (use a 390×844 game iframe), battle entrances, denied writes and retries at the two floor items and Fuji, logical cue checks, and legacy in-progress fights. No keyboard or position fallback is used on that route. The evidence file is `.playtest/lavender/browser-run.json`. These replace a QA save; do not run them on a live or continuous campaign origin.

## Integrated route services, touch and fieldwork

On a disposable QA origin, `/?release&services&stepped` exercises all four tunnel crossings, their return doors and reloads, plus Route 5 check-in, training by walking, pickup, a refused save, a damaged primary and a stale second session. A captured resident keeps its temperament through Day Care; the Hall record must remain the team actually inducted. Append `&standalone` for the self-contained HTML served over loopback. Touch coordinates are emulated, not a physical-device test.

The Wildlife notebook credits sustained, on-camera behaviour, not captures, party contents or an initial temperament roll. Speak to Oak in Pallet with four distinct field notes and a Sloppydex to file the survey. Loading a legacy save never backfills notes. The signed sheet is cosmetic and repeat-safe.

## Individual wild behaviour and ground cover

On a **disposable loopback QA origin**, open `/wild-trail` and choose **Walk Route 1**. This stages a legacy post-starter Pallet field checkpoint (not a fresh playthrough), presses the movement keys from Pallet, watches the same resident notice the player and close the gap, pauses in the party menu, then sprints away. It checks that catching up does not force combat and that the resident returns home. `?reduced` repeats the pursuit with an old "Battle animations: Off" stored, which the game ignores; `?label=<name>` writes matched field frames under `.playtest/tour`. The production game has no QA routes or simulated clock. Ordinary visible encounters preserve an individual's field temperament through battle saves, capture and PC storage; battle stats are unchanged. Geometry and simulation tests also exercise all placed residents against the actual collision map.

## What was looked at

Historical visual review of the pre-Pallet-patch source (not a fresh review of this candidate):

- all 11 towns from two sides, 38 trail and landmark views, dusk and night;
- nine interiors;
- wild battles in four settings, all eight gym arenas, the five League fights, and four legendary
  encounters;
- the five scenes of the former optional opening (the new preview has only two; the lab is playable).

The first pass found defects that the tests above now guard against: a museum hanging over a slope,
a Mart doorstep in the sea, a 50° ramp at Nugget Bridge, a fence across a front door, mirrored
lettering on the backs of signs, shadows that glowed at night, and a camera that could end up
inside a house or a rock arch.

## Limits

- One desktop browser and GPU. Touch controls were tried in a phone-sized window, not on a phone.
- For most of this review the test browser was drawing about one frame a second, because its window
  was covered. Pictures and logic are unaffected. Smoothness, camera feel and animation timing were
  not judged, and no frame rate is claimed.
- The tour photographs the 3D canvas only. Menus and the battle interface are covered by the
  playtest, not by the tour.
- Saves live in the browser, not in the cloud.
- This is an adaptation. It does not reproduce every tile, trainer, puzzle or cartridge quirk.
