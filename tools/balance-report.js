// The level a journey reaches each gym at, over a number of seeds, as a table for
// docs/BALANCE.md: `bun tools/balance-report.js [seeds] [--careless] [--avoid] [--json]`.
// The journey is tests/fixtures/journey.js: the pilot is seen and fought by the trainers of
// the roads it walks and by every trainer of each gym.
import { campaign } from '../tests/fixtures/journey.js';

const args = process.argv.slice(2),
  count = Number(args.find((a) => /^\d+$/.test(a)) ?? 10),
  careless = args.includes('--careless'),
  avoid = args.includes('--avoid'),
  seeds = Array.from({ length: count }, (_, i) => 1947 + i * 389);
const runs = [];
for (const seed of seeds) {
  try {
    runs.push({ seed, ...campaign(seed, { careless, avoid, reload: false }) });
  } catch (error) {
    runs.push({ seed, error: String(error.message || error) });
  }
}
if (args.includes('--json')) {
  console.log(JSON.stringify(runs.map(({ state, ...r }) => r)));
  process.exit(0);
}
const ok = runs.filter((r) => !r.error),
  stops = ok.length ? [...ok[0].gyms, ...ok[0].league, ok[0].champion] : [];
const range = (list) => {
  const lo = Math.min(...list),
    hi = Math.max(...list);
  return lo === hi ? String(lo) : `${lo} to ${hi}`;
};
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
console.log('| Opponent | Ace | Strongest partner | Median | Weakest of the party | Tries |');
console.log('| --- | --- | --- | --- | --- | --- |');
stops.forEach((stop, i) => {
  const at = ok.map((r) => [...r.gyms, ...r.league, r.champion][i]);
  console.log(
    `| ${stop.id} | ${stop.ace} | ${range(at.map((a) => a.top))} | ${median(at.map((a) => a.top))} | ${range(at.map((a) => Math.min(...a.party.map(([, l]) => l))))} | ${range(at.map((a) => a.tries))} |`,
  );
});
console.log(
  `\n${ok.length} of ${runs.length} journeys reached the Hall of Fame. Fights ${range(ok.map((r) => r.fights))}, lost ${range(ok.map((r) => r.losses))} (leaders and League ${range(ok.map((r) => r.retries))}), practice fights ${range(ok.map((r) => r.practice))}.`,
);
console.log(`Team at the end: levels ${range(ok.flatMap((r) => r.end.map(([, l]) => l)))}.`);
for (const r of runs) if (r.error) console.log(`seed ${r.seed}: ${r.error}`);
if (args.includes('--lost')) for (const r of ok) console.log(r.seed, r.lost.join(' '), JSON.stringify(r.way));
