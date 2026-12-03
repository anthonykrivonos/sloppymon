# The menu system: what is on it, and what keeps it there

Everything a player reads or presses is inside one element, `#interface.pk-ui.gb-ui`, and is built from the same parts:

- **four shades**: `--ink #081820`, `--ink2 #346856`, `--mist #88c070`, `--paper #e0f8d0`. Illustrations inside a menu go through the `#sloppy-lcd` filter, which repaints any colour in those four;
- **two faces**: PocketInk (the pixel face) for headings, names and controls; `var(--font)` (a plain monospace) for lines of text;
- **boxes**: `.pk-box`, a double border in the darkest shade on paper with a hard two pixel shadow. Square corners, no soft shadows;
- **the text window**: `.pk-talk` with `.pk-speechbox`, the speaker tab, a line printed letter by letter and the ▼ (`.pk-more`). A counter adds the choice window above it (`service`); a scene adds a picture above it (`scene`);
- **rows and the cursor**: `.pk-row` with ▶, `.pk-current`; a chip or a slot under the cursor has a dashed line in the darkest shade;
- **one input path**: keys, pad and touch are read in `src/interface.js`. Touch targets are 44 px.

The page is `#world` (the 3D picture), `#interface` and `#boot` (the loading screen). Nothing else.

## How a scene uses the interface

`src/interface.js` has two calls for things that are not menus:

- `ui.scene(view | null)`: the text window with a picture. `{ key, name, text, note, typed, figure, ready, more: { id, label }, act, hurry }`. The line is printed letter by letter. `figure` is a node the interface puts above the window. The ▼ is absent until the line is out and the owner has said the scene has been played (`ready`); pressing it calls `act`. A scene opens over speech and hands the window back to it (a battle report is read after an evolution). Nothing else takes the window from a scene: a counter's `service` waits, `dialogue` is read after it, `close()` does nothing.
- `ui.curtain(node | null)`: a slate with no control over the whole interface. While it is up the interface takes every key and does nothing with it.

## The evolution scene

1. The fight ends and the battle report opens in the text window, as before.
2. For each evolution, in order: a box of the menu system appears above the text window. Its heading bar reads `SLOPPYDEX / EVOLUTION` and `FIELD RECORD 01 / 02`. Inside is the plate with the old form and a scale rule.
3. The text window shows the old name on the speaker tab, prints its number and measure letter by letter, and shows the party slot and level on the note line. There is no ▼ and nothing to press.
4. At 1.1 s the old form dissolves into the new one over 0.87 s while three (low detail) or seven flecks cross.
5. At 2.4 s the new form has settled. The speaker tab shows the new name and the window prints `old → new · measure`. When that line is out the ▼ appears with the cursor on it. Its name (for a screen reader, and as its tooltip) is "Next evolution" or "Return to report".
6. Confirm, a tap on the ▼ or a pad's A goes on to the next evolution or ends the scene. The report is then read from its first page.

Before step 5 no key, pad button or tap does anything; Cancel never does. A page hidden part-way plays that evolution again from its old form. There is no reduced-motion telling and no fallback: the scene needs only the interface.

**The plate stays in colour.** It is a pair of photographs of the two bodies as they stand in the 3D world, at one scale, and a dissolve between them: a window onto that world, like the fight behind the battle menu and the model in the model viewer. Through the LCD filter the old and new form of most families fall into the same two greens and the dissolve becomes three hard steps, which is neither the picture nor full motion. Everything around the plate (the box, the heading, the rule, the words) is the menu's. When the photographs cannot be made, the written receipt stands on the menu's paper in the pixel face.

## The audit

`/menus` on the QA server (`tools/menu-review.js`) puts every surface up in a real browser and reads what was painted: words or a control outside `#interface`, a face that is neither of the two, a rounded corner on something drawn, a soft shadow, a colour outside the four shades where no LCD filter lies over it. It was run at 1348×890, 390×844 and 844×390. After the changes below it finds nothing at any of the three.

