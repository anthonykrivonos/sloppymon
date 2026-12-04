# SloppyMon music

SloppyMon is a parody, and so is its music: the game plays the original Yellow soundtrack, every
song, and bends each one a little. A tune is recognisable at once and slightly off in a way that
is meant to be funny. There is no other music in the game and no way to load any.

## How it is made

| Part | File | What it does |
| --- | --- | --- |
| Import | `tools/music-import.js` | Run by hand. Reads the songs from the public disassembly of the game at one pinned commit, assembles each source file into the bytes the game itself reads, and writes `src/music/yellow/data.json`. An unknown command stops it. |
| Data | `src/music/yellow/data.json` | 51 songs, 8 jingles, 3 alternate entries, the pitch table, the six waves and the 19 drum instruments. About 44 KB; it is bundled, so nothing is fetched. |
| Reading | `src/music/yellow/sequence.js` | Walks the bytes as the sound engine does and gives each channel a flat list of events with one exact loop point. |
| Timing | `src/music/yellow/timing.js` | The engine's clock: note length times note speed times tempo, in 256ths of a display frame, with the fraction carried. Also its vibrato, its pitch slide (with the original bug) and its rule that a drum cannot interrupt a longer drum. |
| Voices | `src/music/chip.js` | Two pulse channels with the four duty cycles and the stepped volume envelope, the wave channel with the game's own waves, the noise channel with the game's own drums. Scheduled a third of a second ahead on the audio clock. |
| Effects | `src/sound/effects.js`, `src/music/yellow/sfx.json` | Every sound effect of the original on the same voices, with the engine's rules for what cuts what. An effect silences the music on the channels it holds. See [SOUND-EFFECTS.md](SOUND-EFFECTS.md). |
| Quirks | `src/music/quirks.js` | The table below as data, applied when a song is first played. The import stays untouched. |
| Player | `src/music/player.js` | One bed and one fanfare at a time. Which cue plays where is decided in `src/music/cues.js` and described in `docs/YELLOW-MUSIC.md`. |

To import again: `bun tools/music-import.js` (or `--from <folder>` with a local copy of the pinned
commit, or `--check` to compare with the committed data). To change a twist, edit its line in
`QUIRKS`; `bun test tests/music-quirks.test.js` then checks that every song is still altered, that
no loop changed its length and that the channels still stay together.

## The quirks

A quirk is one of these, with its own numbers per song:

| Quirk | What you hear |
| --- | --- |
| slide | Long notes are approached from below, like a slide whistle. |
| wobble | Long notes shake far wider and slower than the game's own vibrato. |
| sag | Long notes sink in pitch as they end. |
| droop | The last note before the tune starts over (or ends) falls away. |
| oops | Now and then a long note starts on the wrong pitch and corrects itself late. |
| hiccup | Now and then a note is preceded by a tiny squeak an octave up. |
| swing | Straight pairs of notes become long and short. |
| kazoo | One voice gets a much thinner (or fatter) tone. |
| walk | Where a voice repeats a pitch, every second repeat steps away and back. |
| lean | The whole song runs a few percent fast or slow. |
| tick | An extra percussion sound is added on a fixed count: a cowbell, a wood block or a bicycle bell. |
| miss | The drummer misses a beat or a bar at a fixed place. |
| tune, rattle | For the two effects without notes: a shifted pitch, a tinny noise. |

## Every song and its twist

The rows are in the order of `QUIRKS` in `src/music/quirks.js`, which holds the exact numbers.

