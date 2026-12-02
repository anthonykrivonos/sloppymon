// Compare a deliberately mapped, user-authorized local text export. No original script,
// ROM reader, downloading, fuzzy matching, text excerpt, reference-derived hash or cache.
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { basename, extname, isAbsolute, relative } from 'node:path';
import { TextDecoder } from 'node:util';
export const schema = 'kanto.dialogue.subset.v1';
export function loadReference(path, repoRoot) {
  if (!path || extname(basename(path)).toLowerCase() !== '.json')
    throw Error('Supply a private authorized UTF-8 .json file outside this project.');
  let text;
  try {
    const real = realpathSync(path),
      r = relative(realpathSync(repoRoot), real),
      stat = statSync(real);
    if (
      (!r.startsWith('..' + (process.platform === 'win32' ? '\\' : '/')) && !isAbsolute(r)) ||
      !stat.isFile() ||
      stat.size > 20 * 1024 * 1024
    )
      throw 0;
    text = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(real));
  } catch {
    throw Error('Cannot use this reference: must be a readable external UTF-8 file under 20 MiB.');
  }
  try {
    return JSON.parse(text);
  } catch {
    throw Error('Malformed JSON in external reference.');
  }
}
const eligible = (r) => r.form === 'line' || r.form === 'sample';
export function compare(rows, ref) {
  if (
    ref?.schema !== schema ||
    ref.edition !== 'GB-YELLOW-EN' ||
    !Array.isArray(ref.entries) ||
    !ref.entries.length
  )
    throw Error(
      'Expected nonempty mapped entries for the original English Game Boy Yellow edition.',
    );
  const byId = new Map(rows.map((r) => [r.id, r])),
    used = new Set(),
    out = [];
  const stats = {
    matched: 0,
    mismatched: 0,
    referenceOnly: 0,
    unknown: 0,
    unresolved: 0,
    untestedEligible: 0,
    notConcrete: 0,
  };
  for (const [i, e] of ref.entries.entries()) {
    if (
      e == null ||
      typeof e !== 'object' ||
      (e.candidateId !== null && (typeof e.candidateId !== 'string' || !e.candidateId.length)) ||
      typeof e.speaker !== 'string' ||
      typeof e.text !== 'string'
    )
      throw Error('Malformed reference mapping at entry ' + (i + 1) + '.');
    // Allow an authorized corpus owner to mark an original event for which no local event exists.
    if (e.candidateId === null) {
      stats.referenceOnly++;
      out.push(`NO_CANDIDATE entry ${i + 1}`);
      continue;
    }
    if (used.has(e.candidateId))
      throw Error('Duplicate candidate mapping at entry ' + (i + 1) + '.');
    used.add(e.candidateId);
    const row = byId.get(e.candidateId);
    if (!row) {
      stats.unknown++;
      out.push(`UNKNOWN_CANDIDATE entry ${i + 1}`);
      continue;
    }
    if (!eligible(row)) {
      stats.unresolved++;
      out.push('NOT_A_DELIVERED_STRING ' + row.id);
      continue;
    }
    const speaker = row.speaker === e.speaker,
      body = row.text === e.text;
    if (speaker && body) stats.matched++;
    else {
      stats.mismatched++;
      out.push(`DIFFERENT_${speaker ? 'BODY' : body ? 'SPEAKER' : 'SPEAKER_AND_BODY'} ${row.id}`);
    }
  }
  for (const r of rows)
    if (!eligible(r)) stats.notConcrete++;
    else if (!used.has(r.id)) stats.untestedEligible++;
  return { ok: stats.matched === ref.entries.length, stats, out };
}
