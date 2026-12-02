# Rocket Hideout: two playable spinner floors

**This is a reconstruction of the navigation decisions in English Game Boy Yellow, not a copy of its tiles.** The seven-floor Tower and Celadon’s win, item and Bag rules are unchanged. There is no puzzle-completion flag. The player must navigate the boards each time they use them; an item never appears because a ride finished.

## Source check

| Yellow fact | Evidence | What this edition does |
|---|---|---|
| B2F and B3F, not B1F or B4F, take over movement on specific arrow squares. Rides have ordered cardinal steps, can turn several times, and release steering when the sequence ends. | Yellow’s pinned [B2F spinner logic](https://github.com/pret/pokeyellow/blob/b452f2ab07185075140061c5084ab866d5e4a794/scripts/RocketHideoutB2F.asm), [B3F spinner logic](https://github.com/pret/pokeyellow/blob/b452f2ab07185075140061c5084ab866d5e4a794/scripts/RocketHideoutB3F.asm) and [visual facing changes](https://github.com/pret/pokeyellow/blob/b452f2ab07185075140061c5084ab866d5e4a794/engine/overworld/spinners.asm); [spin-tile mechanic, Generation I](https://bulbapedia.bulbagarden.net/wiki/Spin_tile). | A broad arrow starts a continuous ride through the room. A differently pointing arrow turns it; an octagonal, double-bar brake stops it. No fade or coordinate jump. Neutral track outside a ride can be walked. Step off and approach an arrow again to ride again. Every authored arrow ends at a brake, not a damaging wall. |
| B2F has two approaches on the north side (B1F and B3F) and access on the far side to the elevator and a different part of B1F. The larger maze supports item detours as well as through travel. You need not solve the B2F lift route before going down towards the key. | [Yellow B2F connections and original items](https://github.com/pret/pokeyellow/blob/b452f2ab07185075140061c5084ab866d5e4a794/data/maps/objects/RocketHideoutB2F.asm); [Pokéarth: Gen I Hideout, Yellow rows](https://www.serebii.net/pokearth/kanto/1st/rockethideout.shtml); [Psypoke walkthrough, shared floor routing](https://www.psypokes.com/rby/walkthrough.php?part=4). | North corridor joins the two stairways without a ride. Three rides are needed to reach the southeast lift from the north. Other choices return to the entry, lead to an inspection bay or freight bay, or take the back stair. The B2F chart and freight tag are original, **not Moon Stone, Nugget, TM07 or Super Potion rewards**. |
| B3F has an upper way back to B2F and a second, smaller spinner maze en route to the descending stair to B4F west. B3F is not an elevator stop. Optional original items include TM10 and Rare Candy. | [Yellow B3F connections/items](https://github.com/pret/pokeyellow/blob/b452f2ab07185075140061c5084ab866d5e4a794/data/maps/objects/RocketHideoutB3F.asm), [Yellow B3F movement](https://github.com/pret/pokeyellow/blob/b452f2ab07185075140061c5084ab866d5e4a794/scripts/RocketHideoutB3F.asm), and [Psypoke’s stair/propeller-pad route](https://www.psypokes.com/rby/walkthrough.php?part=4). | One entry choice sends the rider around a return circuit. Other branches reach a stores alcove, a transfer brake and then the south key-stair brake. The key is **not** on B3F. The original optional items/trainers are not added here. |
| B4F is divided: stairs reach the west key-keeper; the keyed elevator reaches the east pair and Giovanni. Lift Key and Silph Scope are separate floor pickups. The cab serves B1F, B2F and B4F. | [Yellow elevator stops and possession check](https://github.com/pret/pokeyellow/blob/b452f2ab07185075140061c5084ab866d5e4a794/scripts/RocketHideoutElevator.asm), [B4F actors and both item objects](https://github.com/pret/pokeyellow/blob/b452f2ab07185075140061c5084ab866d5e4a794/data/maps/objects/RocketHideoutB4F.asm), [B4F win/drop events](https://github.com/pret/pokeyellow/blob/b452f2ab07185075140061c5084ab866d5e4a794/scripts/RocketHideoutB4F.asm), [independent Yellow Rocket overview](https://www.serebii.net/yellow/teamrocket.shtml). | Both wings, fights, key check and one-time pickups remain owned by the existing Celadon rules. The north shortcut gets you to B3F, **not** straight to the lift. Some guides loosely call the lift a B3F stop or say to talk twice to drop the key. Neither replaces Yellow’s elevator table or the key-keeper’s end-of-battle branch. |
| The exit and different B1F stair/landing areas constrain access to the lift. Original B1F also has a door tied to a particular Rocket. | [Yellow B1F warps](https://github.com/pret/pokeyellow/blob/b452f2ab07185075140061c5084ab866d5e4a794/data/maps/objects/RocketHideoutB1F.asm) and [B1F door callback](https://github.com/pret/pokeyellow/blob/b452f2ab07185075140061c5084ab866d5e4a794/scripts/RocketHideoutB1F.asm). | The compact 3D B1F uses a **one-way walking exit** from the west landing to the main hall. The optional back stair and B1 lift share a return landing here. The existing three indoor actors are not recast; there is no invented key, fee or new guard win. This is **not** a reconstruction of that original B1 door or every room. |

Psypoke is used only for shared floor navigation, not its Red/Blue boss party or the exact key-drop trigger. Final decisions use the pinned Yellow event/warp records. Physical scale, number of plates, routes, stop coordinates, steel barriers, glyphs, signs and timing below are original. No ROM, tile graphics, movement streams, official script, sound effects or animation assets are included.

## Decision map — the authored 3D boards

The coordinate format is **column A–M, row 0–10**, counted from the northwest; north is up. `#` = collision bulkhead, `.` = normal passage, arrows = forced launch/turn, `O` = brake. Port labels are below each map. A dark directional plate has a large solid head and separate tail; a stop is an octagon around two bars. It does not rely on color alone. Only the actor rotates in standard mode. Reduced motion preserves the same speed, turns and stops but holds the actor’s facing. Neither mode rotates or shakes the camera with the rider.

```text
B2F: SORTING WORKS             B3F: RELAY WORKS
    ABCDEFGHIJKLM                  ABCDEFGHIJKLM
 0  #############               0  #############
 1  ########....#               1  #########...#
 2  ##O.....<...#               2  ##O>v...<O..#
 3  ##.#O...<O..#               3  ##.#.##>.^v##
 4  ##.>.>...^###               4  ##^<O##.##.##
 5  ##v##.#######               5  ####v##^..<##
 6  ##.##^#######               6  ####.#####.##
 7  #>>..O...<..#               7  ####>..>O>^##
 8  #.v.<v###...#               8  ####^###v####
 9  #^O>.>...O..#               9  ##..O...<####
10  #############              10  #############
```

| From | Choice and physical destination |
|---|---|
| B2F north | **L1** goes up to B1 main; **I1** goes down to B3F. **I2 west → C2** reaches the west brake. From the northern return area **I3 west → E3** reaches the inspection bay. |
| B2F west | Walk from C2 down to C4. **D4 east → J3** returns you north; **C5 south → F7** turns at the lower lane and reaches the relay. A wrong turn is recoverable without reloading. |
| B2F relay | **F6 north → J3** goes back; **F8 south → J9** reaches the lift brake. Optional **E8 west → C9** reaches freight; **B9 north → F7** returns, or **D9 east → J9** continues. From J9, normal floor leads to **L9 lift** or **L7 B1 west stair**. **J7 west → F7** starts the return. |
| B3F north | **L1** goes up to B2F. **K3 south → J2** demonstrates the return circuit; **I2 west → E4** turns south to the transfer brake. |
| B3F transfer | **D4 west → C2** visits the stores alcove; **D2 east → E4** returns. **E5 south → I7** carries you to the loading junction. |
| B3F loading | **J7 east → J2** sends you back around the circuit. **I8 south → E9** turns west to the key-stair brake. Walk west to **C9** to descend to the real B4F west storeroom. On returning from B4F, **E8 north → I7**, then **J7 east → J2**, takes you back toward B2F. |

## Control and save contract

- The continuous mover aligns from the actual entry point and checks collision along short segments through each neighboring cell. No input can steer, start a second ride, trigger a stair, start an encounter, or award anything during a ride. A menu can pause it; saving and closing remain usable. At a brake, a **new direction works immediately**. If you kept the same stick/key held through the stop, release and press again to walk that way. This keeps a held direction from silently picking the next branch.
- **Save/Continue at rest:** the exact valid local position and facing survive. **During a slide:** a manual save, autosave, pagehide or recovery save records the last player-controlled footing before the launch, not the destination or a point halfway past a gate. Continue explains the rewind, restores normal control, and does not replay or complete a ride. Reaching a brake replaces the checkpoint with the brake position. No solved-maze flag is inferred.
- The room layout tag is confined to the Game Corner’s B1F–B3F interiors. B1F positions still free remain where they were; new-solid overlaps use the appropriate safe side. Old B2F transit saves use the north entrance, an identifiable old B3 stair stays near that stair, and an identifiable old lift approach with lift/cab evidence maps to the new lift landing. Old B3F positions normally use the B2-side entrance; an old B4 stair approach with actual key-keeper/Key progress can keep its return landing. No change of room is inferred from inventory alone. Tagged positions are not migrated twice. Unknown later spinner layouts are protected as newer.
- The old cab’s current position and return floor, key-keeper/boss results, pending or collected floor items, and in-battle team remain valid. Returning from the cab to B2F now means its **real lift bank**. Other rooms—including the seven Tower floors and the Volunteer Pokémon House—have no spinner save translation. The broader v1 envelope, backups and stale-tab protection are retained. A prior build is not promised to read the new puzzle layout: validate on a new origin, never by downgrading an actual save.

See `HIDEOUT-SPINNER-REPLAY.md` for the deferred input checks. No game camera, physical phone, browser or cartridge was used to certify this construction.