| Surface | File | Verdict before | What was done |
|---|---|---|---|
| Evolution scene | `presentation/evolution-view.js`, `evolution.css` | Off: own `<dialog>` beside the interface, system faces, own colours and button | Rebuilt on `scene`: text window, `.pk-box` frame, ▼. Plate in colour (above) |
| Battle entrance | `presentation/battle-entry.js`, `.css` | Off: own `<dialog>`, black bands, system italic face, off-palette greys | Rebuilt on `curtain`: bands in the darkest shade with the double line of a menu heading, PocketInk, four shades. Still no control, same timing |
| Battle slate text | `presentation/battle-slate.js` | On: data only (kind, name, place), no markup | None |
| Oak at the grass, title preview | `opening.js` (`opening.css` deleted) | Off: own card beside the interface, interface hidden and inert, rounded, system face, own button | Rebuilt on `scene`: Oak's two lines are speech in the text window, ▼ once a cut has been played |
| Model viewer | `specimen.js`, `specimen.css` | Half: beside the interface, restyled from outside by `handheld-layout.css` | Moved inside. `.pk-box`, the heading bar, the shared Back button. Model in colour |
| Text window ▼ and cursor ring | `ui/classic.css` | Off: rounded amber ring on the ▼, on chips and slots | Square, the system's dashed line |
| Sheet scrim | `ui/classic.css` | Off: blue-grey | The darkest shade, thinned |
| Party, summary | `ui/roster.js`, `ui/team.css` | Off in detail: pill-shaped HP and EXP bars, rounded type badges, system face on status tags | Squared; status tag in PocketInk |
| Fight plates, moves | `ui/fight.js` | Off in detail: pill bars, rounded Back button and type badge, focus ring while a turn is told | Squared; no ring |
| Sloppydex list and entry | `ui/roster.js`, `ui/team.css` | Off in detail: rounded counter, camera frame and ledger | Squared. The lens, lamps and seen mark stay round |
| Bag | `ui/roster.js` | Off in detail: rounded pocket art and item slip | Squared |
| Town Map | `ui/atlas.js`, `ui/cartridge.css` | Off in detail: rounded frame and marks, system face on labels | Squared; labels in PocketInk |
| Shop, Day Care | `ui/pages.js`, `ui/daycare.js` | Off in detail: rounded money slip and product frame | Squared |
| Start menu | `interface.js` | Off in detail: rounded bottom of the help strip | Squared |
| Storage | `ui/pages.js` | Off in detail: round empty-slot dots | Square |
| Hall of Fame record | `ui/hall-record.*` | On screen (inside a filtered sheet), off in the sheet: own colours | Sheet rewritten in the four shades |
| Trail notebook | `ui/trail-notebook.*` | Same, plus Georgia headings in the sheet | Sheet rewritten in the four shades and two faces |
| Page default face | `shell.css` | Off: a rounded system face as the fallback of the page | The text face of the system |
| Compass | `navigation.js` (`navigation.css` deleted) | Nothing is drawn; the sheet hid an element nothing makes | Dead sheet removed |
| Title menu, replace-save page | `interface.js` | On | None |
| Trainer card, Save, Options, key legend, Credits, Notices, Notes | `ui/pages.js`, `ui/roster.js` | On | None |
| Speech, counter service, choice window | `interface.js`, `center/visit.js` | On | None |
| "Forget which move?" (docs/MOVES.md): the question, the list of four, stop learning, learned, not learned | `ui/learn-prompt.js`, drawn by `interface.js` (`service`) | On | None |
| Place board, notice, field prompt, MENU button, photo button | `interface.js` | On | None |
| Touch pad | `interface.js`, `ui/stream-button.js` | On; round A, B, P and stick as on the handheld | None |
| Start-up failure notice, no-JavaScript notice | `main.js`, `boot.css` | On: double-bordered paper box, PocketInk, ▶ on its one button, four shades | None. It lives in `#boot` because the interface may not exist when the game fails to start |
| Approach card, tooltips, P button | their own tasks | On (read at three sizes, tooltips with Hints on) | None; see "Reported" |

