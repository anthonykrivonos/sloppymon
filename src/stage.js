// The stage of a fight, and how it is set down in the world for a fight outdoors.

/** Where everyone stands, as [x, z] in metres from the middle of the stage. The camera looks
 * from the south (+z), so the player's side is on the left. */
export const spots = {
  a: [-1.54, 0.66], // the player's Sloppymon
  b: [1.68, -0.67], // the opponent's Sloppymon
  red: [-3.1, -1.64],
  trainer: [3.78, -2.45],
};
/** The camera's usual place on the stage, as [x, y, z]. */
export const lens = [-0.8, 1.56, 5.75];

/** A stage turned by `yaw` and set down so that Red's spot is the point x, z. Returns its
 * origin { x, z, yaw } and `at([lx, lz])`, which gives a stage point in world metres. */
export function stageAt(x, z, yaw) {
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw),
    ox = x - (spots.red[0] * cos + spots.red[1] * sin),
    oz = z - (-spots.red[0] * sin + spots.red[1] * cos);
  return {
    x: ox,
    z: oz,
    yaw,
    at: ([lx, lz]) => [ox + lx * cos + lz * sin, oz - lx * sin + lz * cos],
  };
}
/** Chooses how to turn the stage for a fight where the player stands at x, z. The opponent's
 * Sloppymon should appear in the direction `heading` (radians, 0 is south, as a facing). `judge`
 * scores a stage from 0 to `full`; the stage is turned in steps of 20° to either side, all the
 * way round, until one scores `full`, and the best one found is returned otherwise. */
export function chooseStage(x, z, heading, judge, full) {
  // On the stage the opponent stands this way from Red.
  const onStage = Math.atan2(spots.b[0] - spots.red[0], spots.b[1] - spots.red[1]);
  let best = null;
  for (let k = 0; k < 18 && (!best || best.score < full); k++) {
    const turn = ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI) / 9,
      stage = stageAt(x, z, heading - onStage + turn),
      score = judge(stage);
    if (!best || score > best.score) best = { ...stage, score };
  }
  return best;
}
