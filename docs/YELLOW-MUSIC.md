# Which song plays where

SloppyMon plays the original Yellow soundtrack, every song bent a little for parody. How the
songs are imported and played, and what is bent in each, is in [MUSIC.md](MUSIC.md). This file is
about selection only: which cue the game asks for, where and when.

- Cue IDs (`MUSIC_PALLET_TOWN`, `SFX_GET_KEY_ITEM`, …) are the symbol names of the public
  disassembly of the game, at the commit pinned in `tools/music-import.js`. They are internal IDs
  and never shown to a player.
- [All 141 area and floor assignments, each with its source row](yellow-area-cues.tsv): 11 town
  exteriors, 25 numbered routes, 6 named corridors, 97 ordinary building floors and 2 Cerulean
  Cave floors. Inferred analogues are flagged there.
- [All cue IDs and their aliases](yellow-cue-ids.tsv).
- The selection lives in `src/music/cues.js` (place, floor, surfboard, opponent and event to cue
  ID) and is tested in `tests/yellow-music.test.js`. `src/music/player.js` plays one bed and one
  fanfare. `window.kantoDiagnostics().music` reports the selected bed, the fanfare, the audio
  context and the last 32 changes; `tools/qa-music.html` (served at `/music` by
  `bun tools/qa-server.js`) replays the cases below in the real game.

## Places

Source: the map song table of the reference (`data/maps/songs.asm`). Prefix each name with
`MUSIC_`.

| Where | Bed | Note |
| --- | --- | --- |
| Pallet; Viridian, Pewter, Saffron; Cerulean, Fuchsia | `PALLET_TOWN`; `CITIES1`; `CITIES2` | A shared song does not restart when the town changes. |
| Vermilion; Lavender; Celadon; Cinnabar; Indigo Plateau | `VERMILION`; `LAVENDER`; `CELADON`; `CINNABAR`; `INDIGO_PLATEAU` | |
| Routes 1 and 2; 24 and 25 | `ROUTES1`; `ROUTES2` | |
| Routes 3 to 10 and 16 to 22; 11 to 15; 23 | `ROUTES3`; `ROUTES4`; `INDIGO_PLATEAU` | Dry Route 20 is not a cave. |
| Forest; Mt. Moon, Rock Tunnel, Victory Road; Power Plant, Cerulean Cave, the Hideout | `DUNGEON2`; `DUNGEON3`; `DUNGEON1` | The open-air passes of this game stand for the original dungeons. Safari Zone grounds use `SAFARI_ZONE`. |
| Center, Mart, department store; gyms; Oak's Lab | `CENTER`; `GYM`; `OAKS_LAB` | A gym's map song is not the leader's battle song. The League's Center and hall use `INDIGO_PLATEAU`. |
| Game Corner and its cellar; Tower; Silph Co.; the Mansion on Cinnabar | `GAME_CORNER` and `DUNGEON1`; `TOWER`; `SILPH_CO`; `CINNABAR_MANSION` | The prize exchange and Celadon Mansion use `CELADON`; Cinnabar's fossil lab uses `CINNABAR`. |
| Underground Path entrance and passage; Day Care; Dojo | `CITIES1` and `ROUTES1`; `CITIES1`; `CITIES1` | Taking the stairs changes the song. |
| Houses | Usually their town | Exceptions in the table: Cerulean badge house `CITIES1`; Lavender Name Rater and Vermilion Old Rod house `CITIES2`; Route 12 Super Rod house `CELADON`; the Warden's house `CITIES2`. |
| The gangway of the S.S. Anne; on the water | `SS_ANNE`; `SURFING` | Surfing follows the actual surfboard state, not every route with water. |

## Encounters, battles and events

