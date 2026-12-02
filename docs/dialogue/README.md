# Dialogue audit: what this candidate actually says

**Not a Game Boy script match.** This is a reproducible editorial inventory of a private copy of `kanto-integrated-06/verified/Kanto-source.zip` (SHA-256 `7839b2a2d450ad14635b87b89db03ba0696968bf9fe989d72411b5d8339e10df`), after three small NPC-copy corrections. The names in the `speaker` column are **candidate** display labels/roles, not assertions about the original. No original script, ROM, translation, or reference-derived text hashes are included. [Yellow-specific fact checks and handoff](YELLOW-FACTS.md) • [Inventory](inventory.tsv).

## Open and reproduce it

From the project root, install development dependencies (Acorn is the offline JavaScript parser for this tool; it is not imported by the game):

```sh
bun install --frozen-lockfile
bun tools/dialogue-audit.js check
bun tools/dialogue-audit.js stats
bun tools/dialogue-audit.js show field/mr-fuji/tower-quiet/result
bun test tests/dialogue-audit.test.js
```

`list` emits a UTF-8, tab-separated inventory. Filter its `id`, `kind` or `speaker` column, or open it in a spreadsheet. `show ID` reads the **candidate** body or source expression for a single row. For example, compare `result/rocket/report`, `lavender/home-fuji/first` and `lavender/home-fuji/repeat`: only the first home conversation delivers the gift. The retired outdoor result is a guard, not a delivered line.

The seven columns are **ID, editorial kind, form, speaker, context/trigger, source, SHA-256**. Literal locations are `file:line` where found; if a body occurs more than once, all matching candidate literal locations are listed. `file#symbol` is a producing function/table, not an inferred line number. `emit/…` points at the actual source expression. IDs generally use a placed character/room/quest key rather than its line number. Unnamed duplicates on a floor are distinguished by `~2`, etc., and coordinates. The `emit/` suffix is a per-function call ordinal (Y/N for conditional branches); remap when code moves across calls. Source line movement alone does not invalidate the lock.

## Combined candidate

The seven-floor Tower expansion adds the 2F rival binding, actual 5F healing message, 3F–6F challenges and 7F summit bindings. The exact current count is reported by `bun tools/dialogue-audit.js stats`. The historical Celadon 03 lock had **2,504** authored/system/source rows, not authenticated original lines. The guarded switch, locked lift and two pickup receipts are separate; the Scope pickup is a system receipt, not Giovanni dialogue. It distinguishes summit escort, volunteer and first/repeat home donor from overridden room fallbacks. The live two-beat grass intervention is also independently previewable. Blue and Oak speak in the playable lab; silent James has a casting binding, not invented dialogue. The ten Center counters open the consent/treatment panel instead of speaking the core restore payload. Eight UI status variants are inventoried as system lines. `bun tools/dialogue-audit.js stats` is authoritative for this build.

## Coverage on the earlier dialogue-only baseline

**154 outdoor people/SloppyMon**, **62 interactable outdoor signs**, **72 buildings plus the expedition cave**, **94 floors**, **168 secondary room cast placements**, **375 room spots** (readable props **and** actions), **15 field sites**, and **5 optional prologue cues**. These are candidate world counts, not cartridge NPC or text-box counts. The **2,399 inventory rows** overlap intentionally: authoring sites, delivered utterances, post-win variants, repeated placements of shared services, and controlled state samples are different evidence. They are not 2,399 original lines; **zero** have been authenticated against a supplied original text corpus.

| ID family | How it is obtained | What it establishes |
|---|---|---|
| `opening/` | Parse the actual ordered location/speaker/body triples in `src/opening.js`; do not boot the UI | Exactly which five captions belong to Oak, Blue or the fan narrator in this candidate |
| `out/`, `sign/` | Walk the merged atlas, not just `towns.js`: town people, `wayfarers`, additional `npc()` calls, trainer challenge/rematch, literal signs, town lore and the actual `main.talk` sign fallbacks | Named field placement, local trigger and branch; species observations are not human speech |
| `room/` | Manifest of every explicit `interiorFor(building, floor)` including the postgame cave; visit host, address-specific Center/Mart guests, cast, roster, text-bearing props, storage terminals and stairs | Speaker captions, props by floor, and whether an object speaks, opens a panel or travels. Shared builder text is counted once per placement |
| `service/`, `counter/` | `INTERACTION_IDS` × selected states (including gift refusals/repeats, full party, prior badges, parcel and League progression); actual `sourceName` caption bindings; shop and Day Care first-person panel prompts | A panel payload is **not** treated as spoken text. `Battle narrator` means a system announcement, not the opponent speaking it |
| `field/`, `site/`, `legend/` | For each field site, `querySite` + `useSite` on independent states; follow `interact` for assembled shrine battle text; record signs/hints/intro fragments | Visible prompt vs hidden guard, narrator vs donor, onetime/repeat states, location and competing triggers |
| `result/`, `emit/core/battle/…`, `emit/core/state/…`, `emit/ui/fight/…`, `emit/turn/…` | Inventory the message and report producers and condition arms. Run controlled final hits, catch/run and a blackout through `battleAction` and `script` | Ordered battle events vs the joined actual end report for the rival, Rocket, first badge, Elite Four, Champion, blackout, catch and escape. Combat text is system narration, even where it mentions a trainer |
| `direct/`, `buddy/`, `survey/`, `journal/`, `dex/`, `bag/`, `objective/` | Partner inspections, Oak’s notebook system, field journal, all 151 candidate-written Sloppydex observations, inventory descriptions and gym hints | Companion actions are usually described **about** Pikachu; the new wildlife notebook and its Oak sign-off are not cartridge dialogue |
| `emit/`, `binding/` | Parse every non-test JS/MJS source in `src/`, and obvious text-bearing JSON objects. Recognize `say`/`dialog`/`message`/`lines.push`/room-authoring and visual-lettering surfaces; fingerprint important routers, registration loops and selected panel builders | Detect changed/added sources, including newly declared data before a placement exists. A `source` or visual lettering row is not a delivered utterance |

