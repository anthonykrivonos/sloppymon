# SloppyMon sound effects

Every sound effect of the original Yellow, where the original plays it, and where SloppyMon
does. The effects are the original's own data, played on the chip voices that play the music
([MUSIC.md](MUSIC.md)); they are not bent. IDs such as `SFX_PURCHASE` are the symbol names of
the public disassembly at the commit pinned in `tools/music-import.js`. They are internal and
never shown to a player. This file is written by `bun tools/sfx-doc.js`; its tables are also in
[sound-effects.tsv](sound-effects.tsv), one row per effect, call, move and voice clip.

Source paths are those of the disassembly at
https://github.com/pret/pokeyellow/tree/b452f2ab07185075140061c5084ab866d5e4a794. The old franchise word is not spelled in this
repository: in a path or a routine name `~` stands for the three letters that follow its
first, and two constants have this project's IDs (`SFX_FLUTE`, `SFX_DEX_RATING`).

## In numbers

| | |
| --- | --- |
| Effects in the original (headers of its four sound banks, without the 19 drums of the music and the 38 call bases) | 110, and 3 bank copies that differ, and the flute as a fight plays it |
| Now play in SloppyMon | 79 |
| of these, played correctly before | 6 |
| were missing, now play | 12 |
| were wrong, now fixed | 61 |
| Have no moment in SloppyMon | 35 |
| Call bases, and species with a call of their own pitch and length | 38, 151 |
| Moves with a sound and modifiers of their own | 165 (0 have a silent animation in the original: ) |
| Moments at which SloppyMon asks for an effect or a call | 58 |
| Requests for a sound in the original's code | 301 ([sound-effect-sites.tsv](sound-effect-sites.tsv)) |
| Size of the imported effects | 28.5 KB of JSON in the bundle |

## How they are played

| Part | File | What it does |
| --- | --- | --- |
| Import | `tools/sfx-import.js` | Run by hand. Assembles every effect file with the assembler of the music importer, reads the four header tables, the call of each species, the sound of each move and the sounds of each move's animation, and lists every request for a sound in the original's code. `--check` compares with the committed files. |
| Data | `src/music/yellow/sfx.json`, read by `src/music/yellow/effects.js` | The effects as the bytes the game reads, the order of each bank's table, the calls, the move sounds. |
| Voices | `src/music/chip.js`, `src/music/yellow/timing.js` | The same as the music. Added for the effects: the pitch and tempo modifiers of calls and battle effects, a rotating duty pattern on raw notes, the sweep unit kept to the first pulse channel. |
| Rules | `src/sound/effects.js` | What the original's sound engine decides: see below. |
| Moments | `src/sound/moments.js`, `docs/sound-moments.tsv` | Which effect each moment of the game asks for, and how. |

The rules of the original's engine, kept here:

- **Numbers and banks.** An effect is a number in the table of the sound bank that is loaded,
  which is the bank of the song that is playing: 1 for towns and routes, 2 for fights, 3 for
  caves, the Tower, the Lab and the title, 4 for a few songs of Yellow. The same request
  therefore plays something else in another bank, and SloppyMon follows: a move learned on
  gaining a level asks for the item jingle, whose number in the bank of a fight is the
  level-up jingle; two badges sound the noise half of the ball's pop. Three effects have a
  copy in bank 3 that is not the same bytes (`SFX_TURN_ON_PC`, `SFX_ENTER_PC`, `SFX_SAVE`).
- **What cuts what.** A request is refused while a channel it needs is held by a sound with a
  lower number, and replaces an equal or higher one there. So a call (the lowest numbers) is
  never cut by an effect, and a press of A cuts most field sounds.
- **The music.** While an effect holds a channel the music is silent on that channel and goes
  on underneath. A call holds all four until its first channel has ended.
