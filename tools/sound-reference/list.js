// The effect numbers of each bank, for tools/sound-reference/trace.py: every number a bank's
// table has that is not a call. bun tools/sound-reference/list.js > list.json
import { BANKS, CRY_END, CRY_FIRST, bankEffects, resolve } from '../../src/music/yellow/effects.js';

const keys = new Set();
for (const bank of BANKS)
  for (const id of bankEffects(bank)) {
    const hit = resolve(id, bank);
    if (hit && !(hit.number >= CRY_FIRST && hit.number < CRY_END)) keys.add(`${bank}:${hit.number}`);
  }
console.log(JSON.stringify([...keys]));