| Song | Where it plays | Its twist |
| --- | --- | --- |
| Pallet Town | Pallet and its houses | The melody slides up into every long note, and the last note sighs downwards before the tune starts over. |
| Center | Centers, Marts, the department store | Lazy swing on the eighth notes, and a wood block ticks on beats two and four. |
| Gym | Gyms | Every sixth long melody note starts a semitone too high, and the harmony is played kazoo-thin. |
| Cities, first tune | Viridian, Pewter, Saffron | The long melody notes wobble widely, and every sixteen bars the drummer misses the last two beats. |
| Cities, second tune | Cerulean, Fuchsia | Every fifth melody note hiccups an octave up first, and the song drags three percent slow. |
| Celadon | Celadon | The melody is kazoo-thin and the whole tune swings. |
| Cinnabar | Cinnabar Island | The bass steps down and back where it used to repeat a note, and the melody slides into its longer notes. |
| Vermilion | Vermilion | Every fifth long melody note starts a semitone too high, and the drummer drops the last beat of every sixth bar. |
| Lavender | Lavender Town | The slow voice on the wave channel wobbles wide and slow, the long chord notes sink as they end, and everything is four percent slower. Creepier, still in tune. |
| S.S. Anne | The gangway in Vermilion | Lounge swing, and the melody slides a little into its longer notes. |
| Professor Oak appears | Oak's warning at the edge of Pallet | Every sixth melody note hiccups an octave up, and the tune hurries three percent. |
| Rival appears | The rival's challenge | The melody has a nasal quarter-width tone and the tune runs two percent fast. |
| Museum guide | Not played by the game yet | Every fourth longer melody note starts a semitone low, and the harmony slides into its long notes. |
| Safari Zone | Safari Zone, the evolution scene | The melody swoops up into every note from three semitones below, and a cowbell plays the off-beats. |
| Healed | After a treatment at a Center, at home | The last note comes in a semitone too high and settles late. |
| Routes, first tune | Routes 1 and 2, the Underground Path | Swing on the eighth notes, and every third long melody note starts a semitone too high. |
| Routes, second tune | Routes 24 and 25, Oak's opening speech | The melody slides into its long notes, and the drummer misses the last two beats of the loop. |
| Routes, third tune | Routes 3 to 10 and 16 to 22 | The long melody notes wobble, and the harmony is kazoo-thin. |
| Routes, fourth tune | Routes 11 to 15 | The bass steps up and back where it used to repeat a note, and every seventh melody note hiccups. |
| Indigo Plateau | Indigo Plateau, Route 23, the League | The harmony is kazoo-thin, and the snare drummer loses the last bar of every sixteen. |
| Gym leader battle | Gym leaders and Lance | Two percent faster, the fast harmony line in a nasal tone, a wood block on beats two and four. |
| Trainer battle | Trainers, the rival, the first three of the League | Two percent faster, and every ninth long melody note hiccups an octave up. |
| Wild battle | Wild encounters | Three percent faster, with a cowbell on every beat. |
| Final battle | The Champion | Three percent faster, and the melody leans up into its long notes from a semitone below. |
| Trainer defeated | After winning against a trainer | Every second long melody note starts a semitone too high, and a cowbell rattles on the off-beats. |
| Wild defeated | After a wild one faints | The melody swoops into its long notes, and the last note of the loop droops. |
| Gym leader defeated | After a leader or the Champion | The long melody notes wobble with joy, and a cowbell marks beats two and four. |
| Title screen | Title screen | The melody slides up into its long notes, the drummer misses two beats at the end of every twelfth bar, and the last note before the loop droops. |
| Credits | Not played by the game yet | Every ninth long melody note starts a semitone too high, and the very last note falls a long way. |
| Hall of Fame | The Hall of Fame record | The long chords wobble slowly, and every fourth melody note hiccups. |
| Oak's Lab | Oak's Lab | The tune swings, and the last note before the loop droops. |
| Jigglypuff's song | Not played by the game yet | Every long note sinks as it ends and the song is five percent slower, as if the singer were nodding off too. |
| Bicycle | Not played by the game yet | Four percent too fast, with a bicycle bell once a bar. |
| Surfing | On the water | The melody notes wobble slowly, seasick, and the last note of the loop droops. |
| Game Corner | The Game Corner | A cowbell on every off-beat, and every sixth melody note hiccups. |
| Yellow intro | Not played by the game yet | Every fifth melody note hiccups, and the final note falls away. |
| Dungeon, first tune | The Hideout, the Power Plant, Cerulean Cave | The melody is kazoo-thin, a wood block taps once a half bar, and the tune creeps two percent slower. |
| Dungeon, second tune | Viridian Forest | The melody notes wobble, and every eighth long harmony note hiccups. |
| Dungeon, third tune | Mt. Moon, Rock Tunnel, Victory Road | The melody slides into its longer notes, and its long notes sink as they end. |
| Mansion on Cinnabar | The burnt Mansion | The rattling upper figure is kazoo-thin, and every seventh melody note starts a semitone too high. |
| Tower in Lavender | The Tower | The melody wobbles wide and slow, the long harmony notes sink, and the song is two percent slower. Creepier, still in tune. |
| Silph Co. | Silph Co. | The melody is kazoo-thin, and a wood block ticks every off-beat like an office clock. |
| Evil trainer appears | Gamblers, Jugglers, Rockers, Scientists, Rockets | The melody notes wobble nervously, and the low voice steps up a semitone where it used to repeat. |
| Female trainer appears | Lasses, Picnickers, Beauties | Every third melody note hiccups an octave up, and the harmony is kazoo-thin. |
| Male trainer appears | Every other trainer | Every third long melody note starts a semitone too high, and a wood block ticks the off-beats. |
| Surfing minigame | Not played by the game yet | The melody wobbles, and the harmony has a nasal tone. |
| Jessie and James appear | The duo's entrances | The melody swoops up into every longer note like a slide whistle, and a wood block ticks beats two and four. |
| Yellow's unused song | Not played by the game | The melody is kazoo-thin, and the drummer misses the last two beats of the loop. |
| Printer | Not played by the game | Every eleventh note of its one voice hiccups, and a wood block ticks twice a bar. |
| Intro battle | In the data without a header, not played | Three percent faster, and every fifth melody note starts a semitone too high. |
| Unused song | In the data without a header, not played | Its notes wobble, and it runs three percent slow. |
| Healing machine | Once per ball during a treatment | A nasal tone, a semitone higher than the machine in the game. |
| Key item | Parcel, register, ticket, fossil, flute | The final note wobbles, with a squeak an octave up just before it. |
| Item | Gifts and found items | The final note swoops up from three semitones below. |
| Caught | A ball that holds | The final melody note droops while the other voices hold. |
| Register page added | A newly caught species | One of its two voices turns thin and plays a semitone flat against the other. |
| Level up | A level gained, two of the badges | The final melody note wobbles hard, and the lower voice slides into it. |
| Flute | Waking the sleeper on Routes 12 and 16 | The long notes wobble like an unsure player, and one note in six starts a semitone too high. |
| Badge poof | Two of the badges | The puff of noise comes out as a tinny rattle. |
| Rival, alternate start | The rival leaving the Lab | As "Rival appears". |
| Rival, alternate tempo | The late rival meeting | As "Rival appears". |
| Cities, first tune, alternate tempo | Reserved for the ending | As "Cities, first tune". |