- **Calls and battle effects** are played with two bytes the game sets first: one is added to
  every pitch (and to the noise channel's polynomial), the other sets the tempo of the pulse
  channels. The engine asks before every note whether "a call is playing" by looking at the
  first pulse channel, so a call's other channels lose both once that one has ended. This is
  kept. That channel is "playing" until it reads the end of its data, after its last note:
  its own last note has the pitch and the length too. A note that wavers (the vibrato of
  `SFX_BATTLE_35`) wavers about its unmodified pitch: the engine keeps the low byte for the
  vibrato before it adds the modifier.
- **Waiting.** Where the original waits for a sound to end before the text goes on, the text
  window here does not turn its page or close until it has (`holding`). A sound the original
  starts only after the one before it (`after`) waits here too.
- **The low-health alarm** writes the first pulse channel directly, a high beep and ten frames
  later a low one, every 31 frames. It starts when the health bar of the player's SloppyMon
  turns red and stops when it is no longer red, when that one faints, when the fight is won
  (it then stays off) or over, and at an evolution. While it sounds it holds its channel
  against every effect but a call: a press of A in the menus and every move sound that needs
  that channel are silent, as in the original, and nothing waits for a sound.

## Every effect

| ID | Sounds like | The original plays it | SloppyMon plays it | Status |
| --- | --- | --- | --- | --- |
| `SFX_GET_ITEM_1` | a short rising jingle | `engine/events/card_key.asm CardKeySuccessText` (in a text: it waits); `engine/events/give_p~mon.asm GotMonText` (in a text: it waits); `engine/events/hidden_events/bills_house_pc.asm BillsHousePC` (waits); `engine/events/hidden_events/cinnabar_gym_quiz.asm CinnabarGymQuizCorrectText` (in a text: it waits); `engine/events/oaks_aide.asm OaksAideGotItemText` (in a text: it waits); `engine/events/pick_up_item.asm FoundItemText` (in a text: it waits); and 35 more | an item is picked up or given (`item.found`); a move is learned on gaining a level (`battle.learned`) | was wrong, now fixed |
| `SFX_GET_ITEM_2` | a longer, grander jingle | `engine/events/hidden_items.asm FoundHiddenItemText` (waits); `engine/events/hidden_items.asm FoundHiddenCoinsText` (in a text: it waits); `engine/events/hidden_items.asm DroppedHiddenCoinsText` (in a text: it waits); `engine/p~mon/evos_moves.asm Evolution_PartyMonLoop` (waits); `engine/slots/slot_machine.asm SlotReward300Func`; `scripts/ViridianCity_2.asm ViridianCityPrintFisherText` (in a text: it waits) | the evolution is complete (`evolve.done`) | was missing, now plays |
| `SFX_TINK` | a small metallic tick | `engine/battle/animations.asm DoBallShakeSpecialEffects`; `engine/events/hidden_events/bills_house_pc.asm BillsHousePC` (waits); `engine/items/town_map.asm DisplayTownMap`; `engine/items/town_map.asm LoadTownMap_Fly`; `engine/movie/evolution.asm EvolveMon`; `engine/movie/trade.asm Trade_AnimateBallEnteringLinkCable` | each rock of a ball that has closed (`battle.shake`); an evolution begins, the music stopped (`evolve.begin`) | was missing, now plays |
| `SFX_HEAL_HP` | a quick rising run | `engine/items/item_effects.asm ItemUseMedicine` (after the sound before it); `engine/movie/trade.asm Trade_DrawOpenEndOfLinkCable` | a potion is used from the party menu (`item.heal`); a potion is used in battle (`battle.heal`) | was wrong, now fixed |
| `SFX_HEAL_AILMENT` | two soft rising chimes | `engine/battle/trainer_ai.asm AIPlayRestoringSFX` (after the sound before it); `engine/items/item_effects.asm ItemUseEvoStone` (waits); `engine/items/item_effects.asm ItemUseMedicine`; `engine/items/item_effects.asm FishingInit`; `engine/items/item_effects.asm ItemUsePPRestore`; `engine/items/item_effects.asm PrintItemUseTextAndRemoveItem`; and 1 more | nowhere | no such moment in SloppyMon: nothing cures an ailment by itself: the bag holds balls and potions, and a Center has its own sounds |
| `SFX_START_MENU` | a quick puff of noise | `home/start_menu.asm DisplayStartMenu` | the Start menu opens (`menu.start`) | was wrong, now fixed |
| `SFX_PRESS_AB` | a short high blip | `engine/menus/naming_screen.asm DisplayNamingScreen`; `engine/menus/unused_input.asm HandleMenuInputP~monSelectionDuplicate`; `engine/minigame/surfing_pikachu.asm SurfingMinigame_AddRemainingHPToTotal`; `engine/minigame/surfing_pikachu.asm SurfingMinigame_AddRadnessToTotal`; `home/joypad2.asm ManualTextScroll`; `home/window.asm HandleMenuInput_` | A or B in any menu (`menu.press`); a page of text is turned or closed (`text.next`) | was wrong, now fixed |
| `SFX_DEX_RATING` | a short fanfare | nowhere | nowhere | no such moment in SloppyMon: nobody rates the Sloppydex |
| `SFX_GET_KEY_ITEM` | a bright jingle that climbs twice | `engine/events/in_game_trades.asm TradedForText` (in a text: it waits); `engine/slots/slot_machine.asm SlotReward100Func`; `scripts/BikeShop.asm BikeShopExchangedVoucherText` (in a text: it waits); `scripts/BillsHouse_2.asm BillsHousePrintBillSSTicketText` (in a text: it waits); `scripts/BluesHouse.asm GotMapText` (in a text: it waits); `scripts/CeladonDiner_2.asm CeladonDinerPrintGymGuideText` (in a text: it waits); and 18 more | a key item is given (`item.key`); the parcel, the register, the ticket, a fossil, the flute; its noise half alone at two badges | plays correctly |
| `SFX_POISONED` | a low wavering buzz | `engine/events/poison.asm ApplyOutOfBattlePoisonDamage` | nowhere | no such moment in SloppyMon: poison does nothing outside a fight |
| `SFX_TRADE_MACHINE` | a pulsing hum | `engine/battle/animations.asm TradeShakeP~ball` | nowhere | no such moment in SloppyMon: there are no trades |
| `SFX_TURN_ON_PC` | a rising boot-up whirr | `engine/menus/pc.asm ActivatePC` (waits); `engine/menus/players_pc.asm PlayerPC`; `engine/p~mon/bills_pc.asm BillsPC_` | the storage computer of a Center is switched on (`pc.on`) | was missing, now plays |
| `SFX_TURN_OFF_PC` | a short falling blip | `engine/menus/pc.asm LogOff` (waits); `engine/menus/players_pc.asm ExitPlayerPC` (waits); `engine/p~mon/bills_pc.asm ExitBillsPC` (waits) | the storage computer is left (`pc.off`) | was missing, now plays |
| `SFX_ENTER_PC` | a double beep | `engine/menus/pc.asm PCMainMenu` (waits); `engine/menus/pc.asm OaksPC` (waits); `engine/menus/pc.asm PKMNLeague` (waits); `engine/menus/pc.asm BillsPC` (waits) | nowhere | no such moment in SloppyMon: the computer of a Center opens the storage at once: there is no list of computers to choose from |
| `SFX_SHRINK` | a long falling whistle | `engine/events/hidden_events/bills_house_pc.asm BillsHousePC` (waits); `engine/movie/oak_speech/oak_speech.asm OakSpeech` | nowhere | no such moment in SloppyMon: the Professor's opening speech and the inventor's machine are not in the game |
| `SFX_SWITCH` | a click | `engine/events/hidden_events/bills_house_pc.asm BillsHouseInitiatedText` (waits); `engine/events/hidden_events/vermilion_gym_trash.asm VermilionGymTrashSuccessText1` (waits); `engine/events/hidden_events/vermilion_gym_trash.asm VermilionGymTrashSuccessPlaySfx` (waits); `scripts/GameCorner.asm GameCornerPosterText` (waits) | the switch behind the poster is pressed (`field.switch`) | was missing, now plays |
| `SFX_HEALING_MACHINE` | one soft chime | `engine/items/item_effects.asm ItemUseItemfinder` (after the sound before it); `engine/overworld/healing_machine.asm AnimateHealingMachine` | once for each ball on the machine of a Center, 30 frames apart | plays correctly |
| `SFX_TELEPORT_EXIT_1` | a long rising swirl | `engine/overworld/player_animations.asm _LeaveMapAnim` | nowhere | no such moment in SloppyMon: no move or item takes the player out of a place |
| `SFX_TELEPORT_ENTER_1` | a long falling swirl | `engine/overworld/player_animations.asm EnterMapAnim` | nowhere | no such moment in SloppyMon: no move or item takes the player out of a place |
| `SFX_TELEPORT_EXIT_2` | a quick rising chirp | `engine/overworld/player_animations.asm _LeaveMapAnim` | nowhere | no such moment in SloppyMon: no move or item takes the player out of a place |
| `SFX_LEDGE` | a short falling hop | `engine/overworld/ledges.asm HandleLedges` | nowhere | no such moment in SloppyMon: the open world has no ledges to hop down |
| `SFX_TELEPORT_ENTER_2` | a quick whoosh of noise | `engine/overworld/player_animations.asm EnterMapAnim` | nowhere | no such moment in SloppyMon: no move or item takes the player out of a place |
| `SFX_FLY` | a long flap of wind | `engine/overworld/player_animations.asm EnterMapAnim`; `engine/overworld/player_animations.asm _LeaveMapAnim` | flying to a town from the map (`field.fly`); landing in the town flown to (`field.land`) | was wrong, now fixed |
| `SFX_DENIED` | a low double buzz | `engine/events/hidden_events/cinnabar_gym_quiz.asm CinnabarGymQuiz_AskQuestion` (waits); `engine/events/hidden_events/vermilion_gym_trash.asm VermilionGymTrashFailText` (waits); `engine/items/item_effects.asm ItemUseTMHM` (after the sound before it); `scripts/Route22Gate.asm Route22GateGuardNoBoulderbadgeText` (waits); `scripts/Route23.asm Route23YouDontHaveTheBadgeYetText` (waits) | nowhere | no such moment in SloppyMon: nothing refuses with a buzzer: no machine is taught, no quiz is answered, no guard turns the player back |
| `SFX_ARROW_TILES` | a quick rising zip | `scripts/RocketHideoutB2F.asm RocketHideoutB2FDefaultScript`; `scripts/RocketHideoutB3F.asm RocketHideoutB3FDefaultScript`; `scripts/ViridianGym.asm ViridianGymDefaultScript` | a spinner tile of the Hideout takes the player (`field.arrow`) | was missing, now plays |
| `SFX_PUSH_BOULDER` | a long scraping rumble | `engine/events/vending_machine.asm VendingMachineMenu`; `engine/overworld/push_boulder.asm TryPushingBoulder` | nowhere | no such moment in SloppyMon: there are no boulders and no vending machines |
| `SFX_SS_ANNE_HORN` | a deep two-voice horn | `scripts/VermilionDock.asm VermilionDockSSAnneLeavesScript` (after the sound before it); `scripts/VermilionDock.asm VermilionDock_EraseSSAnne` | a ferry sails (`field.horn`) | was wrong, now fixed |
| `SFX_WITHDRAW_DEPOSIT` | a short whirr | `engine/menus/players_pc.asm PlayerPCDeposit` (waits); `engine/menus/players_pc.asm PlayerPCWithdraw` (waits) | nowhere | no such moment in SloppyMon: items are not stored |
| `SFX_CUT` | a slash of noise that dies away | `engine/overworld/cut.asm UsedCut`; `engine/overworld/push_boulder.asm DoBoulderDustAnimation` | nowhere | no such moment in SloppyMon: no tree is cut down |
| `SFX_GO_INSIDE` | a short step of noise | `engine/events/card_key.asm PrintCardKeyText`; `engine/events/hidden_events/cinnabar_gym_quiz.asm CinnabarGymQuizCorrectText` (waits); `engine/events/hidden_events/vermilion_gym_trash.asm VermilionGymTrashSuccessText3` (waits); `home/overworld.asm PlayMapChangeSound`; `scripts/CinnabarGym.asm CinnabarGymOpenGateScript` (waits); `scripts/GameCorner.asm GameCornerPosterText` (waits); and 5 more | a door from the open world is gone through (`field.inside`); the stairway behind the poster opens, after the switch has sounded (`field.unlock`) | was wrong, now fixed |
| `SFX_SWAP` | a quick double pop | `engine/battle/animations.asm TradeJumpP~ball`; `engine/menus/start_sub_menus.asm SwitchPartyMon_ClearGfx`; `engine/p~mon/learn_move.asm OneTwoAndText` (waits) | a party member is made the leader (`menu.swap`); a move is forgotten ("1, 2 and... Poof!"), the music paused (`battle.forgot`) | was wrong, now fixed |
| `SFX_59` | a quick double pop, a little shorter | nowhere | nowhere | no such moment in SloppyMon: the original itself never asks for it |
| `SFX_PURCHASE` | a two-voice "ka-ching" | `engine/events/p~mart.asm DisplayP~martDialogue_` (waits); `engine/items/item_effects.asm ItemUseItemfinder` (after the sound before it); `home/inventory.asm AddAmountSoldToMoney` (waits); `scripts/Daycare.asm DaycareGentlemanText` (after the sound before it); `scripts/Museum1F_2.asm Museum1FPrintScientist1Text` (waits); `scripts/SafariZoneGate_2.asm SafariZoneGatePrintSafariZoneWorker1WouldYouLikeToJoinText` (waits) | a purchase at a Mart (`mart.purchase`); the Day Care is paid on collecting (`daycare.pay`) | was wrong, now fixed |
| `SFX_COLLISION` | a dull bump | `engine/overworld/elevator.asm ShakeElevator`; `home/overworld.asm CollisionCheckOnLand`; `home/overworld.asm CollisionCheckOnWater` | the player walks into something solid (`field.collision`); a lift travels: a floor chosen at the Hideout's panel, the lift of the Silk Road office (the sound is restarted every two frames) (`lift.rattle`) | was wrong, now fixed |
| `SFX_GO_OUTSIDE` | a longer rush of noise | `home/overworld.asm PlayMapChangeSound` | a building is left, a stair or a ladder is taken, a cave mouth is entered (`field.outside`); a warp pad is stepped on (`field.warp`) | was wrong, now fixed |
| `SFX_SAVE` | a rising two-voice chime | `engine/debug/set_box_debug_menu.asm DebugForceChangeBox` (waits); `engine/link/cable_club_npc.asm CableClubNPC` (after the sound before it); `engine/menus/save.asm SaveMenu` (waits); `engine/menus/save.asm ChangeBox` (waits) | the journey has been saved from the menu (`menu.save`) | was wrong, now fixed |
| `SFX_FLUTE` | the flute tune, one voice | `engine/items/item_effects.asm PlayedFluteHadEffectText` | the Sloppy Flute wakes a sleeper | plays correctly |
| `SFX_SAFARI_ZONE_PA` | a two-note "ding-dong" | `engine/events/hidden_events/safari_game.asm SafariZoneGameOver`; `engine/overworld/elevator.asm ShakeElevator` | the lift arrives (`lift.arrive`) | was missing, now plays |
| `SFX_LEVEL_UP` | a triumphant jingle | `engine/battle/experience.asm GrewLevelText` (in a text: it waits); `scripts/ViridianGym.asm ViridianGymGiovanniText` (in a text: it waits) | a level is gained (`battle.level`) | plays correctly |
| `SFX_BALL_TOSS` | a falling whistle | `engine/battle/animations.asm DoBallTossSpecialEffects` | a ball leaves the hand (`battle.toss`); the Professor's ball leaves his hand in the demonstration (`oak.ball`) | was wrong, now fixed |
| `SFX_BALL_POOF` | a pop with a puff of noise | `engine/battle/animations.asm DoPoofSpecialEffects` | a ball opens: a send-out, a ball closing on a wild one, a breakout (`battle.poof`); the Professor's ball closes (`oak.poof`) | was missing, now plays |
| `SFX_FAINT_THUD` | a heavy thud | `engine/battle/animations.asm TossBallAnimation`; `engine/battle/core.asm FaintEnemyP~mon` (waits) | a trainer's SloppyMon faints: it lands (`battle.thud`) | was missing, now plays |
| `SFX_RUN` | scurrying noise | `engine/battle/core.asm EnemyRan` (after the sound before it); `engine/battle/core.asm TryRunningFromBattle` (waits) | the player gets away, or a wild one flees (`battle.run`) | was missing, now plays |
| `SFX_DEX_PAGE_ADDED` | a quick two-voice run | `engine/items/item_effects.asm ItemUseBallText06` (in a text: it waits) | a new species is registered after a catch (`battle.dex`) | plays correctly |
| `SFX_CAUGHT_MON` | the jingle of a catch | `engine/items/item_effects.asm ItemUseBallText05` (in a text: it waits) | the ball holds (`battle.caught`) | plays correctly |
| `SFX_PECK` | noise, 0.17 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of the move Pecker | was wrong, now fixed |
| `SFX_FAINT_FALL` | a falling whistle | `engine/battle/core.asm FaintEnemyP~mon` (after the sound before it) | a trainer's SloppyMon faints: it drops (`battle.fall`); the animation of 4 moves: Zoomies, Spoon Bend, Catfish, Drunk Punch | was wrong, now fixed |
| `SFX_BATTLE_09` | pulse, 0.47 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 7 moves: Twerk, Medicate, Mock, Button Mash, Monkey See and 2 more | was wrong, now fixed |
| `SFX_POUND` | noise, 0.17 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 3 moves: Pound Town, Payday Loan, Struggle Bus | was wrong, now fixed |
| `SFX_BATTLE_0B` | noise, 0.23 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 4 moves: Sucker Punch, Grumble, Yell, Sonic Boomer | was wrong, now fixed |
| `SFX_BATTLE_0C` | noise, 0.59 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of the move Pork Chop | was wrong, now fixed |
| `SFX_BATTLE_0D` | noise, 0.74 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 7 moves: Falcon Paunch, Hot Fist, Cold Fist, Thunder Fist, Hyperactive Beam and 2 more | was wrong, now fixed |
| `SFX_BATTLE_0E` | noise, 0.50 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 6 moves: Razor Burn, Lettuce Slap, Tag Team, Roadblock, Sunscreen and 1 more | was wrong, now fixed |
| `SFX_BATTLE_0F` | noise, 0.52 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 5 moves: Wedgie, Paper Cut, Toxic Ex, Clam Slam, Splish Splash | was wrong, now fixed |
| `SFX_DAMAGE` | a thump | `engine/battle/animations.asm PlayApplyingAttackSound` | a blow of ordinary effect lands (`battle.hit`); the animation of 2 moves: Scratch ’n’ Sniff, Dig a Hole | was wrong, now fixed |
| `SFX_NOT_VERY_EFFECTIVE` | a dull, muffled thump | `engine/battle/animations.asm PlayApplyingAttackSound` | a not very effective blow lands (`battle.hit.weak`); the animation of 8 moves: Sword Fight, Shank, Yeet, Deflect, Fart Cloud and 3 more | was wrong, now fixed |
| `SFX_BATTLE_12` | noise, 1.96 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 4 moves: Guff, Hot Wing Attack, Sonic Boomer, Lettuce Slap | was wrong, now fixed |
| `SFX_BATTLE_13` | noise, 0.90 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 4 moves: Swirly, Drill Pecker, Flower Power, Gaslight | was wrong, now fixed |
| `SFX_BATTLE_14` | noise, 1.09 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 10 moves: Bear Hug, Burrito Wrap, Chuck a Rock, Brain Fart, Throw Shade and 5 more | was wrong, now fixed |
| `SFX_VINE_WHIP` | noise, 0.90 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of the move Towel Whip | was wrong, now fixed |
| `SFX_BATTLE_16` | noise, 0.74 s | nowhere | nowhere | no such moment in SloppyMon: no move's animation asks for it, in the original either |
| `SFX_BATTLE_17` | noise, 0.75 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 4 moves: Nut Kick, Jump Scare, Faceplant, Bird Poop | was wrong, now fixed |
| `SFX_BATTLE_18` | noise, 0.32 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 2 moves: Buttheadbutt, Sulk | was wrong, now fixed |
| `SFX_BATTLE_19` | noise, 0.80 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 3 moves: Pinprick, Lighter, Hairspray Torch | was wrong, now fixed |
| `SFX_SUPER_EFFECTIVE` | a hard crack | `engine/battle/animations.asm PlayApplyingAttackSound` | a super effective blow lands (`battle.hit.super`); the animation of 5 moves: Mega Nut Kick, Takedown Notice, Double-Wedgie, No U, Crabhammered | was wrong, now fixed |
| `SFX_BATTLE_1B` | noise, 0.52 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 20 moves: Pocket Sand, Tickle, Dad Bod Slam, Takedown Notice, Double-Wedgie and 15 more | was wrong, now fixed |
| `SFX_BATTLE_1C` | noise, 0.99 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 6 moves: Leech Weed, Itching Powder, Pepper Spray, Melatonin, Dutch Oven and 1 more | was wrong, now fixed |
| `SFX_DOUBLESLAP` | noise, 0.39 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 2 moves: Double Smack, Drunk Punch | was wrong, now fixed |
| `SFX_BATTLE_1E` | pulse and noise, 0.54 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 5 moves: Horny Attack, Hissy Fit, Nibble, Landslide, Overbite | was wrong, now fixed |
| `SFX_HORN_DRILL` | noise, 0.52 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of the move Horny Drill | was wrong, now fixed |
| `SFX_BATTLE_20` | noise, 0.45 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of the move Curb Stomp | was wrong, now fixed |
| `SFX_BATTLE_21` | noise, 0.65 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 2 moves: Rolling Blackout, Sleep It Off | was wrong, now fixed |
| `SFX_BATTLE_22` | noise, 0.52 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 2 moves: Slam Dunk, Trash | was wrong, now fixed |
| `SFX_BATTLE_23` | noise, 0.92 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 2 moves: Tap Out, Low Blow | was wrong, now fixed |
| `SFX_BATTLE_24` | pulse and noise, 0.74 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 5 moves: Squirt Gun, Mooch, Mega Mooch, Leech Wi-Fi, Spit Bubble | was wrong, now fixed |
| `SFX_BATTLE_25` | noise, 1.19 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 4 moves: Growth Spurt, Quickie, Energy Drink, Bird Poop | was wrong, now fixed |
| `SFX_BATTLE_26` | noise, 1.46 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 6 moves: Seismic Tosser, Big Thunder, Rage Quit, Numbskull Bash, T-Shirt Cannon and 1 more | was wrong, now fixed |
| `SFX_BATTLE_27` | two pulse and noise, 2.19 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 2 moves: Dog Whistle, Bad Vibes | was wrong, now fixed |
| `SFX_BATTLE_28` | two pulse and noise, falling, 0.62 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 2 moves: Brain Freeze, Disco Beam | was wrong, now fixed |
| `SFX_BATTLE_29` | pulse and noise, falling, 3.13 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 7 moves: Dandruff, Road Rage, Fidget Spin, Earthquack, Butt Crack and 2 more | was wrong, now fixed |
| `SFX_BATTLE_2A` | two pulse and noise, 1.67 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 8 moves: Acid Reflux, Hydro Dump, Couch Surf, Dandruff, Bubble Bath and 3 more | was wrong, now fixed |
| `SFX_BATTLE_2B` | pulse and noise, rising, 1.89 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 3 moves: Lettuce Slap, Glitter Bomb, Bonerang | was wrong, now fixed |
| `SFX_BATTLE_2C` | two pulse and noise, rising, 3.28 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 5 moves: Body Mist, Couch Surf, Toxic Ex, Vape Cloud, Substitute Teacher | was wrong, now fixed |
| `SFX_PSYBEAM` | two pulse and noise, 2.48 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of the move Sigh Beam | was wrong, now fixed |
| `SFX_BATTLE_2E` | two pulse and noise, rising, 2.81 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 2 moves: Sunburn, Tingle | was wrong, now fixed |
| `SFX_BATTLE_2F` | two pulse and noise, falling, 1.89 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 3 moves: Static Shock, Thunderbutt, Big Thunder | was wrong, now fixed |
| `SFX_PSYCHIC_M` | two pulse and noise, rising, 1.72 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of the move Psycho | was wrong, now fixed |
| `SFX_BATTLE_31` | two pulse, 1.54 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 4 moves: Side-Eye, Unplug, Karen Screech, Sharpie | was wrong, now fixed |
| `SFX_BATTLE_32` | two pulse, 0.23 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 6 moves: Seismic Tosser, Pull Out, Fetal Position, Boner Club, Hard-Boiled and 1 more | was wrong, now fixed |
| `SFX_BATTLE_33` | two pulse, rising, 0.70 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 4 moves: Irish Goodbye, Tag Team, Nap, Conversion Van | was wrong, now fixed |
| `SFX_BATTLE_34` | two pulse and noise, rising, 1.21 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 3 moves: Self-Sabotage, Egging, Blowout | was wrong, now fixed |
| `SFX_BATTLE_35` | two pulse, 4.15 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 3 moves: Karaoke, Hypno-nap, Dream Crusher | was wrong, now fixed |
| `SFX_BATTLE_36` | two pulse and noise, falling, 2.03 s | `data/moves/sfx.asm MoveSoundTable`: the sound of its moves, played by their animations (`data/moves/animations.asm`) | the animation of 2 moves: Hyperactive Beam, Landslide | was wrong, now fixed |
| `SFX_TRAINER_APPEARED` | a short sting | `engine/battle/common_text.asm PrintBeginningBattleText` (waits) | a trainer battle begins (`battle.trainer`); the animation of the move Payday Loan | was wrong, now fixed |
| `SFX_TURN_ON_PC@3` | a rising boot-up whirr, a little different | as SFX_TURN_ON_PC | as `SFX_TURN_ON_PC`, while a song of bank 3 plays | was missing, now plays: the copy in bank 3, which differs a little from the one in bank 1: it is what plays while a song of bank 3 does (caves, the Tower, the Lab, the Game Corner) |
| `SFX_ENTER_PC@3` | a double beep, a little different | as SFX_ENTER_PC | nowhere | no such moment in SloppyMon: the copy in bank 3, which differs a little from the one in bank 1: it is what plays while a song of bank 3 does (caves, the Tower, the Lab, the Game Corner) |
| `SFX_SAVE@3` | a rising two-voice chime, a little different | as SFX_SAVE | as `SFX_SAVE`, while a song of bank 3 plays | was missing, now plays: the copy in bank 3, which differs a little from the one in bank 1: it is what plays while a song of bank 3 does (caves, the Tower, the Lab, the Game Corner) |
| `SFX_INTRO_LUNGE` | noise, 2.28 s | nowhere | nowhere | no such moment in SloppyMon: the original itself never asks for it (it is left over from the first editions) |
| `SFX_INTRO_HIP` | pulse, 0.39 s | nowhere | nowhere | no such moment in SloppyMon: the original itself never asks for it (it is left over from the first editions) |
| `SFX_INTRO_HOP` | pulse, 0.39 s | nowhere | nowhere | no such moment in SloppyMon: the original itself never asks for it (it is left over from the first editions) |
| `SFX_INTRO_RAISE` | noise, 0.57 s | nowhere | nowhere | no such moment in SloppyMon: the original itself never asks for it (it is left over from the first editions) |
| `SFX_INTRO_CRASH` | a crash of noise | `engine/movie/title.asm DisplayTitleScreen` | nowhere | no such moment in SloppyMon: the title is shown assembled: no logo drops, and a browser gives no sound before the first press |
| `SFX_INTRO_WHOOSH` | a whoosh | `engine/movie/title.asm DisplayTitleScreen` | nowhere | no such moment in SloppyMon: the title is shown assembled: nothing slides in, and a browser gives no sound before the first press |
| `SFX_SLOTS_STOP_WHEEL` | a click | `engine/slots/slot_machine.asm SlotMachine_HandleInputWhileWheelsSpin` | nowhere | no such moment in SloppyMon: the Game Corner has no slot machines to play |
| `SFX_SLOTS_REWARD` | a coin chime | `engine/slots/slot_machine.asm SlotMachine_PayCoinsToPlayer` | nowhere | no such moment in SloppyMon: the Game Corner has no slot machines to play |
| `SFX_SLOTS_NEW_SPIN` | a quick two-voice whirr | `engine/slots/slot_machine.asm MainSlotMachineLoop` | nowhere | no such moment in SloppyMon: the Game Corner has no slot machines to play |
| `SFX_SHOOTING_STAR` | a long falling twinkle | `engine/movie/splash.asm AnimateShootingStar` | nowhere | no such moment in SloppyMon: there is no studio's star before the title |
| `SFX_SURFING_JUMP` | noise, 2.60 s | `engine/minigame/surfing_pikachu.asm SurfingMinigame_UpdateRidingPikachu` | nowhere | no such moment in SloppyMon: there is no surfing game |
| `SFX_SURFING_FLIP` | pulse, 0.42 s | `engine/minigame/surfing_pikachu.asm SurfingMinigame_DPadAction` | nowhere | no such moment in SloppyMon: there is no surfing game |
| `SFX_SURFING_CRASH` | noise, 1.31 s | `engine/minigame/surfing_pikachu.asm SurfingMinigame_UpdateJumpingPikachu` | nowhere | no such moment in SloppyMon: there is no surfing game |
| `SFX_SURFING_UNUSED` | pulse, falling, 0.23 s | nowhere | nowhere | no such moment in SloppyMon: there is no surfing game (and the original never asks for it) |
| `SFX_SURFING_LAND` | noise, 1.42 s | `engine/minigame/surfing_pikachu.asm SurfingMinigame_TileInteraction` | nowhere | no such moment in SloppyMon: there is no surfing game |
| `SFX_GET_ITEM2_4_2` | two pulse and wave, 3.10 s | `engine/minigame/surfing_pikachu.asm DidPlayerGetAHighScore` | nowhere | no such moment in SloppyMon: there is no surfing game |
| `SFX_FLUTE_IN_BATTLE` | the flute tune, three voices | nowhere | nowhere | no such moment in SloppyMon: the flute is not an item of a fight |

## Every moment

Menus, the Mart and the field:

| Moment | In SloppyMon | The original's code | Status |
| --- | --- | --- | --- |
| `menu.press` | A or B in any menu | `home/window.asm HandleMenuInput_` | was wrong, now fixed (its own two blips, one for choosing and one for going back; and a third on every cursor move, where the original is silent) |
| `text.next` | a page of text is turned or closed | `home/joypad2.asm ManualTextScroll` | was missing, now plays |
| `menu.start` | the Start menu opens | `home/start_menu.asm DisplayStartMenu` | was wrong, now fixed (the blip of a choice) |
| `menu.swap` | a party member is made the leader | `engine/menus/start_sub_menus.asm SwitchPartyMon_ClearGfx` | was wrong, now fixed (its own two-note chime) |
| `menu.save` | the journey has been saved from the menu | `engine/menus/save.asm SaveGameData` | was wrong, now fixed (its own two-note chime) |
| `pc.on` | the storage computer of a Center is switched on | `engine/menus/pc.asm ActivatePC` | was missing, now plays |
| `pc.off` | the storage computer is left | `engine/menus/pc.asm LogOff` | was missing, now plays |
| `item.heal` | a potion is used from the party menu | `engine/items/item_effects.asm ItemUseMedicine` | was wrong, now fixed (its own two-note chime) |
| `mart.purchase` | a purchase at a Mart | `engine/events/p~mart.asm DisplayP~martDialogue_` | was wrong, now fixed (its own two-note chime) |
| `daycare.pay` | the Day Care is paid on collecting | `scripts/Daycare.asm DaycareGentlemanText` | was missing, now plays |
| `field.inside` | a door from the open world is gone through | `home/overworld.asm PlayMapChangeSound` | was wrong, now fixed (its own three rising notes) |
| `field.outside` | a building is left, a stair or a ladder is taken, a cave mouth is entered | `home/overworld.asm PlayMapChangeSound` | was wrong, now fixed (its own three rising notes on a stair, nothing on the way out) |
| `field.collision` | the player walks into something solid | `home/overworld.asm CollisionCheckOnLand` | was missing, now plays |
| `field.warp` | a warp pad is stepped on | `home/overworld.asm PlayMapChangeSound` | was wrong, now fixed (its own three notes) |
| `field.arrow` | a spinner tile of the Hideout takes the player | `scripts/RocketHideoutB2F.asm RocketHideoutB2FArrowMovementScript` | was missing, now plays |
| `field.fly` | flying to a town from the map | `engine/overworld/player_animations.asm LeaveMapAnim` | was wrong, now fixed (its own three notes) |
| `field.land` | landing in the town flown to | `engine/overworld/player_animations.asm EnterMapAnim` | was missing, now plays |
| `field.horn` | a ferry sails | `scripts/VermilionDock.asm VermilionDockSSAnneLeavesScript` | was wrong, now fixed (its own three notes) |
| `field.switch` | the switch behind the poster is pressed | `scripts/GameCorner.asm GameCornerPosterText` | was missing, now plays |
| `field.unlock` | the stairway behind the poster opens, after the switch has sounded | `scripts/GameCorner.asm GameCornerPosterText` | was missing, now plays |
| `lift.rattle` | a lift travels: a floor chosen at the Hideout's panel, the lift of the Silk Road office (the sound is restarted every two frames) | `engine/overworld/elevator.asm ShakeElevator` | was wrong, now fixed (its own three rising notes) |
| `lift.arrive` | the lift arrives | `engine/overworld/elevator.asm ShakeElevator` | was missing, now plays |
| `item.found` | an item is picked up or given | `home/text.asm TextCommand_SOUND` | plays correctly |
| `item.key` | a key item is given | `home/text.asm TextCommand_SOUND` | plays correctly |

In the menus of the storage computer a press makes no sound, as in the original
(`BIT_NO_MENU_BUTTON_SOUND` in `engine/menus/pc.asm`): the call of the one moved is heard
alone, and the machine's switching off is not refused by the press that asked for it.

Fights, evolution and the Professor's demonstration:

| Moment | In SloppyMon | The original's code | Status |
| --- | --- | --- | --- |
| `battle.trainer` | a trainer battle begins | `engine/battle/common_text.asm PrintBeginningBattleText` | was wrong, now fixed (its own three-note sting, for wild fights too) |
| `battle.hit` | a blow of ordinary effect lands | `engine/battle/animations.asm PlayApplyingAttackSound` | was wrong, now fixed (one thud for every blow, at the start of the move) |
| `battle.hit.super` | a super effective blow lands | `engine/battle/animations.asm PlayApplyingAttackSound` | was wrong, now fixed (the same thud) |
| `battle.hit.weak` | a not very effective blow lands | `engine/battle/animations.asm PlayApplyingAttackSound` | was wrong, now fixed (the same thud) |
| `battle.toss` | a ball leaves the hand | `engine/battle/animations.asm DoBallTossSpecialEffects` | was wrong, now fixed (its own three falling notes) |
| `battle.poof` | a ball opens: a send-out, a ball closing on a wild one, a breakout | `engine/battle/animations.asm DoPoofSpecialEffects` | was missing, now plays |
| `battle.shake` | each rock of a ball that has closed | `engine/battle/animations.asm DoBallShakeSpecialEffects` | was missing, now plays |
| `battle.caught` | the ball holds | `engine/items/item_effects.asm ItemUseBallText05` | plays correctly |
| `battle.dex` | a new species is registered after a catch | `engine/items/item_effects.asm ItemUseBallText06` | plays correctly |
| `battle.fall` | a trainer's SloppyMon faints: it drops | `engine/battle/core.asm FaintEnemyP~mon` | was wrong, now fixed (its own thud, for wild ones too) |
| `battle.thud` | a trainer's SloppyMon faints: it lands | `engine/battle/core.asm FaintEnemyP~mon` | was missing, now plays |
| `battle.run` | the player gets away, or a wild one flees | `engine/battle/core.asm TryRunningFromBattle` | was missing, now plays |
| `battle.heal` | a potion is used in battle | `engine/items/item_effects.asm ItemUseMedicine` | was wrong, now fixed (its own four rising notes) |
| `battle.level` | a level is gained | `engine/battle/experience.asm GrewLevelText` | plays correctly |
| `battle.learned` | a move is learned on gaining a level | `engine/p~mon/learn_move.asm LearnedMove1Text` | was wrong, now fixed (the item jingle, which the original plays only outside a fight) |
| `battle.forgot` | a move is forgotten ("1, 2 and... Poof!"), the music paused | `engine/p~mon/learn_move.asm OneTwoAndText` | was missing, now plays |
| `evolve.begin` | an evolution begins, the music stopped | `engine/movie/evolution.asm EvolveMon` | was missing, now plays |
| `evolve.done` | the evolution is complete | `engine/p~mon/evos_moves.asm Evolution_PartyMonLoop` | was missing, now plays |
| `oak.ball` | the Professor's ball leaves his hand in the demonstration | `engine/battle/animations.asm DoBallTossSpecialEffects` | was wrong, now fixed (its own three falling notes) |
| `oak.poof` | the Professor's ball closes | `engine/battle/animations.asm DoPoofSpecialEffects` | was missing, now plays |

In a fight the order is the original's: a trainer's sting, the call of whoever is met, the
player's ball opening, the call of the one sent out; each waits for the one before it and none
comes before the picture it belongs to. A move plays the sounds its animation plays in the
original, each with the pitch and tempo of the move it is borrowed from, and the blow has one
of three sounds by its effect, with the modifiers the original gives each. A trainer's
SloppyMon falls with a whistle and a thud; a wild one falls in silence under the victory
song; the player's own calls out. Moves that miss or fail have no animation in the original
and no sound. A status that takes hold as a side effect is silent; being asleep, being
confused, the hurt of poison or a burn, and a seed's drain each play the sounds of their
animation.

## Calls

A call is one of 38 bases (three channels: two pulse, one noise) played with the pitch and the
length of the species. All 151 are in [sound-effects.tsv](sound-effects.tsv). The original's
table gives the pitch and length; nothing is made up.

| Moment | In SloppyMon | The original's code | Status |
| --- | --- | --- | --- |
| `cry.wild` | a wild SloppyMon appears, before the text | `engine/battle/common_text.asm PrintBeginningBattleText` | was missing, now plays |
| `cry.foe` | a trainer's SloppyMon comes out | `engine/battle/core.asm EnemySendOutFirstMon` | was wrong, now fixed (its own three rising notes) |
| `cry.own` | the player's SloppyMon comes out | `engine/battle/core.asm SendOutMon` | was wrong, now fixed (its own three rising notes) |
| `cry.faint` | the player's SloppyMon faints (at its ordinary pitch) | `engine/battle/core.asm RemoveFaintedPlayerMon` | was wrong, now fixed (its own thud) |
| `cry.move` | Growl and Roar: the call of the user, with the pitch and tempo of the move added | `engine/battle/animations.asm GetMoveSound` | was wrong, now fixed (one of three sounds chosen by the type of the move) |
| `cry.dex` | an entry of the Sloppydex is opened, or its call is asked for | `engine/menus/p~dex.asm ShowP~dexDataInternal` | was wrong, now fixed (a call made up from the weight and the category of the species) |
| `cry.deposit` | a SloppyMon is put into or taken out of storage | `engine/p~mon/bills_pc.asm BillsPCDeposit` | was wrong, now fixed (its own two-note chime) |
| `cry.evolve.old` | the evolving SloppyMon, before the music of the scene | `engine/movie/evolution.asm EvolveMon` | was missing, now plays |
| `cry.evolve.new` | what it has become, the music stopped | `engine/movie/evolution.asm EvolveMon` | was missing, now plays |
| `cry.field` | a SloppyMon in the field or in a house is talked to | `scripts/PewterNidoranHouse.asm PewterNidoranHouseNidoranText` | was wrong, now fixed (its own two notes of talking) |
| `cry.starter` | the starter that follows is talked to | `engine/pikachu/pikachu_emotions.asm TalkToPikachu` | was wrong, now fixed (its own three high notes) |
| `cry.legend` | a legendary bird, the sleeper or the last resident of the cave, before the fight | `scripts/PowerPlant.asm ZapdosBattleText` | was missing, now plays |
| `cry.daycare` | the Day Care takes a SloppyMon in or gives it back | `scripts/Daycare.asm DaycareGentlemanText` | was missing, now plays |
| `cry.gift` | a SloppyMon revived from a fossil or given is shown | `home/p~mon.asm PlayCry` | was missing, now plays |

The original also plays a call at these places, which SloppyMon does not have: `engine/events/hidden_events/route_15_binoculars.asm`, `engine/events/p~center_chansey.asm`, `scripts/CeladonCity.asm`, `scripts/CeladonMansion1F.asm`, `scripts/CeruleanCaveB1F.asm`, `scripts/CeruleanMelaniesHouse.asm`, `scripts/CopycatsHouse1F.asm`, `scripts/Daycare.asm`, `scripts/LavenderCuboneHouse.asm`, `scripts/MrFujisHouse.asm`, `scripts/PewterNidoranHouse.asm`, `scripts/P~monFanClub.asm`, `scripts/P~monTower6F.asm`, `scripts/PowerPlant.asm`, `scripts/Route16FlyHouse.asm`, `scripts/SSAnne1FRooms.asm`, `scripts/SSAnneB1FRooms.asm`, `scripts/SaffronCity.asm`, `scripts/SaffronPidgeyHouse.asm`, `scripts/SeafoamIslandsB4F.asm`, `scripts/SummerBeachHouse.asm`, `scripts/VermilionCity.asm`, `scripts/VermilionPidgeyHouse.asm`, `scripts/VictoryRoad2F.asm`, `scripts/ViridianNicknameHouse.asm`. Where one of those houses or rooms exists here and a SloppyMon stands in it, talking to it plays its call (`cry.field`).

Checked against the original: a fainting SloppyMon's call is **not** lowered in Yellow (that
came with later games); it is the ordinary call, and only the player's own is heard. The
Hall of Fame plays the call of each member as it is shown; SloppyMon's record is a written
page with nobody shown, so it has no such moment. The Professor's opening speech and its
shrink sound are not in the game.

