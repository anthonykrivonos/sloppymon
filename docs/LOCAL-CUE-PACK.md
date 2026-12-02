# Optional local cue packs (version 1)

The game needs no pack. Its built-in music is an original browser-edition stand-in, not the Game Boy music. Supply only audio you created and own, or have explicit permission to use in this way. Owning a cartridge, an album or a stream does not by itself license synchronization or redistribution. No Nintendo/SloppyMon soundtrack, score, conversion, rip, sheet music or download is included or needed.

1. Make a plain JSON manifest and your own uncompressed PCM WAVs in one folder. Use the [complete list of canonical IDs and accepted aliases](yellow-cue-ids.tsv). A partial pack works; missing IDs use the stand-in.
2. In **Options → Music source → Choose local cue pack**, select the JSON **and** the referenced WAVs together. Names must match, including case. In the resulting status, verify the number of loaded local cues. An invalid replacement leaves the previous pack alone. No form or network transfer occurs.
3. Music starts only after a user gesture. The normal Sound On/Off still mutes everything. Choose **Use built-in** to drop the pack; reload also forgets it. Audio data and its manifest stay in RAM in this tab; they are neither saved in the journey nor written to persistent browser storage. A new tab must select its own files. If a browser/device cannot read multiple files, keep the stand-in or try a multi-select-capable browser.

**Example schema only (invented filenames and time values).** This does not describe any portion of the original music:

```json
{
  "version": 1,
  "cues": [
    { "id": "title", "file": "my-title.wav", "loop": [1.0, 10.0] },
    { "id": "MUSIC_CITIES1", "file": "my-city.wav", "loop": [0, 6.0] },
    { "id": "event.healed", "file": "my-recovery.wav", "loop": false }
  ]
}
```

- **Loops** start at the beginning of the WAV on entry, then repeat `[start, end)` in **seconds**; use `[0, duration]` for a whole-file loop. Require finite `0 ≤ start < end ≤ decoded duration`. A shared cue (e.g. Viridian/Pewter/Saffron) does not restart for every map name change. Major music changes retire the previous music bus; normal UI/cry paths are independent. Unmute may restart the bed from its intro.
- **One-shots** must use `false`. They last for the selected WAV’s actual duration, not a guessed cartridge length. Normal fanfares are at most 30 s; optional boot/credits clips may be up to four minutes. Nurse healing temporarily replaces the bed; most short reward effects overlay it. Replacing/removing a pack cancels pending cue sounds, never a game action. Register one asset per canonical ID (an alias and its canonical ID are the same); two different IDs may refer to the same selected WAV.
- **Files:** little-endian RIFF/WAVE, uncompressed 16-bit PCM; mono/stereo, 8–48 kHz; exactly one usable data chunk, duration ≤ 240 s, ≤ 32 MiB per WAV, ≤ 96 MiB for the entire selection, manifest ≤ 64 KiB. Checked **before** playback. Short ASCII basenames using letters, digits, hyphen, underscore and dot; no folders, `..`, URLs, playlists, ZIPs, scripts or embedded web data. Select exactly the manifest’s WAVs: extra, missing, duplicate filenames, unknown IDs and repeated IDs are rejected. Invalid data never partially installs.
- **No authentication or remote service.** The picker uses the browser File API, validates PCM locally and passes AudioBuffers straight to Web Audio. No service worker, `fetch`, API, upload, `localStorage` or IndexedDB is used by the pack loader. Build output works as the static edition or as the portable single HTML.
- **For exact audio:** obtain separate documented rights to use the compositions and the relevant recordings/renders, plus owner-approved intros, loops and event timing. A third-party arrangement must have all necessary permissions. Do not package private user files with the game or share them on the LAN absent permission. This feature does not establish title clearance or note-for-note fidelity.

For a repeatable check, build the game and run `QA_PORT=<unused private port> bun tools/qa-server.js`; open `/music` on its `127.0.0.1` URL. The fixture page replaces **that review origin’s** save. It tests the real game (including partial manifest and a synthetic monotone WAV), not human recognition of any composition. The fixture is not shipped in the static game.
