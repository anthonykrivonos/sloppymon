# Release verification

## Reproduce

```sh
bun install --frozen-lockfile
bun run check
bun run qa:browser
```

Open `http://127.0.0.1:4174/`, select **Run playtest**, and keep that tab visible until it reports its result. Keyboard and pointer actions are sent to the actual game in a same-origin frame. The harness replaces only its dedicated QA save. The normal game runs on port 4173 and uses a different browser storage origin.

## Automated checks

The release passed **60 tests across nine files** and built the production bundle and single-file edition. Relevant coverage:

- `core-campaign.test.js` starts with a level-five Pikachu and uses the public controls of the battle simulation: win ordinary battles for experience, catch party members, switch, heal and shop. It beats the rival, eight gyms, Elite Four and Champion using repeatable random seeds, checks badge order and payouts, and serializes/reloads the game before every major fight. It does not modify team statistics, award itself items, or force battle results. This is a simulation playthrough, not an end-to-end recording of somebody walking the whole region.
- Core rules tests exercise turn order, PP, immunity, status, blackout, storage, one-time gifts, legendary outcomes, transformed Ditto saves, and broken/incompatible saves. The Kanto data tests cover all 151 species and generation-specific details such as Normal-type Bite, Gust and Karate Chop.
- Atlas and traversal tests flood-fill a one-metre grid against the **real** collision shapes and shoreline. Every mainland service is reachable on foot, crossing bridges does not require Surf, Cinnabar is separated by water, and every expedition can be reached once Surf is available.
- Expedition tests exercise fossil exclusivity, Cinnabar revival, Old Amber, the S.S. Anne / Cut chain, the Silph Scope and Lavender memorial, one-time rewards and legendary retries.
- Character-art tests instantiate all 151 species and the trainer cast, reject missing-model fallbacks, check finite grounded geometry, and verify that animations use independent joints without changing world transforms. Building and interior tests verify renderable geometry and door positions.

## Browser checks

The WebGL 2 browser playtest exercised these nine checkpoints in the production game:

1. Render the live 3D title, then start a new journey.
2. Find Pikachu and speak to Oak at the Pallet spawn.
3. **Walk** Route 1 using movement keys, enter the Viridian Mart, collect the parcel, and leave through its door mat.
4. Reject travel to an unvisited town; return to Pallet through the map and obtain the Pokédex.
5. Open the party, inspect Pikachu’s 3D model and register number, enter/exit photo mode, reload and continue.
6. Approach a visible wild Pokémon, enter battle, reload into that same fight and escape.
7. Catch a wild Pokémon through the battle UI, deposit it in the box, and withdraw it. A fixed random roll makes capture deterministic.
8. Start from an explicitly staged Pewter-door checkpoint, walk into the gym, fight both of Brock’s Pokémon, and collect the Boulder Badge. Trainer capture and flee controls stay disabled.
9. Start from an explicitly staged Mt. Moon checkpoint, pick the physical Helix Fossil, reload, travel to a previously visited Cinnabar, approach the revival machine, and restore Omanyte.

Additional manual browser checks: all five prologue shots and skip/return; continuing a mid-Onix battle; the single-file edition running without external resource requests; and a 390 × 844 viewport with a working touch joystick, no horizontal overflow, and a closable 3D specimen viewer. The pictures in `docs/` are game screenshots, not concept art.

**Limits:** this is one desktop browser/GPU environment and mobile viewport emulation. No claim is made about a physical phone, every browser or graphics driver, or a fixed frame rate. Browser-local saves are not cloud backups. This adaptation deliberately does not reproduce every original tile, trainer, puzzle or cartridge quirk.