## The starter's sampled voice

Yellow plays 42 recorded clips for the starter that follows the player, in place of its call:
when it is sent out (clip 11, or 37 when it is asleep), when it faints (4), when it is talked
to (one of about twenty by its mood), on its status page (17), on the title screen, in the
storage computer, at the Day Care and in the Hall of Fame. They are listed by clip in
[sound-effects.tsv](sound-effects.tsv) with every place the original asks for each.

**They are not imported.** The clips are a voice saying the creature's old name, and no name
of the original may be shown or said in SloppyMon, where the starter is Ickachu. At
every one of those moments SloppyMon plays the species' own call from the original's table
(the call the original itself plays for any other member of the species, and for the starter
in the Professor's speech). They would also have added about 190 KB to the bundle.

## Adapted, not original

- SloppyMon's moves are acted out in less time than the original's animations. The gaps
  between the sounds of one animation shrink so that the last begins before the blow lands
  (the first always begins with the move), and the sound of the blow is at the blow. The
  spacing itself is the original's frame-block counts; the length of a special effect of an
  animation is read from its routine and rounded (`EFFECT_FRAMES` in `tools/sfx-import.js`).
- A lift has no ride to watch here. When a floor is chosen at the panel of the Hideout's
  lift, or the lift of the Silk Road office is taken, its rattle (the bump restarted every two
  frames, a hundred times) and its bell are heard on arrival, with the music silent. Walking
  into the cab, and leaving it by its door without choosing a floor, are ordinary ways
  through with the sound of one.
- The ferries sound the horn of the liner. Travel by the map is the original's flight: the
  flap on leaving and again on landing.
- A spinner tile sounds once, as the ride begins.
- Walking is free here, not by squares: the bump is heard when the player pushes into
  something solid and does not move, and again while they keep pushing, never while it
  still sounds (the original's own rule).
- The Professor's demonstration shows no rocking ball: it has the throw, the ball closing and
  the jingle.
- The eight jingles the music player already had (`SFX_HEALING_MACHINE`, `SFX_GET_KEY_ITEM`, `SFX_GET_ITEM_1`, `SFX_CAUGHT_MON`, `SFX_DEX_PAGE_ADDED`, `SFX_LEVEL_UP`, `SFX_FLUTE` and the
  noise half of the pop) keep the quirk [MUSIC.md](MUSIC.md) gives each. Every other effect
  is unbent.
- The text holds for a sound only in the text window. A menu is not frozen for the third of
  a second a purchase sounds.

## SloppyMon's own sounds

These have no counterpart in the original and are kept: footsteps (the original has none),
birdsong and the wash of the sea outdoors, and the trickle of the stream
(`FieldSound.tick`, `FieldSound.trickle` in `src/sound.js`).

Every other sound of its own that the game had is gone, because the original has an effect
or silence at that moment: the three menu blips, the made-up calls, the chimes for a
purchase, a save and a swap, the notes on a door and on travel, the fight's opening sting,
the three sounds of a move by its type, the thud, the ball's notes, the notes of talking
(the original is silent when a conversation opens) and of the starter.

## How it is checked

- `kantoDiagnostics().effects` in the game's console: the bank that is loaded, whether the
  alarm sounds, whether a text is being held, what holds each channel, and the last 48
  requests with the effect, the second, the moment that asked (`why`), what it resolved to
  in the bank, its modifiers, and `refused` when the engine's rule turned it down.
- `bun test tests/sound-import.test.js tests/sound-engine.test.js tests/sound-moments.test.js
  tests/sound-render.test.js`: the committed data against this inventory; every effect, all
  151 calls and every move sound assembled, played to its end and rendered (not silent, not
  clipping, at the level of the music's voices); the engine's rules; every moment's effect
  and manner against `docs/sound-moments.tsv`; what a turn of a fight asks for.
- `bun test tests/sound-reference.test.js`: every call, every move sound and every effect
  on the effect channels against what the original's own code writes to the sound chip, note
  for note: the frame, the pitch register, the envelope, the duty of every frame, every
  step of a vibrato, the polynomial of every noise note, and the frame at which a call's
  first channel ends. The reference (`tests/fixtures/yellow-sound-registers.json`) is the
  log of an emulator that runs the original with a loop in place of its opening movie, which
  plays each sound through the game's own `PlaySound` and `PlayCry`
  (`tools/sound-reference`: the patch, the recorder, how to build it again). It is how two
  faults of the first import were found, on 4 December: the last note of a call's first
  channel was played without the species' pitch and length (121 of the 151 calls, and the
  last noise note of 101 move sounds with it), and the vibrato of `SFX_BATTLE_35` kept the
  move's pitch.
- `/levels` on the QA server: `await review.effects()` renders every effect and every call
  through the game's own output and measures it; `await review.calls()` writes every call
  as samples. Set beside the emulator's own sound of the same call, the samples have the same
  loudness over time and the same balance of low and high up to 8 kHz, and for 140 of the
  151 the same length within 40 ms. Where they differ, a note of the original is above
  hearing (a pitch register of 2045 is 44 kHz): the emulator samples the square wave as it is
  and folds it back into hearing, and the game's voices, which have no partial above half
  the sample rate, are silent there, as a loudspeaker is.

Nobody has listened to it in these checks.