| When | Cue | Note |
| --- | --- | --- |
| Title screen | `TITLE_SCREEN` | Silent until the first press or click, as browsers require. |
| Oak stops Red at Pallet's edge; Oak's catch; the Lab | `MEET_PROF_OAK`; `WILD_BATTLE` and `SFX_CAUGHT_MON`; `OAKS_LAB` | Oak's catch does not register a page for the player. |
| A trainer engages | `MEET_MALE_TRAINER`, `MEET_FEMALE_TRAINER`, `MEET_EVIL_TRAINER`, by trainer class | Up to 1.4 s, cut by the first command. The names are the original class labels. |
| The rival; Jessie and James | `MEET_RIVAL`; `MEET_JESSIE_JAMES` | Only on a new encounter, never on Continue. |
| Wild; trainer, rival, Rocket, the first three of the League; gym leader and Lance; Champion | `WILD_BATTLE`; `TRAINER_BATTLE`; `GYM_LEADER_BATTLE`; `FINAL_BATTLE` | Birds, the sleeper and the cave's last resident fight to the wild song. |
| Wild faints; trainer beaten; leader or Champion beaten | `DEFEATED_WILD_MON`; `DEFEATED_TRAINER`; `DEFEATED_GYM_LEADER` | Lance's win is a trainer victory. A flee or a blackout plays none. |
| A ball holds; a new species; a level gained | `SFX_CAUGHT_MON`; `SFX_DEX_PAGE_ADDED`; `SFX_LEVEL_UP` | A catch plays no victory song. |
| Treatment at a Center; rest at home | `SFX_HEALING_MACHINE` once per party member, then `MUSIC_PKMN_HEALED`; at home the jingle alone | The bed is silent meanwhile and restarts for the current place. Potions and the League's rest play neither. |
| Badges | `SFX_LEVEL_UP` (Brock, Giovanni); `YELLOW_BADGE_POOF_CH2` (Sabrina, Blaine); nothing extra for the other four | As the original texts do. `YELLOW_BADGE_POOF_CH2` is this project's ID for the noise half of the ball poof. |
| Parcel, register, ticket, fossil, flute; gifts and found items | `SFX_GET_KEY_ITEM`; `SFX_GET_ITEM_1` | Decided by the actual reward, not by the kind of item. |
| The captain's gift; waking the sleeper | `MUSIC_PKMN_HEALED` then `SFX_GET_KEY_ITEM`; `SFX_FLUTE`, then the wild song | |
| Champion beaten | `DEFEATED_GYM_LEADER`, then `HALL_OF_FAME` for the record | |
| Evolution | silence, `SAFARI_ZONE` while it changes, silence | As in the original scene: the music stops for the tink and the old form's call, plays during the change, and stops for the new form's call and its jingle (`SFX_GET_ITEM_2`). |
| A move learned for one forgotten | `SFX_SWAP` with the bed silent, then `SFX_LEVEL_UP` | The text asks for the item jingle; in the bank of a fight that number is the level-up jingle. |

Every other sound effect, and where it plays, is in [SOUND-EFFECTS.md](SOUND-EFFECTS.md).

How a fanfare meets the bed: a cue marked exclusive in `cues.js` (the machine, the healed jingle,
the flute) stops the bed, which restarts afterwards. Any other fanfare takes the pulse and wave
channels from the bed for its length, as the hardware does; the bed runs on underneath and the
drums stay audible.

## Kept for scenes that do not exist yet

`SCENE_CUES` in `cues.js` names the cues of scripted scenes (`title`, `oak-speech`,
`oak-warning`, `oak-capture`, `oak-lab`, `rival-challenge`, `rival-exit`, `rival-late`,
`champion-oak`, `champion-induction`, `evolution`). The songs for the boot film, the credits, the
bicycle, the surfing minigame, the printer, the museum guide and the singer are imported and
quirked but nothing in the game asks for them yet. Three IDs start an imported song at another
place or tempo, as the original does by overwriting its channel pointers:
`YELLOW_RIVAL_ALTERNATE_START`, `YELLOW_RIVAL_ALTERNATE_TEMPO`, `YELLOW_CITIES1_ALTERNATE_TEMPO`.

## Adapted, not original

- This game is one continuous map; the place under the player chooses the bed, not the nearest
  trainer or habitat. The gangway's footprint is this game's own.
- The League's rooms are battle backdrops here, so the lobby song stays until the encounter.
- Trainers added by this game have no original class; they get the standard encounter.
- Sound effects, calls, the low-health alarm and the holding of a text for a jingle follow the
  original: [SOUND-EFFECTS.md](SOUND-EFFECTS.md). Footsteps are SloppyMon's own.
