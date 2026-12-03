# Tooltips

Point at an option in a menu and a stack of small windows says what it is, with the real
numbers. Every keyword in that text has a window of its own under it, and the keywords in those
have theirs.

**Hints are off unless the player turns them on**: Options, the last setting, `Hints` `On` /
`Off`, with the line "On: hover over an option, rest the cursor on it, or press and hold it, and
the game explains every word in it. Off: you are on your own." under it (the row cannot explain
itself while it is off). The choice belongs to the device (`src/ui/hints.js`, its own key
`kanto.yellow.hints`, like the text speed): it is no part of a save, and a new device or one
whose storage cannot be read has them off. It takes effect at once, both ways, and a stack that
is up closes when they go off.

While Hints are off nothing of the tooltips is in the page: no layer, no description node, no
listener on the interface or the window, no timer, no `aria-describedby`, no outline, and the
style rules that let a mark or a disabled button be pointed at do not apply (they are scoped to
`.pk-hints`, the class the interface carries while Hints are on). A press and hold on a row is
what it was before there were tooltips. The marks in the markup (`data-tip`) are plain
attributes and do nothing by themselves; a keyword is only ever marked on a card.

```
src/ui/hints.js                    the setting: on or off, kept by the device
src/ui/tooltips.js                 the layer: which option is pointed at, when a stack shows, pages
src/ui/tooltip-layout.js           where the cards go (geometry only)
src/ui/tooltip-book.js             what they say: the glossary and a card for every option
src/ui/tooltip-rules.js            the figures, taken from the rules
src/ui/tooltips.css                the look
src/locales/ui/glossary.en.json    the words: groups `glossary` (keywords) and `tips` (options)
```

## How a stack is shown

All of this is with Hints on.

| Input | What shows it |
| --- | --- |
| Mouse | Hover. At once, and gone when the pointer leaves. |
| Keys, pad | The cursor row (`.pk-current`), after it has rested there for `REST` (0.45 s), so that moving through a list does not flash a stack for every row. The interface calls `tips.point(row)` from `mark()` and `tips.key()` from its key listener (which takes the keys before any other listener could see them). |
| Touch, pen | Press and hold for `HOLD` (0.35 s). The stack is up while the finger is down, and the option is **not** activated: the click that ends a hold is swallowed. A finger that slides more than `SLOP` (10 px) is scrolling, not holding. A tap activates as before. |

A tooltip is a description, never a control. The layer is `inert` and `aria-hidden`, takes no
pointer and no focus, and nothing waits for it: no scene, turn or text is held, shortened or
skipped by one. The field's own controls (the stick, A, B, MENU) have none, so hold to run is
untouched. The optional P button of the pad carries the card of its setting
(`data-tip="stream-button:on"`) for a pointer that rests on it; a finger on it is the stream at
once, never a stack. The game has one presentation, full motion: the stamp is always played and there is no
setting for it.

The option a stack is about is outlined like the cursor (`.pk-tipped`). A disabled button lets
the pointer through (`pointer-events: none`) and is found by its place, so that RUN in a
trainer fight can still say why it is disabled.

## Nesting, order and what does not fit

- **Order.** The option's own card first. Then one card for each keyword on it, in the order
  the keywords appear (the figures under the title, then the text). Then the keywords of those
  cards, in the same order.
- **Once.** A keyword has one card in a stack however often it is named, so nothing repeats and
  nothing loops. A card that *is* a keyword (a type badge, a status mark) does not list itself.
- **Depth.** Keywords are followed `STACK_DEPTH` (2) levels below the option: the option, its
  keywords, their keywords. A keyword named on the last level is still marked in the text; it
  has a card when something that names it directly is pointed at. The largest stack in the game
  is 14 cards (tested).
- **Place.** Beside the menu the option belongs to: right of it, else left, else above, else
  below (a finger looks above first). The first card stands level with the option and is pulled
  in to stay on the screen. Where the menu leaves no room on any side (a sheet that fills a
  phone) the stack goes beside the option, over the menu. Only where a card is taller than the
  room above and below the option *and* wider than the room beside it does it lie over the
  option, and then over the end of the row that holds no words.
- **Little at once.** A playthrough found that pointing at one move brought ten cards in two
  columns that covered the whole fight on a large screen. Now a page is never more than three
  cards (`PAGE_CARDS`: the option's own and two of its keywords), never stands over more than
  three fifths of the screen's height (`PAGE_SHARE`; a card longer than that by itself is shown
  by itself), and is **one column** beside the menu, or two side by side in the wide, low strip
  above or below one. Beside the menu comes before above it, so a menu at the foot of a fight
  keeps its stack out of the fight. In a fight at 1440 x 900 that is the move's own card alone,
  left of the move menu (`docs/screens/tips-move.jpg`); both fighters and both plates stay in
  sight.
