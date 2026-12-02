# The loading screen

What a player looks at while `app.js` (about 4 MB) arrives and the world is built. It is drawn
at build time into the static page, so it paints from HTML and CSS alone; nothing is fetched for
it and nothing in the game bundle is needed.

## The picture

One object: a handheld on a dark table.

- **The lens** carries the two stripes, a parody of the lettering and a battery lamp that is
  dying. Inside is a 160 x 144 screen in the four shades of the menus.
- **On the screen** a battle is going badly. The foe is the wait itself, an hourglass with a
  smirk. The partner is seen from behind and is asleep. A ball is thrown every seven seconds,
  swallows the foe, rocks three times and bursts open again. The text box types out one line
  at a time (36 of them, see below).
- **On the body** are the wordmark, three lamps with the stages of the start, a line of fine
  print and the speaker.

Upright (a phone held normally) the body is under the lens. In a window at least 5:4 wide (a
phone on its side, a desktop) it is beside it. Every length is a multiple of one screen pixel,
`--unit`, taken from the viewport less the safe areas.

## What is honest about it

| Shown | Means |
| --- | --- |
| First lamp blinks red | The page is waiting for `app.js`. It cannot know how much has arrived, so there is no percentage. The label says how large the file is (a fact of the build). |
| First lamp green, foe at two thirds | `src/main.js` runs: `bootStage('script')`. |
| Second lamp green, foe at a third | `new World(canvas)` has returned (terrain, models, textures warmed): `bootStage('world')`. The game gives the screen one frame to show it. |
| Third lamp green, foe faints | The interface and the title screen exist and the loop starts: `bootStage('ready')`. |
| "Your patience" drains | Time has passed. It is labelled as patience and is not progress. |

Each stage also leaves a `performance.mark` (`boot:script`, `boot:world`, `boot:ready`).

The screen leaves by itself 0.56 s after `ready`. The game is already running underneath and
takes every key and tap during that time. Nothing dismisses or shortens the screen, and there
is no calmer edition of it.

## The lines

`src/locales/ui/boot.en.json`, group `bootLines`. Each line is a message of its own; names are
written `$t(names:group.key)`. To add one: add the message, then add its
`copy('bootLines.key')` to `bootLines()` in `src/boot-scene.js` (a test fails if either is
missing). Keep what is typed to the characters the handheld's face has (letters, digits and
`. , : ; ! ? ' ’ ( ) / + -`) and to three rows of 22 characters.

The page shows the first line of the list; a few lines of script in `index.html` start on a
random one and turn to the next every 3.6 s. Changing `data-turn` on the list restarts the
typing, which is three covers sliding off the rows.

## Files

| File | Holds |
| --- | --- |
| `src/boot-scene.js` | The pixel maps (one character a pixel), the wordmark, the markup. Build time only. |
| `src/boot.css` | Layout and motion. Only `transform` and `opacity` are animated. |
| `src/page-shell.js` | Fills `__COPY_BOOT_SCENE__` in `index.html`. |
| `index.html` | `#boot`: the heading for screen readers, the scene, the `<noscript>` notice, the line turner. |
| `src/main.js` | `bootStage(…)` at the three stages; hides `#boot` after the flourish. |
| `tests/boot-screen.test.js` | Builds the game into a temporary folder and reads both pages. |

When the start fails, `recoveryScreen` in `src/main.js` empties `#boot` and makes it the
dialog (`role="alertdialog"`); `src/boot.css` styles that and the `<noscript>` notice as the
same double-bordered box.

To watch it, serve `dist/` with `app.js` held back for a few seconds.
