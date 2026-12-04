# What the original's sound engine writes to the sound chip for every call, every move sound
# and every effect: the reference of tests/sound-reference.test.js. Not part of the game and
# not run by its tests; the result is tests/fixtures/yellow-sound-registers.json.
#
# 1. In a clone of the disassembly at the commit of src/music/yellow/sfx.json ("source"):
#      git apply <this folder>/harness.patch && make <the ROM>
#    The patch replaces the opening movie by a loop that plays whatever sound number, or the
#    call of whatever species, is put into two unused bytes of RAM, through the game's own
#    PlaySound and PlayCry, and waits for it as the game does.
# 2. An emulator in Python, with its compiled modules removed so that its sound chip can be
#    wrapped (it is slow: about ten frames a second, so run the parts side by side):
#      python3 -m venv venv && venv/bin/pip install pyboy
#      cp -R venv/lib/python*/site-packages/pyboy pure/ && find pure -name '*.so' -delete
#      for p in 0 1 2 3 4 5 6 7; do PYTHONPATH=pure \
#        venv/bin/python <this folder>/trace.py <ROM> <its .sym> <list.json> <out folder> $p 8 & done
#    `list.json` is written by `bun tools/sound-reference/list.js` (which numbers to ask for).
# 3. bun tools/sound-reference/build.js <out folder>
#
# Before each sound every sound is stopped and the fractions of the note counters are zeroed:
# the engine keeps them from the sound before, so the first note of a channel is a frame
# longer or shorter by what was played last. Zero is their state after any jingle.
import sys, json, re
from pyboy import PyBoy
import pyboy.core.sound as snd

ROM, SYM, LIST, OUT, PART, PARTS = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], int(sys.argv[5]), int(sys.argv[6])
ONLY = sys.argv[7] if len(sys.argv) > 7 else ''          # 'call', 'move' or 'effect': that kind alone
STEM = 'P' + 'ok' + 'e'
sym = {}
for line in open(SYM):
    m = re.match(r'^([0-9a-f]{2}):([0-9a-f]{4}) (\S+)$', line.strip())
    if m: sym[m.group(3)] = (int(m.group(1), 16), int(m.group(2), 16))
rom = open(ROM, 'rb').read()
at = lambda name: sym[name][1]
table = lambda name, n, width=1: [tuple(rom[sym[name][0] * 0x4000 + sym[name][1] - 0x4000 + i * width:][:width]) for i in range(n)]
SOUND, SPECIES, FRACTIONS = at('wUnusedMusicByte'), at('wUnusedCreditsByte'), at('wChannelNoteDelayCountersFractionalPart')
BANK, SAVED, PITCH, TEMPO = at('wAudioROMBank'), at('wAudioSavedROMBank'), at('wFrequencyModifier'), at('wTempoModifier')
PLAYING = at('wChannelSoundIDs')
BANKS = {n: sym[f'SFX_Headers_{n}'][0] for n in (1, 2, 3, 4)}
order = [v[0] for v in table(STEM + 'dexOrder', 190)]      # internal number - 1 -> number in the register
moves = table('MoveSoundTable', 165, 3)                    # sound, pitch, tempo

jobs = []
for bank in (1, 2):
    for i, dex in enumerate(order):
        if dex: jobs.append((f'call:{bank}:{dex}', bank, None, i + 1, 0, 0x80))
for sound, pitch, tempo in sorted(set(moves)):
    jobs.append((f'move:{sound},{pitch},{tempo}', 2, sound, None, pitch, tempo))
for key in json.load(open(LIST)):
    bank, number = map(int, key.split(':'))
    jobs.append((f'effect:{bank}:{number}', bank, number, None, 0, 0x80))

writes = []
plain = snd.Sound.set
def logged(self, offset, value):
    writes.append((offset, value))
    return plain(self, offset, value)
snd.Sound.set = logged

game = PyBoy(ROM, window='null', sound_emulated=True, sound_sample_rate=8000)
frames = lambda n: [game.tick(1, False, False) for _ in range(n)]
frames(200)
out = {}
jobs = [j for j in jobs if j[0].startswith(ONLY)]
for key, bank, sound, species, pitch, tempo in jobs[PART::PARTS]:
    game.memory[BANK] = game.memory[SAVED] = BANKS[bank]
    game.memory[SOUND] = 0xff                              # SFX_STOP_ALL_MUSIC
    frames(4)
    for k in range(4, 8): game.memory[FRACTIONS + k] = 0
    game.memory[PITCH], game.memory[TEMPO] = pitch, tempo
    writes.clear()
    where = SOUND if species is None else SPECIES
    game.memory[where] = sound if species is None else species
    n = tail = 0
    while tail < 5 and n < 700:
        frames(1); n += 1
        # (the game waits for channels 5, 6 and 8 only; a flute on the wave channel plays on)
        if game.memory[where] == 0 and not any(game.memory[PLAYING + k] for k in range(8)): tail += 1
    out[key] = {'frames': n - 5, 'ended': n < 700, 'writes': list(writes)}
json.dump({'moves': moves, 'sounds': out}, open(f'{OUT}/trace-{ONLY}{PART}.json', 'w'))
print('done', PART, len(out), flush=True)
