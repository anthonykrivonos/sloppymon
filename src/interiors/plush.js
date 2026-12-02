// Sewn Kanto toys. One panelled body carries the face; ears, flippers, tails and small wings
// change the outline of each species. Short velour, stitched outlines and inset safety eyes
// distinguish these from the live cast. No coat shells or additional rendering layers.
import { PI, TAU, lit } from './kit.js';
import { dye } from './shell.js';
import { loft } from './sculpt.js';
function dart(r, c, pts, rad = 0.003) {
  r.pipe(c, pts, rad, { seg: 4, steps: Math.max(4, pts.length * 2) });
}
function patch(r, c, outline, z, thick) {
  const P = [],
    N = [],
    I = [],
    n = outline.length;
  for (let i = 0; i < n; i++) {
    const [x, y] = outline[i];
    P.push(x, y, z, x, y, z - thick);
    N.push(0, 0, 1, 0, 0, -1);
  }
  // A convex fan cannot fill a notched tail or wing. Reuse the kit's ear-clipping here.
  r.wall(c, outline, z, { concave: true, stock: c.stock });
  r.wall(lit(c, 0.86), outline, z - thick, { concave: true, stock: c.stock });
  for (let i = 0; i < n; i++) {
    const a = i * 2,
      b = ((i + 1) % n) * 2;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  r.put('matte', P, N, c, I, null, { stock: c.stock });
}
export function plush(r, x, y, z, kind, s = 1, turn = 0) {
  const big = s >= 0.95,
    k = big ? 16 : 10,
    navy = dye('polymer', '#2c2f32'),
    thread = dye('linen', '#5c4341'),
    cream = dye('linen', '#e7dfc7'),
    body = dye(
      'velour',
      { Ickatchu: '#d6b44b', clefairy: '#da9b9c', jigglypuff: '#dfa4ae', seel: '#d3d1c2' }[kind] ||
        '#d9c7ac',
    );
  r.at(
    x,
    y,
    z,
    turn,
    () => {
      const sphere = (c, xx, yy, zz, a, b, d, n = k) =>
        r.ball(c, xx, yy, zz, a, b, d, { seg: n, rings: big ? 6 : 4 });
      const eye = (hand, xx, yy, zz, rad, iris) =>
        r.at(xx, yy, zz - 0.009, hand * 0.44, () => {
          sphere(iris ? cream : thread, 0, 0, 0, rad * 1.08, rad * 1.17, 0.012, 10);
          if (iris) sphere(dye('linen', '#53868a'), 0, 0, 0.006, rad * 0.87, rad * 0.98, 0.011, 12);
          sphere(
            navy,
            0,
            iris ? 0.002 : 0,
            0.009,
            rad * (iris ? 0.55 : 0.84),
            rad * (iris ? 0.72 : 1),
            0.009,
            12,
          );
          if (big && iris)
            sphere(cream, -rad * 0.22, rad * 0.4, 0.017, rad * 0.12, rad * 0.15, 0.0025, 7);
        });
      const mouth = (yy, zz, width) =>
        dart(
          r,
          thread,
          [
            [-width, yy + 0.008, zz - 0.006],
            [-width * 0.55, yy - 0.002, zz],
            [0, yy + 0.004, zz + 0.002],
            [width * 0.55, yy - 0.002, zz],
            [width, yy + 0.008, zz - 0.006],
          ],
          0.0027,
        );
      const soft = (rows, c = body, n = k) => loft(r, c, rows, { sides: n, transport: true });
      if (kind === 'Ickatchu') {
        soft([
          [0, 0.015, -0.018, 0.094, 0.087],
          [0, 0.049, -0.026, 0.138, 0.121],
          [0, 0.145, -0.035, 0.151, 0.143],
          [0, 0.243, -0.019, 0.13, 0.116],
          [0, 0.288, 0, 0.114, 0.1],
          [0, 0.342, 0.021, 0.146, 0.126],
          [0, 0.423, 0.025, 0.159, 0.134],
          [0, 0.487, 0.012, 0.131, 0.114],
          [0, 0.53, -0.006, 0.078, 0.068],
          [0, 0.541, -0.006, 0.017, 0.016],
        ]);
        for (const h of [-1, 1]) {
          const rows = [
            [h * 0.085, 0.47, -0.007, 0.037, 0.032],
            [h * 0.124, 0.529, -0.017, 0.045, 0.033],
            [h * 0.164, 0.61, -0.027, 0.041, 0.029],
            [h * 0.194, 0.676, -0.023, 0.029, 0.022],
          ];
          soft(rows);
          soft(
            [
              rows[3],
              [h * 0.207, 0.714, -0.018, 0.019, 0.014],
              [h * 0.216, 0.745, -0.009, 0.001, 0.001],
            ],
            dye('velour', '#3a3331'),
            10,
          );
          eye(h, h * 0.078, 0.413, 0.136, 0.024, false);
          r.at(h * 0.123, 0.347, 0.1, h * 0.85, () =>
            sphere(dye('velour', '#b74c40'), 0, 0, 0, 0.04, 0.034, 0.011, 12),
          );
          soft(
            [
              [h * 0.093, 0.231, -0.021, 0.046, 0.041],
              [h * 0.131, 0.205, 0.042, 0.046, 0.043],
              [h * 0.119, 0.165, 0.093, 0.027, 0.028],
            ],
            body,
            9,
          );
          sphere(body, h * 0.105, 0.042, 0.069, 0.067, 0.044, 0.094, 10);
        }
        sphere(navy, 0, 0.365, 0.153, 0.012, 0.008, 0.008, 8);
        mouth(0.338, 0.146, 0.037);
        patch(
          r,
          body,
          [
            [0.056, 0.08],
            [0.216, 0.105],
            [0.18, 0.204],
            [0.313, 0.188],
            [0.222, 0.413],
            [0.15, 0.377],
            [0.216, 0.26],
            [0.123, 0.277],
            [0.147, 0.164],
            [0.049, 0.16],
          ],
          -0.112,
          0.03,
        );
        for (const yy of [0.12, 0.177])
          dart(
            r,
            dye('velour', '#886047'),
            [
              [-0.106, yy, -0.13],
              [0, yy + 0.014, -0.171],
              [0.104, yy, -0.133],
            ],
            0.009,
          );
      } else if (kind === 'seel') {
        soft([
          [0, 0.086, -0.311, 0.029, 0.029],
          [0, 0.105, -0.235, 0.085, 0.062],
          [0, 0.111, -0.102, 0.137, 0.092],
          [0, 0.141, 0.028, 0.145, 0.122],
          [0, 0.213, 0.09, 0.115, 0.115],
          [0, 0.292, 0.123, 0.134, 0.128],
          [0, 0.33, 0.151, 0.11, 0.092],
          [0, 0.318, 0.196, 0.07, 0.066],
        ]);
        for (const h of [-1, 1]) {
          eye(h, h * 0.084, 0.313, 0.205, 0.022, false);
          sphere(cream, h * 0.043, 0.258, 0.231, 0.062, 0.041, 0.051, 11);
          soft(
            [
              [h * 0.101, 0.139, 0.006, 0.052, 0.031],
              [h * 0.152, 0.1, 0.026, 0.055, 0.023],
              [h * 0.206, 0.055, 0.069, 0.039, 0.014],
              [h * 0.224, 0.048, 0.094, 0.006, 0.004],
            ],
            body,
            8,
          );
          soft(
            [
              [0, 0.081, -0.258, 0.041, 0.021],
              [h * 0.055, 0.092, -0.328, 0.062, 0.02],
              [h * 0.112, 0.116, -0.355, 0.045, 0.018],
              [h * 0.147, 0.128, -0.353, 0.003, 0.004],
            ],
            body,
            8,
          );
          soft(
            [
              [h * 0.066, 0.252, 0.258, 0.012, 0.011],
              [h * 0.067, 0.222, 0.266, 0.002, 0.002],
            ],
            cream,
            7,
          );
        }
        soft(
          [
            [0, 0.378, 0.14, 0.026, 0.023],
            [0, 0.419, 0.132, 0.016, 0.014],
            [0, 0.462, 0.124, 0.002, 0.002],
          ],
          dye('velour', '#bba989'),
          8,
        );
        sphere(dye('velour', '#c9848a'), 0, 0.23, 0.258, 0.026, 0.017, 0.026, 9);
        sphere(navy, 0, 0.284, 0.267, 0.025, 0.013, 0.01, 10);
      } else {
        const puff = kind === 'jigglypuff',
          width = puff ? 0.203 : 0.191;
        soft([
          [0, 0.024, -0.004, 0.08, 0.068],
          [0, 0.062, -0.008, width * 0.81, 0.111],
          [0, 0.142, -0.013, width, 0.149],
          [0, 0.249, 0.003, width * 1.02, 0.157],
          [0, 0.337, 0.005, width * 0.94, 0.147],
          [0, 0.402, -0.004, width * 0.74, 0.11],
          [0, 0.44, -0.01, 0.066, 0.058],
          [0, 0.448, -0.01, 0.018, 0.014],
        ]);
        for (const h of [-1, 1]) {
          soft(
            [
              [h * 0.089, 0.368, -0.018, 0.059, 0.042],
              [h * 0.129, 0.411, -0.028, 0.05, 0.033],
              [h * 0.158, 0.451, -0.025, 0.035, 0.023],
              [h * 0.174, 0.483, -0.028, 0.025, 0.016],
            ],
            body,
            10,
          );
          soft(
            [
              [h * 0.174, 0.481, -0.028, 0.026, 0.017],
              [h * 0.192, 0.524, -0.033, 0.012, 0.008],
              [h * 0.197, 0.541, -0.038, 0.001, 0.001],
            ],
            dye('velour', puff ? '#8d686e' : '#795c52'),
            8,
          );
          patch(
            r,
            dye('linen', puff ? '#76565c' : '#bf7d79'),
            [
              [h * 0.104, 0.395],
              [h * 0.151, 0.421],
              [h * 0.174, 0.49],
            ],
            -0.0005,
            0.004,
          );
          eye(
            h,
            h * (puff ? 0.103 : 0.083),
            puff ? 0.257 : 0.263,
            puff ? 0.133 : 0.14,
            puff ? 0.049 : 0.021,
            puff,
          );
          sphere(body, h * (width + 0.003), 0.184, 0.018, 0.051, 0.045, 0.05, 9);
          sphere(body, h * 0.103, 0.039, 0.071, 0.061, 0.036, 0.08, 9);
          if (!puff)
            patch(
              r,
              lit(body, 0.85),
              [
                [h * 0.11, 0.195],
                [h * 0.164, 0.267],
                [h * 0.222, 0.294],
                [h * 0.214, 0.25],
                [h * 0.254, 0.244],
                [h * 0.205, 0.199],
                [h * 0.16, 0.174],
              ],
              -0.103,
              0.018,
            );
        }
        // A padded spiral lock, graduated at the tip, and Clefairy's curled tail behind it.
        const curl = [
          [0.067, 0.396, 0.063, 0.021, 0.018],
          [0.073, 0.403, 0.103, 0.034, 0.025],
        ];
        for (let j = 0; j <= 19; j++) {
          const t = j / 19,
            theta = 0.12 + t * TAU * 1.03,
            rad = 0.075 * (1 - t * 0.9),
            yy = 0.395 + Math.sin(theta) * rad * 0.87,
            thick = 0.028 * (1 - t ** 1.7) + 0.0015;
          curl.push([
            0.002 + Math.cos(theta) * rad,
            yy,
            0.14 - 0.052 * Math.max(0, (yy - 0.384) / 0.077) + 0.006 * t,
            thick,
            thick * 0.79,
          ]);
        }
        soft(curl, body, 13);
        mouth(0.214, 0.156, puff ? 0.039 : 0.033);
        if (big)
          for (const hand of [-1, 1])
            for (let j = 0; j < 7; j++) {
              const t = j / 7,
                yy = 0.083 + t * 0.214,
                rr = width * (0.86 + 0.16 * Math.sin(t * PI));
              r.rod(
                lit(body, 0.8),
                [hand * rr, yy, -0.027],
                [hand * (rr + 0.001), yy + 0.009, -0.029],
                0.0014,
                { seg: 4 },
              );
            }
        if (!puff) {
          soft(
            [
              [0.052, 0.112, -0.107, 0.047, 0.041],
              [0.086, 0.115, -0.174, 0.042, 0.04],
              [0.089, 0.156, -0.207, 0.034, 0.031],
              [0.055, 0.188, -0.22, 0.024, 0.025],
              [0.027, 0.176, -0.217, 0.011, 0.011],
            ],
            body,
            10,
          );
          soft(
            [
              [0.017, 0.215, 0.153, 0.008, 0.006],
              [0.018, 0.2, 0.156, 0.001, 0.001],
            ],
            cream,
            6,
          );
        }
      }
      if (big) {
        // A real folded maker's label projects from the side seam, not from the face.
        r.box(cream, 0.13, 0.071, -0.074, 0.059, 0.004, 0.039, { rz: -0.32, ry: 0.31, r: 0 });
        r.box(dye('linen', '#7f7466'), 0.148, 0.074, -0.075, 0.016, 0.004, 0.007, {
          ry: 0.31,
          r: 0,
        });
      }
      r.blot(0, 0, 0.19, { a: 0.19, y: 0.006 });
    },
    s,
  );
}