- **Pages.** The rest follow as further pages while the option is still pointed at, and turn by
  themselves, round and round: `MORE 2/3` in the first title bar, with a bar that runs until the
  next turn. A page stays for as long as its new cards take to read (40 ms for each pixel of
  their height, between 4 and 12 s). On a large screen the option's own card is kept at the top
  of every page; on a phone, where it would take more than a quarter of the space, it is on the
  first page only. Nothing is cut off, and nothing needs a press: a tooltip takes no input.

The width of a card comes from the screen (`cardWidth`): one wide column on a phone held upright
(340 px at 390 x 844), 230 to 280 px on a phone on its side, 240 to 320 px otherwise. On a phone
on its side the menu is as wide as the screen and leaves a low strip above it; there the cards
are tried at half the strip's width (`stripWidth`, 411 px at 844 x 390), which makes them lower,
and that layout is taken when it keeps the stack off the menu or needs fewer pages. The text is
12 px on small screens and up to 15 px on large ones.

What a screen holds (a move in a wild fight, measured in a browser):

| Screen | Where | At once |
| --- | --- | --- |
| 1440 x 900 | left of the move menu, one column | the move's own card, then 1 or 2 at a time: 5 pages (measured in a browser on 4 December) |
| 390 x 844 | above the move menu, one column | 1 to 3 cards a page |
| 844 x 390 | above the move menu, two wide columns | 1 to 3 cards a page |
| 568 x 320 | beside the move, over the other half of the menu | 1 card, 6 to 8 pages |

(The three phone sizes are held by `tests/tooltip-layout.test.js`; they were not looked at
again in a browser after the limit.)

At 568 x 320 the strip above the move menu is 136 px high and no card of a move fits it, so the
stack lies over the menu (never over the move pointed at). That size is cramped, not broken.

## For a screen reader

The option pointed at (focused, hovered or held) gets the whole stack as its description:
`aria-describedby="pk-tip-says"`, one hidden paragraph of plain sentences, written once for each
option and removed from the option before. A native `title` on the option becomes its
`aria-label`, so the browser's own tooltip does not come up over this one.

## The words

One entry per keyword in `glossary`, and the cards of the options in `tips`. The first sentence
says what the thing does. No em dashes.

- **A keyword is referred to by its ID**, written `[[kind.key]]`: `[[status.poison]]`,
  `[[type.electric]]`, `[[term.pp]]`. What is shown is the keyword's own name, read from the
  catalogs when the card is drawn (`keywordTitle`). Nothing searches rendered words, so a rename
  in `src/locales/names/copy.en.json` can neither break a reference nor create one. Code passes
  a reference as a value with `kw('type.' + move.type)`.
- **A name** that is not a keyword is nested as everywhere else: `$t(names:terms.sloppymon)`.
- **A figure is a value**, never typed into the sentence: `{{chance}}`, filled with
  `fig(ruleFacts().status.paralysisChance)`. `fig` sets the figure apart where it is drawn.
  `tests/tooltip-rules.test.js` fails on a number typed into a glossary message.

Kinds of keyword: `type.*` (15 and typeless), `status.*` (sleep, paralysis, poison, fainted),
`stat.*` (hp, attack, defense, special, speed, level, xp), `term.*` (pp, power, accuracy, stab,
matchup, physical, specialMove, statusMove, stage, priority, drain, recoil, fixed, catch,
trainer, blackout, money, party, storage, center, mart, dayCare, evolution, expShare, iv, ev,
dex, seen, owned, badge, gym, league, aura, temperament, save), `aura.*`, `temper.*`, `item.*`
(potion, ball) and `badge.*` (the eight). **If the rules do not have a thing, it has no
keyword**: no burn, no freeze, no critical hit.

### Where the figures come from

`ruleFacts()` (src/ui/tooltip-rules.js) works every figure out once, from the rules:

- what the rules export is read: prices, the potion, the party limit, the Day Care's rates, the
  type chart through `typeEffectiveness`, catching through `catchChance`, auras through
  `auraTier`, IVs and EVs through `statValue`;
