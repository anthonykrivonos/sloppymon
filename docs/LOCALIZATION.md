# Localization and copy

Every piece of English a player can read (and every accessible label) lives in JSON catalogs
under `src/locales`. The game keeps its internal ID strings; what is shown is looked up. Renaming
a SloppyMon, a character, an item, a move, a place or the brand is a one-line edit in
`src/locales/names/copy.en.json`, and it shows up everywhere, including inside dialogue.

English is the only language shipped. There is no language picker and nothing is fetched: the
catalogs are bundled into `app.js` (and into the single-file HTML).

## Layout

```
src/locales/messages.js            one i18next instance; createMessages, overrideCopy
src/locales/catalogs.js            { names, ui, battle, story, world, system, site } for tools and tests
src/locales/<area>/copy.en.json    { "group": { "key": "English {{value}}" } }
src/locales/<area>/*.en.json       further files of the same area (merged by its index.js)
src/locales/<area>/index.js        export const { copy, has, resource } = createMessages(area, …files)
src/locales/names/ids.json         ID → catalog path, for every name
src/locales/names/index.js         the display lookups (speciesName, personName, …)
```

| Area | Holds | Files |
| --- | --- | --- |
| `names` | the rename surface: species, moves, types, statuses, temperaments, items, badges, people, trainerClasses, trainers, places, terms | `copy.en.json`, `ids.json` |
| `ui` | menus, options, HUD, control hints, prompts, title/boot/opening screens, notebook, specimen viewer, map, credits, aria-labels | `copy.en.json`, `dex.en.json`, `boot.en.json` (the loading screen, docs/LOADING-SCREEN.md) |
| `battle` | battle messages, move and effect text, capture, evolution, experience, the battle-entry slate, the Center treatment | `copy.en.json` |
| `story` | scripted scenes and quests | `copy.en.json` (scenes), `quests.en.json` (the rules' quest and service text) |
| `world` | town and interior dialogue, trainer lines, signs, inscriptions, room and object labels, shop talk | `copy.en.json` (outdoors), `interiors.en.json`, `gyms.en.json` |
| `system` | save/load/errors, notices shown in the game | `copy.en.json` |
| `site` | the public pages around the game (docs/SEO.md): titles and descriptions, the Sloppydex pages, the guide, the share cards. Read by `src/site/` at build time; not in the game's bundle | `copy.en.json` |

A message (`group.key`) may be written in only one file of its area; `createMessages` throws
otherwise. To add a file to an area, import it in that area's `index.js` and pass it to
`createMessages`.

## Reading text

```js
import { copy } from './locales/ui/index.js';
copy('fight.whatWill', { species: speciesName(mon.species).toUpperCase() });
```

- A **missing key throws** (`Missing en copy for ui:fight.nothing`); the key is never shown.
- A **missing value throws** (`Missing value {{species}} …`); braces are never shown.
- Plurals: write `caught_one` and `caught_other`, read `copy('dex.caught', { count })`.
- A file that needs two areas renames on import:
  `import { copy as worldCopy } from './locales/world/index.js'`. The tools follow the import, so
  any local name works.
- Write the key as a literal. `copy(someVariable)` fails `tests/copy.test.js`, because nothing
  could check that the key exists.
- `copy()` costs a few microseconds. Do not call it in a per-frame loop for text that has not
  changed; the name lookups below are cached and may be called anywhere.

## Names: IDs versus what is shown

The strings in the source (`'Pikachu'`, `'Thunder Shock'`, `'Pallet Town'`, `'Bug Catcher
Ashby'`, `'SloppyMon Center'`, bag keys such as `balls`) are **IDs**. Saves, rules, models, music
cues and tests use them, and they never change. Many read like the English of the day they were
made, but **an ID is not a name**: what a player reads is whatever the names catalog says today,
and nothing may assume the two are equal. To show an ID, call its lookup from
`src/locales/names/index.js`:

| Lookup | Takes | Example |
| --- | --- | --- |
| `speciesName(id)` | species ID | `speciesName('Mr. Mime')` |
| `moveName(id)` | move ID (all 165) | `moveName('Thunder Shock')` |
| `itemName(id)` | bag key, key-item id or English ID | `itemName('balls')`, `itemName('lift-key')`, `itemName('Sloppy Ball')` |
| `typeName(id)` | type id | `typeName('electric')` → `Electric` |
| `statusName(id)`, `statusCode(id)` | status id | `sleep`, `SLP` |
| `temperamentName(id)` | field temperament | `temperamentName('Curious')` |
| `badgeName(id)`, `badgeShortName(id)` | badge ID | `Boulder Badge`, `Boulder` |
| `personName(id)` | anyone who stands in the world or heads a text box: `name` of a person, cast member or trainer. A SloppyMon standing in a room is labelled with its species ID and resolves to the species name. | `personName('Professor Oak')`, `personName('Bug Catcher Ashby')` |
| `trainerClassName(id)` | trainer class | `trainerClassName('Bug Catcher')` |
| `placeName(id)` | town, route, biome, building label, room label, site area | `placeName('Route 24 · Nugget Bridge')` |
| `term(key)` | catalog key in `terms` | `term('sloppymon')`, `term('ball')`, `term('dex')` |
| `displayName(id)` | a label that may be a name ID **or** text that is already copy | see below |

All lookups except `displayName` throw on an unknown ID. The ID → path maps are exported
(`SPECIES_KEYS`, `MOVE_KEYS`, `ITEM_KEYS`, `TYPE_KEYS`, `STATUS_KEYS`, `TEMPERAMENT_KEYS`,
`BADGE_KEYS`, `PERSON_KEYS`, `TRAINER_CLASS_KEYS`, `PLACE_KEYS`, and `NAME_KEYS` for all of
them); they come from `ids.json`. Nothing derives a key from an ID at run time.

Rules:

- **Convert an ID exactly once, where it is shown.** Functions that draw text (`ui.dialogue`,
  `ui.area`, `ui.toast`, a prompt) take display text; the caller converts. Never pass an already
  converted name through a lookup again: after a rename the result could be another ID.
- Data keeps IDs: `{ name: 'Old man', text: … }`. The speaker is shown with
  `personName(v.name)`.
- `displayName(id)` returns the catalog name when the string is a registered ID and the string
  itself otherwise. Use it only for values whose kind is not known: something read back from a
  save, a trainer registered at run time, the label lettered on a building, or one of the
  places marked `// names: mixed` in `src/main.js` and `src/setpieces.js` and the site titles
  of the Town Map in `src/ui/atlas.js` (sign labels, spot names and site names, which are IDs
  for some entries and plain text for others until their area task converts them). When a task turns such a label into copy, it
  replaces the `displayName` call with the exact lookup or with the copy itself.
- Keys are stable camelCase ASCII slugs made once from the English: `pikachu`, `mrMime`,
  `nidoranF`, `nidoranM`, `farfetchd`, `thunderShock`, `softBoiled`, `route24NuggetBridge`. A
  key never changes when the value does.

### Names inside names and sentences

Write a name inside another message as an i18next reference to the names catalog:

```json
"professorOak": "$t(names:terms.professor) $t(names:people.oak)",
"bugCatcherAshby": "$t(names:trainerClasses.bugCatcher) Ashby",
"palletTown": "$t(names:places.pallet) Town",
"fujiEscort": "$t(names:species.cubone)’s mother can rest now. Come down to my house with me."
```

- The form is exactly `$t(area:group.key)`. A reference to a missing key throws.
- Possessives and plurals are written around the reference: `$t(names:people.oak)’s`,
  `$t(names:terms.ball)s`.
- A name that is only known at run time is a value: `"sentOut": "{{trainer}} sent out
  {{species}}."`, filled with `personName(…)` and `speciesName(…)`.
- ALL CAPS and lower-case forms are made in code from the display name
  (`speciesName(id).toUpperCase()`, `typeName(t).toLowerCase()`). Where the game shows a fixed
  form that cannot be derived, the names catalog has an explicit entry beside the base one:
  `places.route1Sign` (`ROUTE 1`), `places.viridianForestSign`, `places.mtMoonSign`,
  `people.bugCatcherLower` (`Bug catcher`), `people.teamRocketGruntLower`,
  `statuses.<id>Code`, `badges.<short>` (the word on the Trainer Card), and the menu capitals
  `terms.monCaps` (`SLOPPYMON`), `terms.dexCaps` (`SLOPPYDEX`), `terms.ballCaps`
  (`SLOPPY BALL`) and `terms.monEtched` (the word as cut into signs). A name that a
  sentence letters in capitals has an entry of its own beside the base one, nested like any
  other: `moves.cutCaps` (`“Prune with CUT.”`), `people.oakCaps` and `places.palletTownCaps`
  (the parcel marked `OAK, PALLET TOWN`). Rename both forms together.
- A value must never contain `$t(`: i18next then stops resolving references in that message.

### The groups of `names`

`people` holds individuals (`oak`, `blue`, `brock`…), compound names built from them
(`professorOak`, `mrFuji`, `championBlue`, `jessieAndJames`) and the role labels of townspeople
(`oldMan`, `gymGuide`, `martClerk`; a role that is also a trainer class nests it:
`"lass": "$t(names:trainerClasses.lass)"`). `trainers` holds the banner of every named trainer,
class nested and first name literal, so one trainer is renamed in one place and a class in one
place. `places` holds town stems (`pallet`, `viridian`…, `silph`, `seafoam`), towns, routes,
landmarks, biome names, every building label and every room label. `terms` holds the vocabulary
with no ID in the rules: `sloppymon` (the brand, and the word for a creature), `ball`, `dex`, `monCenter`,
`mart`, `rocket`, `teamRocket`, `kanto`, `pc`, `hallOfFame`, `eliteFour`, `champion`,
`leader`, `gymLeader`, `gym`, `trainer`, `trainerCard`, `dayCare`, `badge`, `professor`,
`currency`, `hm`, `tm`, `storageSystem`, `gameBoy`, `league`, and the capital forms listed above.

## How to rename

Edit the value, never the key, in `src/locales/names/copy.en.json`, then run `bun run check`.
That is all: one name or all of them, longer or shorter, no test, snapshot or other file moves
(see "A rename breaks nothing" below).
A name is plain text of any length. It cannot contain `<`, `>`, a backtick, `{{` or `}}`
(the interface writes names into its markup and messages nest them); `&` and apostrophes are
fine. `tests/rename-proof.test.js` says so if one does.

- **A SloppyMon:** `species.pikachu`. Its ID stays `Pikachu` in saves and in the model lookup.
- **A character:** `people.oak` renames Oak wherever he is mentioned, including `Professor Oak`
  and `Oak’s Laboratory`. A named trainer: `trainers.bugCatcherAshby`. A class:
  `trainerClasses.bugCatcher` (all Bug Catchers at once).
- **An item:** `items.potion`. `Sloppy Ball` is `terms.ball` (the bag item nests it).
- **A move, a type, a badge:** `moves.thunderShock`, `types.electric`, `badges.boulder` (the
  badge's own word; `badges.boulderBadge` is the full name built from it).
- **A place:** the stem `places.pallet` renames `Pallet Town` and every sentence that nests it;
  `places.monTower` renames the tower and its seven floor labels.
- **The brand:** `terms.sloppymon` (title, tab title, credits, aria-labels, and the static page,
  whose words are filled in by the build). Two pictures spell it and are changed by hand: the
  title logo (`src/ui/brand-logo.js`) and the pixel wordmark of the loading screen (`LETTERS`
  and `WORD` in `src/boot-scene.js`).
  The same key is the word for a creature wherever a message nests it.

- **A name in capitals:** where a sentence letters a name in capitals it nests a `…Caps` entry
  (`people.oakCaps`, `places.palletTownCaps`, `moves.cutCaps`, `terms.monCaps`, `terms.dexCaps`,
  `terms.ballCaps`, `items.dollCaps`); rename it with its base entry.
- A composite name keeps its references (`"professorOak": "$t(names:terms.professor)
  $t(names:people.oak)"`), so renaming Oak renames Professor Oak. Rewriting a composite as plain
  text is allowed too; it then no longer follows its parts.

`bun tools/rename-drill.js --typed` lists every text that would still show an old name after a
rename because the name is typed out somewhere instead of being read from the catalog.

## A rename breaks nothing

Renaming is an edit of `src/locales/names/copy.en.json` and of nothing else. Three rules keep it so.

**The game computes with IDs and only shows names.** A displayed name (what a lookup returns) is
never compared, cut up (`split`, `slice`, its first word), measured in characters, searched,
sorted on or used as a key; upper and lower case, trimming and escaping are still showing.
Layout wraps or measures the drawn text, never counts letters. `bun tools/name-uses.js` lists
every place that breaks this (none), following a name through one `const` and through helpers
that hand it on; `tests/rename-proof.test.js` runs it.

**Tests and tools never spell a name.** An expectation reads each name through its lookup, or
builds the sentence with `copy()`:

```js
expect(lead(beat)).toBe(`${speciesName('Caterpie')} used ${moveName('Tackle')}.`);
expect(objective(game)).toContain(personName('Professor Oak'));
```

- IDs passed INTO the game stay literal (`createMonster('Pikachu', 5)`), and so do IDs read back
  from the rules or a save (`expect(state.party[0].species).toBe('Pikachu')`).
- Use the lookup of the entry the game really reads: `placeName('Pewter Gym')`, not
  `` `${placeName('Pewter')} Gym` ``. The second spells out how a composite is built today.
- A test that renames names ITSELF and expects English (`'Slate Arena'`) states every name its
  sentences contain: its own renames, the other names as plain values, and the composite names
  from `tests/composites.js` (`overrideCopy({ ...composites, ...renames })`).
- The browser checks under `tools/` do the same through `tools/qa-names.js`:
  ``await talk(said`Talk to ${personName('Professor Oak')}`)``.
- The dialogue inventory (`docs/dialogue/inventory.tsv`) is built with neutral names: a name is
  recorded as the catalog entry it comes from (`‹people.professorOak›`), so its rows and digests
  do not move on a rename, while any other change to a sentence still shows. Read a row in
  English with `AUDIT_NAMES=english bun tools/dialogue-audit.js show ID`.

**The drill proves it.**

```
bun tools/rename-drill.js            in memory: every plain value renamed; everything the game says
                                     (names, all messages, the menus, the dialogue inventory) must
                                     read as before once the names are put back
bun tools/rename-drill.js --flat     the same with composite names replaced too
bun tools/rename-drill.js --suite    renames 40 names in the working tree, runs the WHOLE suite,
                                     puts the file back byte for byte (--all: every plain value;
                                     --flat: every value)
```

The first two run with the suite (`tests/rename-proof.test.js`). A new name is a marker word
plus the old name backwards (`Zq24q uhcakiP`): another length, another number of words, so
anything that cuts a name up or counts its letters shows up as a text that cannot be put back.

## What is not copy

IDs, save keys and flags, localStorage keys, CSS classes and selectors, cue IDs, file names,
model, mesh and material names, shader source, console/debug/test-only messages, thrown error
text that is not shown to the player, the QA tools under `tools/`, and the docs.

## Guards

`tests/copy.test.js` (part of `bun test tests src`):

1. Missing key, missing nested name and missing value throw.
2. Every `copy('…')` key in `src` exists and is given exactly the values its message declares;
   every ID written in a lookup is registered; no message is unused.
3. Every name the rules and the world can produce (species, moves, badges, trainers, every
   person outdoors, every cast member and label of every floor of every building) resolves.
4. Rename canary: with one species, person, move, item, place, badge and the brand overridden in
   memory, the roster, the move list, the bag, the Trainer Card, the Sloppydex list, a battle line
   and a scripted line show the new names; IDs and `data-model` do not move; a save made before
   loads to the same state and is written back byte for byte apart from its version.
5. Inline-text lint (below): no new findings.

`tests/rename-proof.test.js`: the game never computes with a displayed name, and the in-memory
drill holds for every name (see "A rename breaks nothing"). `tests/no-old-name.test.js`: the old
franchise word is in no tracked file or path (docs/ID-MIGRATION.md).

### Inline-text lint

`bun tools/copy-lint.js` lists every string in `src/**/*.js` that looks like player-facing text
(rules `prose`, `markup`, `word`, `sink`; see the header of the tool). The findings that existed
when the catalogs were introduced are recorded per list in `docs/copy-lint-baseline-<a|b|c|d>.tsv`
(file, count, text; no line numbers, so moving code does not matter). The test fails on any
finding that is not in its list's baseline. As a list is converted its baseline shrinks:

```
bun tools/copy-lint.js --quiet            # counts per list; NEW … lines for anything not in a baseline
bun tools/copy-lint.js --baseline b       # rewrite the baseline of list b from the tree
bun tools/copy-lint.js --strict           # also fail on baseline entries that are no longer found
bun tools/copy-mentions.js                # per file: findings, how many mention a name or take a value
```

A string that is genuinely not copy goes in `docs/copy-lint-allow-<list>.tsv` with a reason
(`text`: one exact string; `decl`: everything inside a named declaration; `file`: a whole file).
Known limits: one lower-case word (`'owned'`) and lower-case fragments without a function word
(`'curved body length'`) are not reported unless written straight to the screen; look at the
expressions around a finding when converting it.

### Proof that wording did not change

- `bun tools/copy-digest.js` rebuilds the dialogue inventory and compares it with the one
  committed at `HEAD` (`--base <rev>` for another commit). Every delivered row (id, speaker,
  digest of the text) must be identical; rows that hash source code are listed as changed where
  the code was edited. The inventory reads `copy('…')` and the name lookups as the text they
  produce (`tools/copy-catalog.js`), with neutral names, so a converted line keeps its row as
  long as the `copy()` call stands where the literal stood, and a rename moves nothing. A base
  from before the inventory was neutral is compared in English:
  `AUDIT_NAMES=english bun tools/copy-digest.js --base <rev>`.
- After it says OK, refresh the lock that `tests/dialogue-audit.test.js` checks:
  `bun tools/dialogue-audit.js snapshot`, and commit `docs/dialogue/inventory.tsv`.
- `bun tools/copy-snapshot.js > before.txt` … `> after.txt` and `diff`: every message rendered
  as a player reads it. Moving or re-nesting a message must not change its line.
- `bun run copy:review > copy.csv`: all messages with placeholders and where each is used.

## Converting text (worked examples)

### A dialogue line

Before, in `src/lavender.js`:

```js
dialog('Mr. Fuji', 'Cubone’s mother can rest now. Come down to my house with me.', v.obj);
```

1. The speaker is a person ID shown above the box: `personName('Mr. Fuji')`.
2. Pick the catalog of the file's list (docs/copy-split.md): story. Group = the scene
   (`lavender`), key = what the line is (`fujiEscort`).
3. Write the sentence in `src/locales/story/copy.en.json`, replacing each name that is in the
   names catalog by its reference (find the path in `src/locales/names/ids.json`):

   ```json
   { "lavender": { "fujiEscort": "$t(names:species.cubone)’s mother can rest now. Come down to my house with me." } }
   ```
4. Put the call where the literal stood:

   ```js
   import { personName } from './locales/names/index.js';
   import { copy } from './locales/story/index.js';
   dialog(personName('Mr. Fuji'), copy('lavender.fujiEscort'), v.obj);
   ```

Text that sits in data is converted in place the same way, and stays a string for its readers:

```js
{ id: 'viridian-oldman', name: 'Old man', text: copy('viridian.oldMan') }   // name stays an ID
```

### A template string

Before, in `src/ui/fight.js`:

```js
say(`What will ${speciesName(m).toUpperCase()} do?`);
```

Each `${…}` becomes a named value; the code keeps computing it:

```json
{ "fight": { "whatWill": "What will {{species}} do?" } }
```

```js
say(copy('fight.whatWill', { species: speciesName(m).toUpperCase() }));
```

A clause chosen by a condition (`${ok ? 'joined your party' : 'was sent to your storage box'}`)
becomes two whole messages, one per outcome, not a sentence glued from fragments. HTML stays in
the code; only the text between the tags and the `aria-label`/`title` values move.

### Checklist for a converted file

1. `bun tools/copy-lint.js --quiet` shows fewer findings for the list and no `NEW` line.
2. `bun tools/copy-digest.js` says `OK: every delivered row is identical.`
3. `bun tools/dialogue-audit.js snapshot`, `bun tools/copy-lint.js --baseline <list>`.
4. `bun test tests src` and `bun tools/build.js`.
5. Commit the source file, the list's catalog file(s), the list's baseline and
   `docs/dialogue/inventory.tsv` with explicit paths.

Tests keep asserting the same sentences, with each name read through its lookup (see "A rename
breaks nothing"). Do not reword an expected sentence to make a test pass.

## Adding a name

Add the English to the right group of `src/locales/names/copy.en.json` (nest the names it is made
of) and its ID to the same group of `src/locales/names/ids.json` as `"The ID": "group.key"`.
Both files are shared by all tasks: add single lines, re-read the file just before editing and
commit at once. `tests/copy.test.js` checks that every ID maps to an entry that says something.
The ID is the stable string the rules use; choose it once and never change it, whatever the
entry is renamed to later.

## Other languages later

Add `copy.<locale>.json` beside each English file with the same groups, keys, placeholders and
references. Loading a second language, choosing it, plural rules, fonts and the save of the
choice are not built.
