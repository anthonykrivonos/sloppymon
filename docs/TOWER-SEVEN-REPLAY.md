# Deferred player-input verification — not performed during construction

After the separate foreground-rendering measurement is finished, use an isolated **throwaway copy and origin**. Do not use 4176/4177/4178, a player’s storage, a shared repository or any live release. This document describes future acceptance criteria; none is a screenshot, measured frame time, physical-phone pass or completed campaign.

## Reproduce the construction checks without a browser

```sh
bun install --offline --frozen-lockfile --ignore-scripts
bun test tests/tower-seven.test.js
bun tools/tower7-geometry.js
bun tools/dialogue-audit.js check
bun test
bun run build
```

`tools/tower7-geometry.js` builds the seven authored Three.js rooms in memory, fingerprints actual vertex positions and floods a 0.2 m grid of the production collision geometry. Its evidence is numerical: it tests walkable entrances, stairs and speech/inspection range but cannot judge what a camera or real thumb sees. `tools/tower7-03-examples.json` contains synthetic pre-upgrade packets created with the supplied Celadon 03 rules. They are not user saves. Ordinary-upper-Channeler samples explicitly register 03’s authored trainers for that edge case; their presence is not evidence such fights were normally reachable in 03.

## Later: focused and full route

From the built **new private copy** use an unused high loopback port, then stop the server after testing.

```sh
LAVENDER_PORT=49531 LAVENDER_EVIDENCE="$PWD/.playtest/tower-seven" bun tools/qa-lavender-server.js
```

- `http://127.0.0.1:49531/?tower7&merged` — focused desktop route. A registered level-65 Blastoise, a fainted Pidgey, a pre-owned Scope and 1F starting position are fixtures; **no** Tower victory or Flute is pre-awarded. After Continue the driver uses walking, the displayed interaction or battle controls, and ordinary saves/reloads. Independent stair directions are encoded in `tools/qa-tower-seven.js`, not read from the runtime’s stair list.
- `http://127.0.0.1:49531/?tower7&merged&touch` — same focused route with hit-tested touch controls at the intended phone viewport. No keyboard fallback. Emulation is not a physical device test.
- `http://127.0.0.1:49531/?merged` and `?merged&touch` — longer existing Celadon/Lavender regression. Starts near the outdoor notice with **no** Scope, runs the six upstairs links to try the blocked 6F stair, then earns the real Key and Scope in Celadon, returns through the new Tower and tests Fuji/road rewards. It is a staged midgame regression, not a fresh campaign.

Press **Run private route checks**. Copy each report before starting the next one (the default name is `browser-run.json`). The report records the built app hash. For acceptance, require the hash of the candidate that was actually played; do not reuse a previous package’s browser run.

## Independent manual route / required observations

1. Start outside the Tower. Before rescuing anyone, visit the Volunteer SloppyMon House. The volunteer speaks, Fuji is absent, and no Flute is awarded.
2. Enter the Tower at the south doormat. Record one player-camera view on each floor. Confirm both the legibility of the floor numeral/stair prompt and that the geometry/landmark changes; a UI label alone does not pass. Inspect at least one 1F mourner and the memorial. Take the **east** stair up, then immediately back to the same side on 1F.
3. Re-enter **2F**. Approach Blue or speak to him, win or deliberately lose and retry. Fresh battle: Fearow 25 first, Eevee 25 last. Correct middle pair for the two early results. No old lab credit, badge or Flute changes. Reload in the battle and again after the win; Blue must not fight twice. Continue **west**.
4. On **3F** cross a Channeler’s sight lane; fight using an actual move, talk again after victory, and leave/re-enter. Confirm no rematch or duplicate money and no fight through a solid headstone. Climb **east**. At **4F** compare the flower stands and warm gallery with 3F, then go back to 3F once using the same stair. Return to 4F and climb **west**.
5. On **5F**, compare party HP, status and move PP before, inside, and after stepping on the central pale tiles. Include a fainted partner. No Center registration, machine, healing receipt, fee, box change or item. Close the message, walk more inside, save/reload while still inside: no second entry effect. Leave/re-enter once, then climb **east**.
6. On **6F**, approach the **south** stair without a Scope in one run. It must remain blocked without a revealed/caught Marowak. An outdoor notice or Giovanni win without the separate office pickup is not possession. Return with the actual item. Check an uncapturable level-30 Marowak, flee once, retry, save/reload in the battle, win and use the stair. Repeat visits must not start another ghost.
7. On **7F**, approach along the aisle. A new fight starts with Meowth and continues with Arbok and Weezing (27); a saved old fight keeps its former order. Validate one encounter, both performers, no auto-gift, and no replay on Continue. After winning, speak to Fuji beyond the pair. Reload during that speech: he is still available. Finish the invitation, reload at home **without** a Flute, speak again, and receive one. Repeat and use the Flute from the Bag at an uncleared Snorlax; existing cleared roads must stay clear.
8. Stage the old ghost, old Rocket turn-zero and mid-fight, and old Hall/Flute test packets on the **private** origin. Verify room, footage, party, HP, PP, turn, remaining opponents and Hall partners on Continue. Backtrack out of each migrated floor; ensure no overlaps or camera traps. Test a second save/reload, doorway re-entry, loss/blackout and touch controls.

**Still outstanding:** all actual-input runs above, player-camera/phone legibility, approach thresholds under touch sprint, presentation/cue timing, performance and any physical-device or cartridge comparison. No release decision is implied by passing the construction tests.