- what the rules keep to themselves is measured. A private fight is played with the rules' own
  `startBattle` and `battleAction` on a state that is thrown away, and what happened is read
  back: what poison takes, how many moves sleep costs, the chance and the speed of paralysis,
  the same-type bonus, stat stages, drain, recoil, healing, the roll, who wins a tie, what a
  knock-out pays the one that fought and the one that shared, which types a status move does
  nothing to, the blackout fee, the badge count of each gift.

So a change of a rule changes the text with it. A move's card in a fight also says how the move
does against the opponent that is standing there (`typeEffectiveness`, `estimateDamage`), and
the ball's row gives `catchChance` for it as it stands.

## Adding one

**A keyword.** Add `glossary.<name>` (and `<name>Title` if no catalog has its name) to
`glossary.en.json`, and an entry to `GLOSSARY` in `tooltip-book.js`:

```js
'term.repel': plain(() => copy('glossary.repelTitle'), 'star', () => [copy('glossary.repel', { steps: fig(facts.steps) })]),
```

**An option.** A row with `data-fu` needs no markup: add a `case` for its action to
`optionCard(op, value, ctx)`. `ctx` is what the interface is showing
(`{ state, info, menu, local, fightMode, towns }`).

**A mark that is not a button** (a figure, an icon, a line of a card) carries
`data-tip="kind:argument"`:

```html
<span data-tip="kw:type.electric">…</span>      a keyword's own card
<li data-tip="move:Thunder Shock">…</li>        a move by its ID
<div data-tip="stat:attack=57">…</div>          a stat and its figure
<section data-tip="plate:foe">…</section>       an option kind of its own
```

Inside a button the button's own card wins; in the field (`.pk-field`) only marks have cards.
A counter service passes `tip` with a choice: `{ id: 'heal', label, tip: 'center:heal' }`.

Three lines give anything else a card, for example the approach card of a wild SloppyMon:

```js
`<span data-tip="kw:temper.${mon.temperament.toLowerCase()}">…</span>`   // its temperament
`<li data-tip="move:${esc(move.name)}">…</li>`                           // each move
`<i data-tip="kw:aura.${AURA_TIERS[tier]}">…</i>`                        // the aura pip
```

Do not name a function `say`, `note`, `question`, `message` or `toast`, or a list `lines`, in
these files: the dialogue inventory (tools/dialogue-audit) reads those as speech.

## Tests

- `tests/tooltips.test.js`: the setting (off on a new device and with unreadable storage, its
  own key, no part of a save); with it off, no stack by hover, cursor rest or press and hold, no
  layer, no description, no listener, no timer, and a held press that still activates; the
  Options row and that it takes effect at once both ways. Every other test turns Hints on
  explicitly. With them on: the real menus are walked row by row in the test document and any
  option without a card fails (Back, Cancel, Quit and the page turn of a text window are the
  allowlist, with reasons); every reference resolves; a stack has each keyword once, in order,
  within the depth; rest, hover, press and hold (no activation, then a tap that activates),
  hold to run and the stick, the surface rules; nothing in the layer can be focused or pressed;
  pages; a rename with names made of other keywords' words.
- `tests/tooltip-rules.test.js`: each family of figures against the rules by another road
  (other fights, the exported functions asked directly), and the text read for the figure.
- `tests/tooltip-layout.test.js`: stacks of 1 to 20 cards laid out for every row of six kinds of
  menu at 390 x 844, 844 x 390, 568 x 320 and 1440 x 900, by mouse and by finger: on the screen,
  off the option, off the menu when it leaves room, two columns at most, every card on a page.

Screenshots: `docs/screens/tips-move.jpg`, `tips-start.jpg`, `tips-bag.jpg`,
`tips-options.jpg` (1440 x 900) and `tips-phone.jpg` (390 x 844, press and hold).

Sizes and the look are judged on a screen. On the QA origin (TESTING.md), with
`localStorage['kanto.yellow.hints'] = 'on'` (or Hints turned on in Options):
`/fixtures/at?level=14&party=Pikachu,Pidgey,Oddish&battle=wild:forest:Pidgey&badges=2` into
`kanto.field.journey.v1`, CONTINUE, FIGHT, and point at a move. In a window the browser is
rationing (covered, or driven by a tool) the stamp may not advance; every frame of it is a whole
card, so the text is there all the same.

## Not done

- A pad can confirm but not move the menu cursor in this game, so on a pad a stack shows for the
  row the cursor is on and nothing else.
- Auto-turning pages are a compromise: a tooltip takes no input, so a reader cannot turn back.
- The Town Map's site marks (SVG `<title>`) and the reading pages (notes, notebook, Hall of
  Fame, credits) have no marks of their own beyond the rows on them.