`kind=narrative` means story/NPC/prop material **in the candidate**; it does not mean canonical. `system` includes generated reports, controls, counters, routing and status. `fan` identifies deliberately added features/editorial output, including the fieldwork and perches, observational buddy prose, expanded Sloppydex notes, and optional prologue narration. A familiar character can appear in all three; public fact checks below separate premise from wording. Additional ambient lines in `narrative` are unverified, not grandfathered in as Yellow text.

**Forms:** `line` = concrete candidate body; `sample` = concrete body for the stated fixture; `source` = JS/JSON expression, **not** evaluated as an original line; `fragment` = part of a composed message; `prompt` = interaction label; `binding` = route/action/implementation; `panel` = payload replaced with a menu; `transition` = enters a room; `guard` = API call with a hidden interaction; `indirect` = no *direct* host for the core ID (may be called through an expedition or Oak); `dormant` = text superseded/unreachable via the traced branch. Only `line` and `sample` are eligible for the mapped comparison below.

**A real trap in the baseline:** startup registers `trainersIn(b)` with the default first floor. Sixteen upper-floor trainers retain an authored `after` line but have their team stripped by `interiorFor` because they were not registered. Their introduction is ordinary speech, not a challenge; their `after` rows are marked `dormant`. A seventeenth dormant row is Mewtwo’s fallback observation, superseded by its encounter handler. Registering all floors *in the audit* would produce the wrong inventory. This patch does not change game rules.

## Review gate for changes

`check` compares IDs, body/source digests, kind, form, speaker, trigger context and source file with `inventory.tsv`. It exits nonzero on additions, removals or edits. A new NPC or readable prop in an existing map is picked up without changing an allowlist. The ordinary test suite includes this gate. To update, run `list` to a local comparison file, inspect the differences and `show ID`, review the story facts for the new trigger, then explicitly run `bun tools/dialogue-audit.js snapshot`. A refreshed snapshot is a **review baseline, never a certificate of fidelity**.

The scanner is not a proof of completeness for arbitrary new renderers, audio, art-only labels, unmounted HTML, new table shapes or all input combinations. It covers interactive signs/props; decorative mesh lettering at known sinks is marked separately, not transcribed from pixels. Buttons, numeric plates, keyboard hints, CSS and unrelated UI chrome are not a full localization catalog. If scene integrations change `cuts`, speaker maps, main dispatch, registration sweeps, or introduce another output path, adapt the source adapter and fixtures, inspect the results and only then refresh the lock. Do not simply suppress the gate or declare the old baseline valid.

## Compare a privately authorized reference, locally

Only if the reference owner permits the comparison, provide a UTF-8 JSON file **outside the project**. Keep it out of archives and version control. No tool in this patch obtains the original text. Example schema below uses **invented negative-test data**, not a quotation or translation; it should disagree with this candidate.

```json
{
  "schema": "kanto.dialogue.subset.v1",
  "edition": "GB-YELLOW-EN",
  "entries": [
    { "candidateId": "opening/01", "speaker": "Example guide", "text": "A paper lantern floated past the quay." },
    { "candidateId": null, "speaker": "Example witness", "text": "An unmapped test event." }
  ]
}
```

```sh
bun tools/dialogue-audit.js compare /outside/the/project/authorized.json
```

A human must align original events to candidate IDs and choose a reproducible name/party/flag substitution for each dynamic sample. `speaker` is a supplied attribution label, not a license to remove inline speaker text. `candidateId: null` records an original event with no mapped candidate counterpart. Submit each candidate ID at most once. Multiple distinct reference events collapsed into one candidate box require explicit mapping work; do not merge text to make the test pass.

The check reads the live candidate, compares decoded strings exactly (including punctuation, capitalization, apostrophes, spacing, line breaks and speaker), and emits **only** status/ID and counts, not reference text or reference-derived hashes. No fuzzy/normalized match, networking or caching. Exit 0 = **all submitted entries match, and only those entries**; 1 = mismatch/unmapped/non-delivered row; 2 = bad input/tool error. The separate `untestedEligible` and `notConcrete` counts must not be converted into successes. The original event set could itself be incomplete. Comparison is pre-layout: `splitSpeech` collapses whitespace and uses 145/250-character responsive pages; no GB text-control stream, timing or pixel layout is being compared.

A complete fidelity claim requires the correct authorized English edition and revision, complete independent event coverage (including original-only material), branch/variable and page-control mappings, runtime tests, and distinct permission for any redistribution. Public walkthroughs establish story facts, not those rights or line strings.
