// Import this FIRST in a tool that builds the dialogue inventory (tools/dialogue-audit.js,
// tools/copy-digest.js). Before any module of the game is loaded it replaces, in memory, every
// value of the names catalog by a token made of its address: `species.pikachu` reads
// ‹species.pikachu›, `people.professorOak` reads ‹people.professorOak›.
//
// The inventory then records WHERE each name is used and every other word as written, not what
// a name says today. Its row IDs and digests do not move when src/locales/names/copy.en.json is
// edited, so a rename, of one name or of all of them, needs no new snapshot, while a change to
// any sentence still does. Nothing is written; the game never imports this.
//
// AUDIT_NAMES=english in the environment leaves the names as the catalog has them, to read a row
// as a player would (`AUDIT_NAMES=english bun tools/dialogue-audit.js show ID`) or to compare the
// English with a snapshot made before the inventory was neutral. Never snapshot in that mode.
import { overrideCopy } from '../../src/locales/messages.js';
import { resource } from '../../src/locales/names/index.js';

export const neutralName = (group, key) => `‹${group}.${key}›`;
export const neutral = process.env.AUDIT_NAMES !== 'english';
if (neutral)
  overrideCopy(
    Object.fromEntries(
      Object.entries(resource).flatMap(([group, entries]) => Object.keys(entries).map((key) => [`names:${group}.${key}`, neutralName(group, key)])),
    ),
  );
