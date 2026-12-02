# Internal IDs without the old franchise word

Everything a player reads already comes from `src/locales/names/copy.en.json`. This change
finishes the job inside the code: no ID, catalog key, placeholder, identifier, file name, cue
symbol or stored string keeps the old word, and a save written before the change still loads.

**Notation.** In this file `◆` stands for the old four-letter stem (the letters p, o, k and e,
with or without the accent on the last one, in any case). `◆mon` is the old creature word,
`◆dex` the old register word. The stem itself is written nowhere in the repository except as
data of the external disassembly project (see "What may remain").

## Inventory at the start (commit 24a6323)

`git grep -n -i -E "<stem>" -- . ':!docs/dialogue/inventory.tsv'`: 838 lines in 126 files, plus
509 rows of the generated dialogue inventory. By kind:

| Kind | Where | About |
| --- | --- | --- |
| 1. Name IDs (strings in data, lookups, `ids.json`) | `src/towns.js`, `src/setpieces.js`, `src/lavender.js`, `src/interiors*`, `src/art/scenery/*`, `src/core/content.js`, `src/main.js`, tests, tools | 23 IDs, about 110 uses |
| 2. Catalog keys, `$t(names:…)` references, placeholders, one catalog file name | `src/locales/**`, `term('…')`, `copy('…')`, test overrides | 62 keys, about 420 uses |
| 3. Code identifiers, building and model keys, alias keys, cue symbols | `src/interiors/*`, `src/render/effects.js`, `src/scale.js`, `src/art/**`, `src/music/**`, `docs/yellow-*.tsv`, `tools/music-import.js` | 14 names, about 190 uses |
| 4. Stored strings | the `room` of a save standing in the Cinnabar lab; the text of a saved battle log | 2 |
| 5. Comments, docs, QA tools, test titles and fixtures | `docs/**`, `tools/**`, `tests/**`, READMEs under `src` | about 100 lines |
| Stays (see the allowlist) | the disassembly's URLs, files and symbols; the species Slowpoke; base64 data; the English words spoken, bespoke, poked | about 330 lines |

No `localStorage` key contains the word (`kanto.field.journey.v1`, its `.previous` copy,
`kanto.yellow.text-speed`, `kanto.yellow.exp-share`, the preferences record): no stored key is
renamed.

## Old → new

### 1. Name IDs

An ID is a stable string, not what is shown. The new strings happen to read like today's
English; nothing may rely on that.

| Old ID | New ID |
| --- | --- |
| `◆mon Center` | `SloppyMon Center` |
| `League ◆mon Center` | `League SloppyMon Center` |
| `◆ Mart` | `Sloppy Mart` |
| `◆mon Tower` | `SloppyMon Tower` |
| `◆mon Tower · 1F · Memorial hall` … `· 7F · Summit memorial` (7) | `SloppyMon Tower · 1F · Memorial hall` … |
| `Volunteer ◆mon House` | `Volunteer SloppyMon House` |
| `◆mon Mansion` | `SloppyMon Mansion` |
| `◆mon Lab` | `SloppyMon Lab` |
| `◆mon Fan Club` | `SloppyMon Fan Club` |
| `◆mon Day Care` | `SloppyMon Day Care` |
| `◆ Ball`, `◆ Flute`, `◆ Doll` | `Sloppy Ball`, `Sloppy Flute`, `Sloppy Doll` |
| `the ◆mon Center nurse` | `the SloppyMon Center nurse` |

`tests/shown.js` (the helper that turned an old ID into its English) is removed.

### 2. Catalog keys and placeholders

Rule: `◆mon` → `mon`, `◆dex` → `dex`, `◆` → dropped. The creature word and the brand were two
keys with the same English; they become one, `terms.sloppymon`.