## How it is checked

- `bun test tests/music-import.test.js tests/music-timing.test.js tests/music-chip.test.js
  tests/music-quirks.test.js tests/music-player.test.js tests/yellow-music.test.js`: the assembler
  byte for byte and its refusal of unknown commands; every song read to its end or to a loop that
  equals the data followed command by command; tempo arithmetic against songs counted by hand;
  vibrato, pitch slide and drum rules; the waveforms and the noise; scheduling on a recorded audio
  clock (no drift over minutes, a clean resume after a pause); every song altered; every cue the
  game can ask for present.
- In a browser, every song was rendered through the real Web Audio graph and measured: none
  silent, none clipping, and the loop heard in the rendered sound within a fiftieth of a second of
  the loop in the data.
- `/levels` on the QA server (`tools/audio-levels.js`) renders any song through the game's own
  output (main gain, compressor) into an `OfflineAudioContext`, through its first loop point,
  and reports peak, RMS, samples at full scale, the mean (DC offset) and the longest silence
  within a second of the loop point: `await review.run()` for the trickle and five songs,
  `await review.all()` for all 44 that loop. As measured last: every looping song between
  -22.6 and -26.9 dB RMS (peaks -10.7 dB or lower), no sample at full scale, a mean of 0.0024
  at most, and no silence at a loop point longer than a rest of the tune itself (0.10 s).
  Lavender and the wild victory tune were 5 dB under the middle of the rest and are turned up
  by a factor of 1.4 in `src/music/player.js` (`TRIM`).
- `tools/qa-music.html` (`/music` on `bun tools/qa-server.js`) replays title, towns, routes, a
  heal, encounters, fights, victories, a catch, a flight and a blackout in the real game and reads
  the cues from `kantoDiagnostics().music`.

Nobody has listened to it in these checks: they prove that the right notes are scheduled at the
right times with the right waveforms, not that it sounds good. The parts most likely to need an
ear: the two songs on the sixth wave (Lavender, the Tower), the drums of the noise channel, the
loudness of the wave channel against the pulses, and the swing songs.

## Limits

- The voices imitate the hardware; they are not an emulator. The noise channel and the envelopes
  follow the hardware's rules, but the output stage of a real unit (its filter, its speaker) is
  not modelled.
- Stereo panning commands are read but not used: no imported song contains one.
- The healed jingle starts one voice in whatever octave the song before it left behind. Here that
  is always octave 3, the octave that voice has in the Center's song.
- The sound effects (menu presses, calls, battle sounds, doors) are the original's too, imported
  and played by the same voices: see [SOUND-EFFECTS.md](SOUND-EFFECTS.md). They are not bent; the
  eight jingles in the table above keep their twist. Footsteps, birdsong, the sea and the
  trickle are SloppyMon's own.
