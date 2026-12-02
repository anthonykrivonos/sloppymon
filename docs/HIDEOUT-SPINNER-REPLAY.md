# Spinner replay — reserved for the later input-testing phase

**Not run during construction.** Use a throwaway build and an unused loopback origin, after the other foreground QA is finished. Never open 4176/4177/4178 or copy a real player save. The player driver uses the existing menu, keyboard or hit-tested touch controls. It does not import the spinner solver or set coordinates during play. The documented CPU rule traversal is a separate kind of evidence.

## Without a screen, now

```sh
bun install --offline --frozen-lockfile --ignore-scripts
bun test tests/hideout-spinners.test.js
bun tools/spinner-audit.js
bun tools/spinner-rule-journey.js
bun tools/dialogue-audit.js check
bun test
bun run build
```

`spinner-audit.js` reports all arrow paths, physical collision samples, shortest forced rides to each actual prompt, a return audit for ordinary/diagonal steering, and steady-camera glyph projection. `spinner-rule-journey.js` uses seeded local fixtures, ordinary game rules, the movement engine, and real room geometry (no DOM or GPU). It earns one Lift Key and one Silph Scope, then checks that the Scope identifies Marowak, in standard and reduced motion; this is **not** a browser playthrough.

## Later, once foreground QA is free

```sh
LAVENDER_PORT=49539 LAVENDER_EVIDENCE="$PWD/.playtest/spinner-check" bun tools/qa-lavender-server.js
```

Use **Run private route checks**. Preserve each `browser-run.json` and its actual built app hash before running the next mode; stop the server afterward. These URLs are instructions, not active services:

- `http://127.0.0.1:49539/?spinners&motion=normal` — focused route, rotating trainer.
- `http://127.0.0.1:49539/?spinners&touch` — same geometry, fixed-facing reduced motion, visible touch controls. Use a phone-sized viewport. Also try physical hardware before claiming phone signoff.
- `http://127.0.0.1:49539/?merged&touch` — longer Celadon + seven-floor Tower regression; here the guard, switch, west key-keeper, Lift Key pickup, lift, duo, Giovanni and Scope pickup must actually be earned. It is a staged midgame regression, not a new campaign.

**Focused route:** it starts on B2F with the guard and switch already cleared, but no Lift Key, Scope or boss win. Take I2 to C2; deliberately return through D4. Re-enter I2, pause and save in flight; Continue should put you *before* I2, not at C2. Ride it again; use C5 then F8, walk off J9 to L9. No key: the cab refuses B4F and allows exit to B2F even after Continue. Return via J7 and F6. Use the northern stairs to B3F, deliberately ride K3 back to J2, then use I2, the optional stores turn and return, E5 and I8. Walk to C9 and confirm the unclaimed B4F west room. Return to B2F without a warp or an item award. Letters and rows refer to the **new** coordinate map in `HIDEOUT-SPINNERS.md`.

**Manual checks not replaced by the scripted run:** hold forward throughout a ride (no steering, no repeated automatic launch); at the brake choose a different direction immediately, then release/re-press to take the same direction. Exercise repeated interact presses, opening/closing the pause menu, normal↔reduced mid-ride, blur/visibility loss, and the B1 one-way exit. Walk a B2F freight detour and return from the B1 west stair. Save on a brake and in transit; check current AND previous storage after Continue. On phone check arrowheads, stop rings, stair/elevator prompts, avatar/partner occlusion and camera comfort from the actual view. Inspect the two B4F drops before/after pickup, reload midway through Giovanni, and recheck Fuji’s one home-only Flute and cleared Snorlax roads in the longer route. Do not call logic, static geometry or a camera projection a substitute for these observations.
