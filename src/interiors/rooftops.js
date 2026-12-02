// Celadon beyond the store's parapet: chimney stacks cut the ridge lines, copper tanks catch
// the sky, and actual window reveals give the skyline parallax when Red walks along the rail.
import { TAU, dice } from './kit.js';
import { dye } from './shell.js';

export function skyline(r, north) {
  const random = dice(48);
  for (const row of [1, 0]) {
    let left = -20;
    for (let i = 0; left < 20; i++) {
      const w = 1.8 + random() * 1.7,
        d = 1.35 + random() * 0.9,
        x = left + w / 2,
        z = north - 4.4 - row * 5.8 - random() * 0.7,
        top = 1.55 + random() * 1.8 + row * 0.6,
        c = dye('plaster', ['#c4bdae', '#a8b8b4', '#abaeac', '#d2c2ac'][i % 4]),
        roof = dye('tile', ['#778788', '#8a7667', '#847f73', '#707e80'][i % 4]),
        face = z + d / 2;
      left += w + 0.17 + random() * 0.53;
      r.box(c, x, -0.5, z, w, top + 0.5, d, { r: 0.016 });
      if (i % 3) {
        const slope = 0.44 + random() * 0.17,
          run = d / 2 + 0.095,
          rise = run * Math.tan(slope);
        for (const side of [-1, 1])
          r.box(
            roof,
            x,
            top + rise / 2 - 0.03,
            z + (side * run) / 2,
            w + 0.17,
            0.09,
            run / Math.cos(slope),
            { r: 0.008, rx: side * slope, flow: [0, 0, 1] },
          );
        r.box(dye('brushed', '#827e71'), x, top + rise, z, w + 0.18, 0.09, 0.13, { r: 0.018 });
        r.box(
          dye('brick', '#a48e7c'),
          x + w * 0.24,
          top + 0.11,
          z - 0.11,
          0.29,
          rise + 0.25,
          0.28,
          { r: 0.008 },
        );
      } else {
        r.box(dye('paving', '#918d84'), x, top, z, w + 0.12, 0.095, d + 0.12, { r: 0.009 });
        const tx = x + w * 0.21,
          k = dye('brushed', '#92928a');
        for (const sx of [-1, 1])
          for (const sz of [-1, 1])
            r.box(k, tx + sx * 0.18, top + 0.09, z + sz * 0.17, 0.038, 0.21, 0.038, { r: 0 });
        r.cyl(k, tx, top + 0.29, z, 0.31, 0.52, { seg: 14, b: 0.018 });
        r.lathe(
          k,
          tx,
          top + 0.81,
          z,
          [
            [0.34, 0],
            [0.3, 0.04],
            [0.035, 0.11],
            [0, 0.11],
          ],
          { seg: 14 },
        );
        r.pipe(
          k,
          [
            [tx + 0.3, top + 0.65, z],
            [tx + 0.38, top + 0.59, z],
            [tx + 0.38, top + 0.13, z],
            [x + w * 0.49, top + 0.1, z],
          ],
          0.017,
          { steps: 8, seg: 5 },
        );
      }
      const n = Math.max(2, Math.floor(w / 0.69));
      for (let j = 0; j < n; j++)
        for (let f = 0; f < 2; f++) {
          const xx = x + ((j + 0.5) / n - 0.5) * w,
            yy = top - 0.5 - f * 0.67;
          r.box(dye('paint', '#777f7c'), xx, yy - 0.2, face, 0.4, 0.43, 0.068, { r: 0.005 });
          r.panel(dye('crystal', j % 3 ? '#abc0c3' : '#9da7a7'), xx, yy, 0.34, 0.36, face + 0.036);
          r.box(dye('granite', '#c8c3b5'), xx, yy - 0.23, face + 0.036, 0.45, 0.052, 0.102, {
            r: 0.005,
          });
        }
      if (i % 4 === 1) {
        r.rod(dye('brushed', '#7b807c'), [x - 0.4, top, z], [x - 0.4, top + 1.24, z], 0.014, {
          seg: 5,
        });
        for (let j = 0; j < 3; j++)
          r.rod(
            dye('brushed', '#7b807c'),
            [x - 0.4 - 0.22 + j * 0.03, top + 0.97 + j * 0.085, z],
            [x - 0.4 + 0.22 - j * 0.03, top + 0.97 + j * 0.085, z],
            0.008,
            { seg: 4 },
          );
      }
    }
  }
}

// A parasol has a hub, a stretcher under each rib, and a seamed cloth gore with a hanging
// valance. At the edge the cloth sags between its eight rib tips.
export function parasol(r, x, z, colour) {
  const metal = dye('brushed', '#a0a09a'),
    cloth = dye('canvas', colour),
    seam = dye('linen', '#cbbda0'),
    hub = 2.42,
    R = 1.18,
    hem = 2.01;
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8,
      b = ((i + 1) * TAU) / 8,
      m = (a + b) / 2;
    const pt = (q, rad, y) => [x + Math.cos(q) * rad, y, z + Math.sin(q) * rad],
      p0 = [x, hub, z],
      p1 = pt(a, R, hem),
      pm = pt(m, R * 0.935, hem - 0.057),
      p2 = pt(b, R, hem),
      v = [
        ...p0,
        ...p1,
        ...pm,
        ...p2,
        ...pt(a, R, hem - 0.08),
        ...pt(m, R * 0.935, hem - 0.14),
        ...pt(b, R, hem - 0.08),
      ],
      n = [0, 1, 0];
    for (const q of [a, m, b]) n.push(0.3 * Math.cos(q), 0.94, 0.3 * Math.sin(q));
    for (const q of [a, m, b]) n.push(Math.cos(q), 0.07, Math.sin(q));
    r.put('matte', v, n, cloth, [0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3], null, {
      stock: 'canvas',
      flow: [Math.cos(m), -0.27, Math.sin(m)],
    });
    r.rod(seam, p0, p1, 0.005, { seg: 5, flow: [0, 1, 0] });
    r.rod(metal, [x, 2.04, z], pt(a, 0.64, 2.195), 0.011, { seg: 5 });
    r.ball(metal, p1[0], hem, p1[2], 0.022, 0.017, 0.022, { seg: 7, rings: 4 });
  }
  r.puck(metal, x, hub - 0.01, z, 0.043, 0.055, { seg: 10, r: 0.008 });
}
