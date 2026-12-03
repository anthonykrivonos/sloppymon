# Required beats: one edition, full motion only, and no animation or cutscene can be skipped

**Rule 1: nothing is skipped.** Once an animation or cutscene has started, it plays to its end. No button, key, held key, tap, pad button, Options setting or hidden page ends it early or passes over a part of it. The player can still decline a service before it begins, continue after a part has been played, and close the tab.

**Rule 2: there is no reduced motion.** SloppyMon has one presentation, full motion, on every device. There is no in-game setting for less. A "Battle animations: Off" stored by an older build is not read. The system's reduced-motion setting is not asked for. No device, system or browser setting is changed by the game.

**Rule 3: there is one edition.** The battle entrance, the evolution scene and the ball's release detail are part of the game for every player. The old choice "Event scenes: Standard / Enhanced" is gone, and what a device stored for it is not read.

**Not verified on a screen.** This document and its tests were written without opening the game in a browser. The automated tests run the game's own modules in a test document. The replay at the end is the one check that still has to be done by hand.

## Terms

- **Beat**: one part of a scene that must be shown, such as Oak's throw or one evolution.
- **Pending**: the beat is still playing. A scene drawn by the interface (Oak's scene, an evolution: docs/MENU-SYSTEM-AUDIT.md) has no control at all while it is pending: the text window has the focus and its ▼ is absent. A control that must keep its place while it waits is marked `aria-disabled="true"` and does nothing.
- **Finished**: the beat has been played. Continue now answers. A finished beat waits for the player and does not time out.
- **Continue**: the one control of a scene: the ▼ of the shared text window, offered when the beat is finished and its line has been printed. It is never hidden behind a second control and is never a way out before the beat is finished.

`src/presentation/required-beat.js` holds the shared pieces. `requiredBeat(seconds)` has one method that changes it, `step(dt)`, and nothing that ends it. `offerContinue` and `continueReady` set and read the pending mark on a control.

## Every scene

| Scene | Beats | While pending | When finished |
|---|---|---|---|
| Oak at the northern grass (`src/opening.js`), new journey and title preview | Oak's warning; Oak's throw and catch | The one control waits. Enter, Space, Z, E, Escape, X, Backspace, Tab and arrows do nothing. | The control moves to the next cut, then to the lab or the title. |
| SloppyMon Center (`src/center/`) | Handoff, placing, healing, returning, handover | Nothing in the window can be pressed. No key or pad button moves it. | ▼ (named Done) returns the party. |
| Battle entrance (`src/presentation/battle-entry.js`) | Bars in, reading time, bars out | Leaves by itself. It has no control: no button, key, pad or pointer holds it, resumes it or ends it. | Closes itself. |
| Send-out at the start of a fight (`arrive` in `src/encounter-scene.js`) | Ball release and light | A command chosen now is kept and played afterwards. | The kept command plays, once. |
| A turn of a fight, including a thrown ball (`src/main.js` `fight`, `src/turn.js`) | Each move, faint, send-out, switch, item and ball | Keys are taken and do nothing. | The next command, or the report. |
| Win or loss at the end of a fight | The cheer or the slump | As a turn. | The report. |
| Evolution (`src/presentation/evolution-view.js`) | For each evolution: old form, change, new form | The one control waits. Escape, X and Backspace do nothing. | Next evolution, or Return to report. |

Times come from the game's existing figures. `readSeconds` in `src/turn.js` is the reading rule every timed scene now shares. `arrivalSeconds` and `closingSeconds` sit beside it. Each has one value: none takes a motion argument.

## Removed ways of ending a scene early

| Where | What was removed |
|---|---|
| Oak's scene | The "Skip animation · follow Oak" and "Return to title" buttons. Escape, X and Backspace as skip keys. Pressing Continue before a cut had played. |
| SloppyMon Center | The "Skip animation" button. Enter, Space, Z, E, Escape, X and Backspace as skip keys. A pad's A on the focused skip button. `treatmentSession.skip()`. A single long frame running the treatment to its end. |
| Battle entrance | The "Skip intro" and "Enter battle" buttons. Escape, X, Backspace, Enter, Space, Z and E as skip keys. A pad's A. Escape on the native dialog. Closing when the page was hidden. |
| Send-out | Choosing a command before the light had finished, which cut it off. |
| Thrown ball | The "Skip ball detail" button, Confirm during a busy turn, the `skip-ball-detail` action, `skipBallDetail()` and `skipRelease()`. |
| Evolution | "Skip scene", "Skip scenes" and "Skip remaining". Escape, X and Backspace. Continue before the new form had settled. Closing when the page was hidden. |
| Pad | A on speech closed the whole text window. It now turns the page, as Confirm does. A during an evolution reached the report beneath it. |

`tests/required-beats.test.js` keeps this list from coming back: it fails if the word "skip" appears in the game's interface, scene or story code outside one known sentence.

## Removed reduced motion

Reduced motion had three sources. All three are gone, so nothing downstream can be switched to it.

| Source | Where it was | Now |
|---|---|---|
| The Options choice "Battle animations: On / Off" | `src/ui/pages.js`, `src/interface.js` (`anim`), `src/main.js` (`reduced` action) | Removed. Options lists Text speed, Exp. Share, Event scenes, Sound and Music source. |
| The stored record `kanto.field.preferences.v1` → `reduced` | Read by `src/main.js`, `src/render/surfaces/quality.js` and `src/interiors/kit.js` | Read only by `src/ui/preferences.js`, and only for sound. An old `reduced` entry is left in storage and ignored. |
| The system setting `prefers-reduced-motion` | `matchMedia` in `src/main.js`, `src/interface.js`, `src/presentation/event-edition.js`, `battle-entry.js`, `evolution-view.js`, `src/render/surfaces/quality.js`, `src/interiors/kit.js`; `@media` blocks in `interface.css`, `shell.css`, `battle-entry.css`, `evolution.css` | Not asked for anywhere, in script or style sheet. |

What each used to suppress or replace, and what plays now:

| Area | With reduced motion it used to | Now, always |
|---|---|---|
| Menus and text (`interface.css`, `shell.css`, `interface.js`, `ui/fight.js`) | Turn off every interface animation and transition (`.pk-reduced`, `@media`); show speech, notices and battle text at once | Windows pop, the ▼ bobs, the boot line runs; text prints at the chosen text speed |
| Oak's scene (`opening.js`) | Throw in 0.18 s with no arc, no throwing pose, a fixed camera | The 0.3 s wind-up, the 0.95 s arc, the pose and the drifting camera |
| SloppyMon Center (`center/`) | Teleport balls, snap lamps, drop Pikachu's hop and the camera move, finish in 0.9 to 2.5 s | Balls travel hand to machine to tray, lamps warm up, Pikachu hops, the camera moves in; 3.2 to 8.0 s |
| Battle entrance (`battle-entry.js`, `.css`) | A still caption with an Enter battle button | Bars in, reading time, bars out |
| Evolution (`evolution-view.js`, `.css`) | Two stills with one cut and no flecks | The dissolve and the flecks |
| Moves (`moves/`, `render/effects.js`, `effect-recipes.js`) | One stationary mark per move, no wind-up, no flashes, no solids, no shake, half the sparks, a 0.14 s cue | The scored wind-up, flight and recovery, flashes, solids, sparks and shake |
| A turn (`turn.js`, `encounter-scene.js`, `trainer-acting.js`) | Shorter beats, no trainer pointing or throwing, no fall on a faint, no close-up, no cheer or slump | Full beats, trainer acting, the fall, the close-up, the cheer or slump |
| Thrown ball | No wind-up, half the rocking, no release detail | The wind-up, the full rocking, the release detail |
| Model viewer (`specimen.js`) | A model that neither turned nor moved | It turns slowly and its animation runs |
| Rooms (`interiors/kit.js`, `plume.js`) | Frozen flames, lamps and room effects | They run |
| Field (`world.js`, `landscape.js`, `render/grass.js`, `sky.js`, `water.js`, `field-air.js`, `setpieces.js`, `finish.js`) | Still grass, sky, water and windmill; no birds, particles, brushed grass, talking gestures or marker bob; an instant focus pull; a fixed title camera | All of them move |
| Fur (`render/surfaces/quality.js`) | No fur shells | Shells wherever the device budget allows |

`tests/full-motion.test.js` reads every source file and fails if any of this returns: a `prefers-reduced-motion` query, a `reduced` name in code, a motion class or option, or a rule that switches an animation off. `required-beats` and `center-menu` play each scene on a new device and on a device with an old stored Off and a system asking for reduced motion, and require the same result.

**Kept, because it is not a motion setting:** the low-device path (`World.low`, a narrow screen or software rendering). It draws fewer particles and flecks, no fur shells, no brushed grass and no decorative stripes on the battle entrance. It does not drop a beat or shorten one. The one place where it did shorten motion, the entrance bars (170 ms against 245 ms), now uses the same time on every device.

## Preferences

- **Event scenes: Standard / Enhanced** is removed. Standard had no battle entrance, no evolution scene and the old white flash instead of the release detail, so choosing it left scenes out. Those scenes now always play. `kanto.yellow.enhanced-events` is left in storage and never read.
- **Text speed** is unchanged. See "Not changed" below.
- There is no motion preference.

## Hidden page

A hidden page draws no frames, so Oak's scene and the Center wait by themselves. The battle entrance holds and gives its whole reading time again when the page returns. An evolution that was part-way through is played again from its old form. An evolution that came due while the page was hidden waits for the player.

The turns of a fight are told on wall-clock timers and are not paused by a hidden page. See "Remaining gaps".

## Closing the page and Continue

Closing or reloading the page is always allowed. Nothing is granted twice and nobody is left stuck.

| Scene | State saved before it | Continue after closing part-way |
|---|---|---|
| Oak's scene | The story stage `catch`, saved before the scene opens | The scene plays again from its start. The stage moves on only when the scene ends. Nothing is given in this scene. |
| Center, before the last ball is seated | Nothing | The player stands at the counter, not healed, and can ask again. |
| Center, after the last ball is seated | The restored party, once | The party is healed. The rest of the return is not replayed. No second heal or cue. |
| Center after a blackout | The rules already charged the fee and restored the party; the save holds a receipt for the scene | The scene plays again until its cue has sounded, then the receipt is spent. No second fee or heal. |
| Battle entrance | The fight, at turn zero | The fight resumes at its command menu. The entrance is not replayed. |
| A turn | The whole result of the turn, saved before it is told | The fight or the field as it stood after the turn. XP, money and items are in the save once. The telling is not replayed. |
| Evolution | The evolved party, saved before the scene | The party is evolved. The scene is not replayed. |

The last three rows mean a reload forfeits the rest of a scene rather than replaying it. Reloading takes longer than any of these scenes, and it cannot be prevented without blocking the browser's own exit.

## Not changed

These are text conventions, not animations or cutscenes. They are listed so the choice is visible.

- **Printing of speech.** In a speech window, a press while a line is still printing shows the rest of the line; the next press turns the page. Options still offers Text speed: Instant. (During a turn of a fight no key does anything, including this.)
- **Escape, X or Backspace on speech** closes the text window, including a window with further pages.
- **A field notice whose control hint changes** (a keyboard taken up on a touch device, or the reverse) is shown again at once with the new hint, not printed again letter by letter.
- **An evolution whose photographs cannot be loaded** shows its written receipt for the same length, because there is nothing to dissolve between.

Changing either is small in the game (`advance` and `back` in `src/interface.js`). It is not done here because the browser test pages in `tools/` close speech with a single Escape in about seventy places, and they could not be run to check a change.

## Remaining gaps

1. **Not seen on a screen.** Layout of the Center windows on phone sizes, focus rings, and the look of a waiting Continue are untested by eye. The replay below covers them.
2. **Reload forfeits** the rest of a battle entrance, a turn's telling and an evolution scene. Replaying them after Continue needs a list of unplayed scenes in the save, which is a save-format change.
3. **A hidden page does not pause the telling of a turn.** Its timers keep running. Pausing them needs the turn's schedule rebuilt around a clock that stops.
4. **A pad cannot press Continue in the title preview of Oak's scene.** The pad is not read on the title screen. On a journey the scene is speech in the text window, and a pad's A presses its ▼ like Confirm.
5. **The browser test pages and tools in `tools/`** were edited to wait for each scene instead of skipping it, and to stop expecting a still battle caption: `qa-center.js`, `qa-pallet.js`, `qa-pallet-legacy.js`, `qa-lavender-seams.js`, `qa-lavender.js`, `qa-hideout.js`, `qa-music.html`, `tour.js`, `move-sampler.js`, `move-sampler.html`, `audit-moves.js`, `audit-sizes.js`, `check-cast.case.js` and `wild-trail.js`. They parse, and `check-cast.case.js` is run by the test suite. The rest have not been run. Several of them still store `reduced: true` before loading the game; that entry is now ignored, so those runs are slower than they were.
6. **The labels "Enhanced intro" and "Enhanced scene" are removed**, with their elements, from the battle entrance and the evolution window. The battle entrance also lost its Hold text / Resume intro button and the pause behind it: it plays through at its normal length and leaves by itself.
7. **A device with less motion requested gets full motion.** That is the rule, and it is listed here because it removes an accessibility accommodation: flashes, screen shake and moving backgrounds can no longer be turned off in the game.

## Replay with real input

One pass, by hand or by a browser agent using real taps and key presses. It needs a screen, so it waits until the foreground is free.

**Setup.** From a private copy of this source: `bun install --frozen-lockfile`, then `PORT=4190 HOST=127.0.0.1 bun tools/serve.js`. Open `http://127.0.0.1:4190/` in a private window, so the save is new and separate. Use a touch-emulated window of 390 × 844. Repeat steps 3, 4 and 5 at 667 × 375.

**A check used below, "window clear":** in the page console,

```js
(() => {
  const r = (s) => document.querySelector(s)?.getBoundingClientRect(),
    box = r('.pk-service .pk-speechbox'), rows = r('.pk-talk-choices:not([hidden]) .pk-choices'),
    tab = r('.pk-service .pk-speaker'), game = r('#game');
  const apart = (a, b) => !a || !b || a.bottom <= b.top || b.bottom <= a.top || a.right <= b.left || b.right <= a.left;
  return {
    inInterface: !!document.querySelector('#interface.gb-ui .pk-talk.pk-service'),
    noOwnCard: !document.querySelector('.center-care'),
    rowsClearOfWords: apart(rows, box), rowsClearOfTab: apart(rows, tab),
    onScreen: !!box && box.bottom <= game.bottom && box.left >= game.left && box.right <= game.right && (!rows || rows.top >= game.top),
    padHidden: document.querySelector('.pk-field').hidden,
    heights: [...document.querySelectorAll('.pk-talk button')].filter((b) => !b.closest('[hidden]')).map((b) => Math.round(b.getBoundingClientRect().height)),
    font: getComputedStyle(document.querySelector('.pk-talk-choices .pk-row') || document.querySelector('.pk-more')).fontFamily,
  };
})()
```

Expect every flag `true`, every height at least 44, and a font that starts with `PocketInk`.

1. Title → OPTIONS. The choices are Text speed, Exp. Share, Sound and Music source. There is no "Battle animations", no "Motion" and no "Event scenes". Leave Exp. Share on. Back.
2. NEW GAME. Go downstairs, out, and north until Oak stops you.
   - One button, dimmed. Tap it at once and press Escape: the scene stays on Oak's warning.
   - After about two seconds it lights. Tap it. On the throw, Oak winds up and the ball flies in an arc for about a second. The catch sound plays once, and the lab follows.
3. Play on: take the Sloppy Ball, receive Pikachu, fight Blue. Walk to the Viridian City SloppyMon Center with a hurt SloppyMon and tap A at the nurse.
   - The ordinary green text window, speaker tab "SloppyMon Center", "Heal your party?" printing letter by letter, "1 in party" beneath it. Then a two-row window, HEAL above CANCEL, at the right, cursor on HEAL.
   - Run "window clear".
4. Tap CANCEL: the field returns and the SloppyMon is still hurt. Tap A at the nurse, then HEAL.
   - The line reads Receiving party, Placing Sloppy Balls, Healing party, Returning Sloppy Balls, Returning party, each long enough to read. The nurse turns to the machine, the ball travels from her hand, its lamp warms up, and Pikachu hops onto the counter. With one SloppyMon it takes a little over three seconds.
   - No button anywhere. Tap the window; press Enter, Space, E, Escape: the line does not jump ahead. Run "window clear": `heights` is empty.
   - The healing sound plays once. "Party restored" and one ▼ follow. Run "window clear". Tap ▼. The SloppyMon is healed, and A at the nurse does nothing until you step away.
5. Walk into the grass on Route 1 until a wild SloppyMon appears.
   - Black bars slide in with its name. No button at all: no "Hold text", no "Skip intro", no "Enter battle", and no "Enhanced" label. Press Escape, Enter and Space and tap the bars: nothing happens.
   - The bars slide out by themselves about a second and a half after they arrive.
   - Tap FIGHT and a move as fast as you can. The entrance light finishes first; then the move plays, once, with its wind-up, its flight and a shake on the hit.
6. Throw a Sloppy Ball at a wild SloppyMon. Red winds up, the ball rocks, and no "Skip ball detail" button appears. Tap the text window during the shakes: nothing changes.
7. Win fights until a SloppyMon evolves (a caught Caterpie evolves at level 7).
   - The evolution window has one dimmed button, "Return to report". The old form dissolves into the new one with a few flecks crossing. The button lights when the new form has settled. Escape does nothing before or after.
8. **An old device.** In the console run `localStorage.setItem('kanto.field.preferences.v1', JSON.stringify({ mute: false, reduced: true }))`. In this window's developer tools only, emulate `prefers-reduced-motion: reduce` (Rendering panel). Do not change the system setting. Reload and CONTINUE.
   - Repeat steps 4, 5, 6 and 7. Everything moves exactly as before: the Center takes the same time, the bars slide, moves wind up and shake, the evolution dissolves, grass and water move in the field, the ▼ bobs and text prints letter by letter.
   - Also run `localStorage.setItem('kanto.yellow.enhanced-events', 'off')` and reload: the battle entrance and the evolution scene still play.
   - OPTIONS still has no motion or scenes choice. Both stored entries are still there: the game left them alone.
9. Heal at the Center, then lose a wild fight on purpose.
   - The Center scene starts by itself with no HEAL / CANCEL, the money drops once, and the healing sound plays once.
   - Lose again, and reload the page while the last faint is still being told, before the Center appears. After CONTINUE the Center scene plays.
   - Lose once more and reload after the healing sound. After CONTINUE the scene does not play again, and the money has not dropped a second time.

Storage failure cannot be produced with ordinary input. It is covered by `tests/center-menu.test.js`. To see it, run `Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }` in the console before step 4 and expect "Party restored · save unavailable" in the same window.