Counts: 26 rows. 5 rebuilt or moved (4 into the interface, 1 dead sheet deleted). 13 corrected in place. 8 already on the system.

## Off the system on purpose

| What | Why |
|---|---|
| The 3D picture (`#world`) and its focus ring | The world, not a menu |
| The evolution plate, its backdrop and flecks | Photographs of the 3D world in a frame |
| The model in the model viewer | The live 3D model in a frame |
| The yellow and blue wordmark | The title, not a menu (docs/BRAND-AND-HANDHELD.md) |
| The loading screen (`#boot`) | A drawing of the handheld; already in the four shades with one red lamp (docs/LOADING-SCREEN.md) |
| Round shapes: the ball, the Sloppydex lens, lamps and seen mark, the map's "you are here", the notebook's stamp, the turntable, the pad's buttons and stick | A circle that is a shape, not a rounded panel |
| The seen mark on the approach card (`.pk-approach-mark .pk-seen-dot`) | The same ring a species seen but not caught has in the Sloppydex list, beside the round ball of one that is owned. One never seen has a square dotted mark. A named exception of the scan, no longer in the baseline |
| Lettering on signs in the 3D world (`setpieces.js`) | Painted on textures in the world |
| The public site's About section and the three links on the bare title screen | The site (docs/SEO.md); reported below |

## What is still in the older sheets

`src/interface.css`, `src/ui/cartridge.css` and `src/ui/team.css` were written before the Game Boy layer. They held 215 declarations with a colour, a corner or a shadow of that older look (and 3 in `src/ui/values.css`). They were of two kinds, and only one of them was dead.

**Overridden, and now deleted: 72 rows of the list** (71 declarations; one stood under two kinds). A later rule of the Game Boy layer wins on every element, so the declaration never reached the screen: the rounded corners and soft shadows of boxes, plates, rows, slots, bars and tabs, the coloured heading bar of each page, the amber cursor, the blue-grey scrim, the nine colours `.pk-ui` gave the variables (`--ink` to `--line`; `.gb-ui` gives them again). Three more went with rules for elements nothing makes any more: the words of the old title (`.pk-title h1 span` and `strong`; the title is a picture now).

How each deletion was proven to change nothing: on `/menus`, at 1348×890, 390×844 and 844×390, every surface was put up and every element (with its `:before` and `:after`) read back: its box and 90 computed properties (colours, borders, corners, shadows, outline, filter, lettering, the colour variables). That was done in nine states: as it stands, with every element hovered, focused and pressed, with every control disabled, and with each of the state classes `pk-current`, `chosen`, `empty`, `spent` and `recorded` on every element. First each declaration was taken out of the live sheet and put back, and whatever any element then computed differently named the declarations that were in use. Then the sheet was built without the dead ones and the whole walk compared again with the sheet as it was: 39 surfaces and about 124,000 readings (an element in a state) at each size, none different but one: the scale rule of the model viewer at 844×390, which the 3D view sets as it draws; read again under both sheets it was the same. A declaration whose rule no element of the walk reaches was kept, not deleted.

**Still there: 143** (`docs/menu-style-baseline.tsv`). These are in use: the element really computes that colour, and the LCD filter over its window repaints it in one of the four shades, so removing it would change which shade is painted (133 by the read-back); or the rule is reached by no surface of the walk and so is unproven (8: the IV table, the seen mark in the Sloppydex list, a stat bar, a note line), or could not be matched to the built sheet (2 focus rules). They are not what a player sees as written, but they are not dead. Replacing them is a restyle (each colour by the shade the filter gives it), which is a change to look at, not a deletion. The list only shrinks: a declaration that goes is taken off it, and a new one fails the test.

## Labels that went with the old chrome

