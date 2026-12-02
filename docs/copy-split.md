# Moving the remaining text: four disjoint lists

Phase 1 built the catalogs, the names catalog, the display lookups and the guards
(docs/LOCALIZATION.md). What remains is the inline English that `bun tools/copy-lint.js` reports:
**2,182 findings in 87 files**. They are split into four lists that can be worked at the same
time in the one working copy, because no two lists share a source file, a catalog file, a lint
baseline or an allowlist.

The owner of a file is decided by `tools/copy-lists.js` (first match wins); `listOf(file)` is what
the lint and the tests use.

| List | Source files | Writes to (and owns) | Files | Findings | Mention a name | Take a value |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| **A** town interiors | `src/interiors.js`, `src/interiors/**` except the files of B and C | `src/locales/world/interiors.en.json` | 19 | 623 | 153 | 5 |
| **B** outdoor world and story | `src/towns.js`, `src/atlas.js`, `src/world.js`, `src/expeditions.js`, `src/lavender.js`, `src/hideout.js`, `src/setpieces.js`, `src/trail-survey.js`, `src/story/**`, `src/cast/**`, `src/spinners/**`, and the Tower and Hideout rooms: `src/interiors/tower.js`, `tower-upper.js`, `tower-signs.js`, `hideout-wings.js`, `spinner-floor.js` | `src/locales/world/copy.en.json` (outdoors: towns, people, signs), `src/locales/story/copy.en.json` (scenes) | 17 | 666 | 337 | 24 |
| **C** rules, battle, gyms | `src/core/**`, `src/moves/**`, `src/turn.js`, `src/arena.js`, `src/encounter-scene.js`, `src/presentation/**`, `src/center/**`, and the gym, trainer and League rooms: `src/interiors/gym-*.js`, `gymkit.js`, `trainers.js`, `league.js`, `guardians.js`, `hall*.js` | `src/locales/battle/copy.en.json`, `src/locales/story/quests.en.json` (quest, gift, objective and service text of `src/core`), `src/locales/world/gyms.en.json` (gym rooms and trainer lines) | 24 | 398 | 142 | 64 |
| **D** interface and system | everything else under `src/`: `src/ui/**`, `src/interface.js`, `src/main.js`, `src/specimen.js`, `src/fieldbook.js`, `src/navigation.js`, `src/music/**`, `src/art/**`, `src/render/**`, `src/opening.js`, …, and `index.html` | `src/locales/ui/copy.en.json`, `src/locales/system/copy.en.json` | 27 | 495 | 126 | 60 |

“Findings” are lint findings (one per string, or per text node of an HTML template). “Mention a
name” are findings whose text contains a name that is in the names catalog and must therefore be
written with `$t(names:…)`. “Take a value” are template strings with `${…}`, which become
`{{value}}` messages. Two findings hide more than one message each: `src/ui/register.js` (list
D) is one template with 151 Pokédex entries and their categories, and `src/moves/scores.js`
(list C) is the 165 animation scores, already allowlisted because they are never shown in the
game.

The split differs from the first proposal in two ways, both to even the lists out: the gym,
trainer and League rooms went from A to C (their text is trainer lines, and C was a third of the
size of A), and the Tower and Hideout rooms went from A to B (B already owns their story code in
`src/story/tower-plan.js`, `src/lavender.js` and `src/hideout.js`).

## Each list also owns

| List | Lint baseline | Allowlist |
| --- | --- | --- |
| A | `docs/copy-lint-baseline-a.tsv` | `docs/copy-lint-allow-a.tsv` |
| B | `docs/copy-lint-baseline-b.tsv` | `docs/copy-lint-allow-b.tsv` |
| C | `docs/copy-lint-baseline-c.tsv` | `docs/copy-lint-allow-c.tsv` |
| D | `docs/copy-lint-baseline-d.tsv` | `docs/copy-lint-allow-d.tsv` |

Rewrite only your own baseline: `bun tools/copy-lint.js --baseline <letter>`. The goal of each
list is an empty baseline (header line only).

## Shared files and how to touch them

- `src/locales/names/copy.en.json` and `src/locales/names/ids.json`: the names are complete for
  everything the rules and the world produce today (tested). When a sentence needs a name that
  is not there (an item mentioned only in dialogue, a new term), add one line to the right
  group; re-read the file just before the edit, use a single-line replacement, never rewrite the
  file, and commit it at once.
- `src/locales/<area>/index.js`: only to register a new catalog file of your own; same care.
- `docs/dialogue/inventory.tsv`: regenerated, never edited (`bun tools/dialogue-audit.js
  snapshot`). It reflects the whole tree, so the last task to commit refreshes it; run
  `bun tools/copy-digest.js` first and commit only when it says OK.