| Old key | New key |
| --- | --- |
| `terms.◆mon` | `terms.sloppymon` (merged with the brand) |
| `terms.◆monCaps`, `terms.◆monEtched` | `terms.monCaps`, `terms.monEtched` |
| `terms.◆Ball`, `terms.◆BallCaps` | `terms.ball`, `terms.ballCaps` |
| `terms.◆dex`, `terms.◆dexCaps` | `terms.dex`, `terms.dexCaps` |
| `terms.◆monCenter`, `terms.◆Mart`, `terms.◆Dollars` | `terms.monCenter`, `terms.mart`, `terms.dollars` |
| `items.◆Ball`, `items.◆Flute`, `items.◆Doll`, `items.◆DollCaps` | `items.ball`, `items.flute`, `items.doll`, `items.dollCaps` |
| `people.the◆monCenterNurse` | `people.theMonCenterNurse` |
| `places.◆monCenter`, `places.league◆monCenter`, `places.◆Mart` | `places.monCenter`, `places.leagueMonCenter`, `places.mart` |
| `places.◆monTower` and its seven `…1fMemorialHall` … `…7fSummitMemorial` | `places.monTower`, `places.monTower1fMemorialHall` … |
| `places.volunteer◆monHouse`, `places.◆monMansion`, `places.◆monLab` | `places.volunteerMonHouse`, `places.monMansion`, `places.monLab` |
| `places.◆monFanClub`, `places.◆monDayCare` | `places.monFanClub`, `places.monDayCare` |
| world `places.◆Lab…` (17 messages) | `places.monLab…` |
| world `department.ground◆Dolls…` (3) | `department.groundDolls…` |
| world `towns.◆monLabKeeper`, `towns.vermilionSign◆monFanClub`, `towns.lavenderSign◆monTower` | `towns.monLabKeeper`, `towns.vermilionSignMonFanClub`, `towns.lavenderSignMonTower` |
| story `palletPlay.no◆monForWoods`, `expeditions.labNeeds◆dex` | `palletPlay.noMonForWoods`, `expeditions.labNeedsDex` |
| ui `roster.choose◆mon`, the value `{{◆mon}}` of `daycare.leaveThis` | `roster.chooseMon`, `{{mon}}` |
| the file `src/locales/ui/◆dex.en.json` | `src/locales/ui/dex.en.json` |

### 3. Identifiers, model keys, cue symbols

| Old | New |
| --- | --- |
| `◆ball` (re-export of the ball prop, 51 uses in `src/interiors/*`) | `captureBall`, its real name in `instruments.js` |
| `◆ball` (the thrown ball mesh, a local of `src/render/effects.js`) | `thrownBall` |
| `◆dexHeight` (`src/scale.js`) | `dexHeight` |
| `◆Lab` (room builder in `src/interiors/places.js`) | `monLab` |
| building id `◆mon-lab`, its look `◆monlab`, the cast key `post:◆mon-lab` | `mon-lab`, `monlab`, `post:mon-lab` |
| look aliases `◆center`, `◆mart`, `◆lab` (scenery), `◆mart`, `◆maniac` (people): nothing uses them | removed |
| shop aliases `◆ball`, `◆balls` (`buy()`), menu alias `◆dex` (`ui.open`) | `sloppyball`, `sloppyballs`, `sloppydex` |
| cue `MUSIC_◆CENTER` | `MUSIC_CENTER` |
| cue `MUSIC_◆MON_TOWER` | `MUSIC_TOWER` |
| cue `SFX_◆FLUTE` | `SFX_FLUTE` |

`tools/music-import.js` keeps the disassembly's own symbols as data and maps them to ours, so
`--check` still finds every song.

### 4. Stored strings and the save migration

- `src/core/state.js`: `VERSION` 1 → 2.
- `src/save-migration.js` holds the one table of old strings, built from parts. It maps, in a
  version 1 save: `room` and `centerReturn` equal to the old lab id; the same id inside
  `beaten` and `battle.opponentId`; the old words inside the lines of a saved battle log (text a
  player reads again when the fight resumes); and sets `version` to 2.
- It runs where a save is read: `deserialize` accepts version 1 through it, `decodeSave` applies
  it to the envelope, and `journeyStore.inspect` rewrites the primary slot and its backup copy in
  place when the result differs. It is idempotent: a version 2 save is returned as the same
  string. A save of a later version is not touched and is still refused.
- No storage key is renamed, because none contains the word.

### 5. The rest

Comments, docs, QA pages and test titles are reworded to SloppyMon / Sloppy Ball / Sloppydex.
Prose that named an external fan site by a name containing the stem names it by its address.

## What may remain (checked by `tests/no-old-name.test.js`)

1. Addresses of external pages (`https://…`), which cannot be renamed, and the repository slug
   of the public disassembly (`pret/<stem>yellow`).
2. File and symbol names of that disassembly where they are data: the importer's source table,
   the `label` fields and `source` line of `src/music/yellow/data.json`, the source-map column
   of `docs/yellow-area-cues.tsv`, the header symbols quoted in `docs/YELLOW-MUSIC.md`.
3. The species Slowpoke, its catalog key, model keys and row in the size fixtures.
4. Base64 data in which the four letters occur by chance.
5. The English words spoken, bespoke and poked.
6. The migration table, built from parts so that it does not match.
7. `README.md`, which another task is rewriting, until that lands.

## Order of work

One kind per commit, each with the suite green: catalog keys; name IDs; identifiers and model
keys; cue symbols; the save migration; docs, tools and tests; the scan test; the dialogue lock.