| Label | Where it was | Now |
|---|---|---|
| `ui:opening.labelStory`, `ui:opening.labelPreview` | Accessible name of the old opening card | Deleted. The text window is named by its speaker |
| `ui:specimen.cardHeading` | A heading the old style sheet wrote over a hidden one, itself hidden again by a later sheet | Deleted. `ui:specimen.heading` is the one heading |
| "1 / 2" | Cut counter in the old opening card (not a catalog entry) | Deleted |
| "×" | Close button of the model viewer | The shared Back button (`ui:shell.back`); its accessible name is still `ui:specimen.close` |

No other wording changed. "Next evolution", "Return to report", "Look at the grass", "Follow … to the lab" and "Return to title" were the words on a button; they are now the name of the ▼ (read by a screen reader, shown as its tooltip).

## The guard

`tests/menu-system.test.js`:

1. **Where things are.** Walks every surface (`tools/menu-surfaces.js`: title, replace-save, field, approach card, photo mode, Start menu, all 15 pages and 8 of their sections, the fight's four menus and a turn being told, speech, a counter, the five windows of "forget which move?", Oak's scene, an evolution, the entrance, the model viewer) in the test document. After each: the page is `#world`, `#interface`, `#boot` and nothing else; no element with words or a control is outside `#interface.gb-ui` except the canvas, the boot notice and scripts; there is no `<dialog>`; the interface is not inert or hidden. It also proves it can see a stray window.
2. **How modules mount.** No source file creates a `<dialog>`, calls `showModal`, or appends to `document.body`, to a parent of the interface or to `#game`. `index.html` holds exactly the three elements. Lettering written into markup names the system's faces.
3. **How things look.** `tools/menu-style-scan.js` reads every style sheet of the game (not the public site's) and lists each font beside the two faces, each non-zero corner, each soft shadow and each colour beside the four shades. The result must equal the baseline plus the named exceptions, each of which has a reason and must be in use.

To add a surface: build it inside `#interface` from the parts above, with `var(--ink)`, `var(--ink2)`, `var(--mist)`, `var(--paper)`, PocketInk or `var(--font)`. If it is a picture in a frame, add an exception with its reason to `EXCEPTIONS` in `tools/menu-style-scan.js`, and to `EXEMPT` in `tools/menu-review.js`.

## Reported, not changed

- **Title screen links** (public site task): "Sloppydex", "How to play" and "About" stand outside `#interface`, in the page's own markup, on the bare title screen only. They are in the four shades and PocketInk with square corners, but they are 30 px tall on a phone (under the 44 px target), the menu cursor cannot reach them (Tab only), and the guard knows them only as the `__SITE_ABOUT__` token of `index.html`.
- **`src/ui/values.css`**: three blue-grey colours for the IV table. Repainted by the sheet's filter; in the baseline.
- **`src/ui/approach-card.css`**: one round mark (`.pk-seen-dot`). Since named as an exception with its reason (see "Off the system on purpose"); `.pk-approach-new` is square.
- **Tooltips**: on the system. With Hints on, the description of the last pointed row was still in the document while an evolution scene was up. Since fixed: a scene or a slate closes the stack and empties the description (`tips.clear()`), and the description of an option that has gone is emptied with it.
- **`.gb-ui .pk-brand .word`** (`src/ui/classic.css`): the wordmark "when its image cannot be shown" is a named exception of the scan, but nothing in the game makes an element with that class. Not removed here.

## Not checked

- Safari and Firefox. Everything was read in Chromium. The evolution frame uses container units with a fallback width for browsers without them.
- Oak's scene on a journey with a pad: a pad's A now presses its ▼ there, by the same path as speech. In the title preview the pad is still not read, as before.
- The start-up failure notice and the no-JavaScript notice were read in their style sheet, not put on a screen.
- The surfaces were read with one staged journey. A page state the walk does not reach (for example a Day Care with a guest ready to collect) was not painted.