- `docs/copy-lint-report.tsv` is the phase 1 report (file, line, rule, text); do not re-commit it
  from a list. `bun tools/copy-lint.js --report` rewrites it locally when you want line numbers.
- `tests/copy.test.js`, `tools/copy-*.js`, `src/locales/messages.js`, `src/locales/catalogs.js`,
  `src/locales/names/index.js`: phase 1 infrastructure; report a needed change instead of making
  it in parallel.
- A test file that asserts English keeps its expectation. If a test of another list fails while
  that list is mid-edit, re-run once, then report.

## Name displays that phase 1 did not route

These files belonged to another task while phase 1 ran, so the bare names they show still come
from IDs. Lists C and D route them when they take the files over:

| File | What is shown | Lookup to use |
| --- | --- | --- |
| `src/presentation/battle-slate.js` | `name: species` and the `partner` line of the entry slate | `speciesName` |
| `src/presentation/battle-slate.js` | `name = bout.trainer` (trainer banner) | `displayName` (the value comes from the battle state) |
| `src/presentation/battle-slate.js` | `BIOMES[bout.biome]?.name`, `${gym.city} Gym`, `'Indigo League'` as the location | `placeName` (`placeName(gym.city + ' Gym')` is registered for all eight gyms) |
| `src/presentation/evolution-view.js` | `${from} → ${to}` and the species in the measure note | `speciesName` |
| `src/center/visit.js` | `const title = 'Pokémon Center'` (the name above the Center's text) | `placeName('Pokémon Center')` |
| `src/opening.js` | the speakers `'Professor Oak'` and `'Wild Pikachu'` of the opening cues; `SloppyMon` in the aria-label and the header band | `personName`, a ui message that nests `species.pikachu`, `term('sloppymon')` |

`main.js` already passes the battle-entry slate a display name for `location`.

## Labels that are still mixed

Five kinds of label are a name ID for some entries and plain text for others, and are shown
through the lenient `displayName` until their list converts them (search for `names: mixed`):
sign labels (`src/towns.js` data; shown in `src/main.js` and painted in `src/setpieces.js`), spot
names of rooms (`r.use(…, 'Bookcase', …)`; shown in `src/main.js` `talk`), expedition site names
and speakers (`src/expeditions.js`; shown in `src/main.js` and on the Town Map in
`src/ui/atlas.js`). When A and B turn the non-name labels into copy, the entries that are names
stay IDs, and D replaces `displayName` at those call sites by the exact lookup or by the copy.
Agree the shape of the data with D before changing what `v.name`, `v.label` or `r.speaker` hold.

## Per file

### List A

| File | Findings | Mention a name | Take a value |
| --- | ---: | ---: | ---: |
| `src/interiors/places.js` | 111 | 25 | 0 |
| `src/interiors/cottages.js` | 82 | 26 | 0 |
| `src/interiors/shops.js` | 63 | 13 | 0 |
| `src/interiors/houses.js` | 53 | 11 | 0 |
| `src/interiors/department.js` | 51 | 10 | 0 |
| `src/interiors/silph.js` | 41 | 6 | 0 |
| `src/interiors/museum.js` | 38 | 10 | 0 |
| `src/interiors/mansion.js` | 37 | 6 | 0 |
| `src/interiors/people.js` | 29 | 15 | 0 |
| `src/interiors/lab.js` | 21 | 8 | 0 |
| `src/interiors/safari.js` | 20 | 3 | 0 |
| `src/interiors/center.js` | 17 | 7 | 0 |
| `src/interiors/upstairs.js` | 15 | 5 | 0 |
| `src/interiors/homes.js` | 13 | 2 | 0 |
| `src/interiors/mart.js` | 12 | 3 | 0 |
| `src/interiors/cerulean-cave.js` | 9 | 2 | 0 |
| `src/interiors/route-services.js` | 7 | 1 | 5 |
| `src/interiors/instruments.js` | 2 | 0 | 0 |
| `src/interiors/kit.js` | 2 | 0 | 0 |
| **19 files** | **623** | **153** | **5** |

### List B

| File | Findings | Mention a name | Take a value |
| --- | ---: | ---: | ---: |
| `src/towns.js` | 312 | 198 | 1 |
| `src/expeditions.js` | 112 | 71 | 19 |
| `src/story/tower-plan.js` | 33 | 0 | 0 |
| `src/atlas.js` | 30 | 14 | 0 |
| `src/interiors/tower.js` | 23 | 5 | 0 |
| `src/interiors/spinner-floor.js` | 22 | 0 | 0 |
| `src/story/pallet-play.js` | 22 | 13 | 1 |
| `src/hideout.js` | 21 | 8 | 0 |
| `src/lavender.js` | 19 | 9 | 0 |
| `src/interiors/hideout-wings.js` | 18 | 3 | 0 |
| `src/interiors/tower-upper.js` | 17 | 1 | 2 |
| `src/spinners/board.js` | 11 | 0 | 0 |
| `src/trail-survey.js` | 10 | 4 | 0 |
| `src/story/pallet.js` | 8 | 8 | 1 |
| `src/cast/wardrobe.js` | 3 | 0 | 0 |
| `src/setpieces.js` | 3 | 2 | 0 |
| `src/story/pallet-lab.js` | 2 | 1 | 0 |
| **17 files** | **666** | **337** | **24** |

### List C

| File | Findings | Mention a name | Take a value |
| --- | ---: | ---: | ---: |
| `src/interiors/trainers.js` | 74 | 31 | 0 |
| `src/core/battle.js` | 59 | 16 | 24 |
| `src/core/game.js` | 55 | 34 | 20 |
| `src/interiors/gym-cinnabar.js` | 23 | 7 | 0 |
| `src/core/state.js` | 22 | 6 | 8 |
| `src/interiors/league.js` | 16 | 5 | 0 |
| `src/interiors/gym-vermilion.js` | 14 | 2 | 0 |
| `src/interiors/gym-viridian.js` | 14 | 5 | 0 |
| `src/core/content.js` | 13 | 6 | 0 |
| `src/core/daycare.js` | 12 | 3 | 3 |
| `src/interiors/guardians.js` | 12 | 0 | 0 |
| `src/core/hideout.js` | 11 | 6 | 0 |
| `src/interiors/gym-fuchsia.js` | 11 | 2 | 0 |
| `src/center/visit.js` | 9 | 0 | 1 |
| `src/presentation/battle-slate.js` | 9 | 3 | 0 |
| `src/interiors/gym-celadon.js` | 8 | 3 | 0 |
| `src/interiors/gym-cerulean.js` | 8 | 3 | 0 |
| `src/interiors/gym-pewter.js` | 8 | 4 | 0 |
| `src/presentation/evolution-view.js` | 7 | 2 | 4 |
| `src/interiors/gym-saffron.js` | 4 | 2 | 0 |
| `src/presentation/battle-entry.js` | 3 | 1 | 0 |
| `src/turn.js` | 3 | 1 | 2 |
| `src/core/save.js` | 2 | 0 | 2 |
| `src/interiors/gymkit.js` | 1 | 0 | 0 |
| **24 files** | **398** | **142** | **64** |

### List D

| File | Findings | Mention a name | Take a value |
| --- | ---: | ---: | ---: |
| `src/ui/roster.js` | 86 | 21 | 15 |
| `src/ui/pages.js` | 81 | 12 | 10 |
| `src/main.js` | 55 | 16 | 12 |
| `src/interface.js` | 44 | 9 | 1 |
| `src/ui/control-hints.js` | 31 | 4 | 0 |
| `src/ui/fight.js` | 29 | 7 | 4 |
| `src/fieldbook.js` | 28 | 21 | 1 |
| `src/specimen.js` | 22 | 6 | 1 |
| `src/ui/daycare.js` | 20 | 1 | 10 |
| `src/music/local-pack.js` | 18 | 0 | 0 |
| `src/ui/atlas.js` | 14 | 1 | 1 |
| `src/ui/trail-notebook.js` | 14 | 6 | 1 |
| `src/opening.js` | 12 | 9 | 0 |
| `src/ui/hall-record.js` | 10 | 1 | 3 |
| `src/art/relics.js` | 5 | 0 | 0 |
| `src/navigation.js` | 4 | 2 | 0 |
| `src/ui/handheld.js` | 4 | 0 | 1 |
| `src/ui/marks.js` | 4 | 1 | 0 |
| `src/art/actors/hero/groom.js` | 3 | 3 | 0 |
| `src/art/scenery/quarters.js` | 2 | 0 | 0 |
| `src/render/lodge-detail.js` | 2 | 2 | 0 |
| `src/render/range-relief.js` | 2 | 2 | 0 |
| `src/art/scenery/houses.js` | 1 | 0 | 0 |
| `src/art/scenery/lettering.js` | 1 | 0 | 0 |
| `src/landscape.js` | 1 | 1 | 0 |
| `src/render/field-batches.js` | 1 | 0 | 0 |
| `src/ui/register.js` | 1 | 1 | 0 |
| **27 files** | **495** | **126** | **60** |

`index.html` (list D) is not scanned by the lint: its `<title>`, description, canvas aria-label,
boot line and `<noscript>` text are five more strings. The tab title is already set from
`term('sloppymon')` when the game starts.
