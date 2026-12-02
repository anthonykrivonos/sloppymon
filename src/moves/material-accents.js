// Ink identifies a move at handheld size. These gestures supply the moving material underneath:
// a crest with a dark face and a rolling lip, flame with lift, tumbling stone, leaves and ice.
import {
  UP,
  add,
  sub,
  mul,
  mid,
  hue,
  PUFF,
  TONGUE,
  ALONG,
  DROP,
  BUBBLE,
  LEAF,
  CRYSTAL,
} from '../render/effect-kit.js';
export function materialAccent(name, e, g) {
  const { a, b, k, body, light, wind, flight, tail, land, route, move, line, low, landed } = g;
  const N = low ? 4 : 7;
  if (name === 'Surf') {
    // Pin the bottom to terrain and fold a separate foam lip over the face; read it in 3D.
    for (let i = 0; i < N; i++) {
      const q = (i + 0.32) / N,
        floor = e.floorFrom + (e.floor - e.floorFrom) * q,
        f = mid(a, b, q);
      f[1] = floor + 0.04;
      const top = move(f, 0, k * (0.9 + 1.55 * Math.sin(Math.PI * q)), k * 0.32),
        curl = move(top, 0, -k * 0.17, k * 0.51);
      const t = wind + q * flight,
        life = flight * 0.88;
      line(f, top, t, life, k * 0.95, '#277b9b', 0.9);
      line(top, curl, t, life, k * 0.43, '#9cd6dc', 0.9);
      e.sprite({
        at: curl,
        t,
        life,
        v: move([0, 0, 0], 0, 0.1, k * 0.62),
        size: k * 0.33,
        grow: k * 0.55,
        shape: PUFF,
        cover: 0.86,
        own: 0.45,
        c0: hue('#e7f4e1', 1, 0.81),
      });
    }
  } else if (['Flamethrower', 'Fire Blast', 'Ember', 'Dragon Rage'].includes(name)) {
    const wide = name === 'Fire Blast',
      kind = name === 'Ember',
      dragon = name === 'Dragon Rage',
      count = kind ? 3 : N + 2;
    for (let i = 0; i < count; i++) {
      const q = (i + 0.3) / count,
        sign = i % 2 ? 1 : -1,
        pos = route(q, 0.34 * sign),
        t = wind + q * flight,
        col = dragon ? (i % 2 ? '#3279be' : '#36b79a') : i % 2 ? '#e85727' : '#ef9b36';
      e.sprite({
        at: pos,
        v: move([0, 0, 0], sign * 0.22, k * 0.95, k * 2.8),
        a: [0, k * 2.1, 0],
        t,
        life: kind ? 0.18 : flight * 0.9,
        shape: i % 3 ? PUFF : TONGUE,
        lie: i % 3 ? 0 : ALONG,
        param: 0.19,
        size: k * (kind ? 0.24 : 0.32 + 0.36 * q),
        grow: k * (kind ? 0.09 : 0.62 + 0.32 * q),
        cover: 0.86,
        own: 0.78,
        c0: hue(col, 1.22, 0.9),
        c1: hue(dragon ? '#527e98' : '#9b402e', 1, 0),
      });
    }
    if (wide && landed)
      for (const [u, z] of [
        [0, 1.55],
        [-1.35, 0.25],
        [1.35, 0.25],
        [-0.93, -1.14],
        [0.93, -1.14],
      ]) {
        const tip = move(b, u * k * 0.45, z * k, u * k * 0.86);
        line(b, tip, land, tail * 0.87, k * 0.43, '#e86c29', 0.96);
        line(b, tip, land, tail * 0.68, k * 0.16, '#f9d77e', 0.88);
      }
  } else if (['Ice Beam', 'Blizzard', 'Rock Slide'].includes(name)) {
    const rock = name === 'Rock Slide',
      beam = name === 'Ice Beam',
      count = rock ? 3 : 4;
    for (let i = 0; i < count; i++) {
      const z = i - (count - 1) / 2,
        T = flight * (1 - i * 0.055),
        from = move(a, z * k * (beam ? 0.12 : 0.39), k * (beam ? 0.04 : 0.35) * z),
        to = move(b, 0.16 * k * z, 0.12 * k * z),
        L = k * (rock ? 0.53 : beam ? 0.53 : 0.35);
      e.piece({
        at: from,
        ...e.throwTo(from, to, T, k * (rock ? 0.38 : beam ? 0.03 : 0.58)),
        t: wind + flight - T,
        life: T,
        scale: rock ? [L * 1.12, L * 0.92, L] : [L, L * 0.52, L * 0.63],
        form: rock ? 0 : CRYSTAL,
        pointed: !rock,
        spin: (i % 2 ? 1 : -1) * (rock ? 5 : 2),
        tint: hue(i % 2 ? body : light),
        own: rock ? 0 : 0.34,
      });
    }
  } else if (['Vine Whip', 'Razor Leaf', 'Petal Dance'].includes(name)) {
    const vine = name === 'Vine Whip';
    for (let i = 0; i < N; i++) {
      const q = (i + 0.5) / N,
        sign = i % 2 ? 1 : -1,
        pos = route(q, sign * 0.4);
      if (vine) {
        const tip = move(pos, sign * k * 0.26, k * 0.3, -k * 0.28);
        line(pos, tip, wind + q * flight, flight * 0.67, k * 0.11, '#518242', 0.9);
      } else {
        const from = move(a, sign * k * 0.15, sign * k * 0.11),
          to = move(b, sign * k * 0.26, k * 0.13 * sign),
          T = flight * (1 - 0.045 * (i % 3));
        e.sprite({
          at: from,
          ...e.bendTo(
            from,
            to,
            T,
            move([0, 0, 0], sign * k * (0.7 + 0.18 * i), k * (0.29 + 0.13 * i)),
          ),
          t: wind + flight - T,
          life: T,
          size: k * (name === 'Razor Leaf' ? 0.5 : 0.39),
          angle: sign * 0.8,
          spin: sign * 4.2,
          param: 3,
          shape: LEAF,
          cover: 0.95,
          own: 0.48,
          c0: hue(i % 2 ? body : light, 1, 0.97),
          c1: hue(body, 1, 0.77),
        });
      }
    }
  } else if (['Bubble Beam', 'Water Gun', 'Hydro Pump'].includes(name)) {
    const bubble = name === 'Bubble Beam',
      pump = name === 'Hydro Pump';
    for (let i = 0; i < N; i++) {
      const q = (i + 0.4) / N,
        z = i % 2 ? 1 : -1,
        from = move(a, z * k * 0.11, 0),
        to = move(b, z * k * 0.25, k * 0.12 * z),
        T = flight * (1 - 0.35 * q);
      e.sprite({
        at: from,
        ...e.throwTo(from, to, T, k * (pump ? 0.23 : 0.12)),
        t: wind + flight - T,
        life: T,
        shape: bubble ? BUBBLE : DROP,
        size: k * (bubble ? 0.38 : pump ? 0.25 : 0.13),
        grow: k * (bubble ? 0.5 : pump ? 0.46 : 0.19),
        own: 0.62,
        cover: 0.84,
        c0: hue(i % 2 ? body : light, 1.14, 0.88),
        c1: hue(light, 1, 0.62),
      });
    }
  } else if (name === 'Thunderbolt' || name === 'Thunder Shock') {
    const wide = name === 'Thunderbolt',
      count = wide ? 6 : 4;
    let prev = a;
    for (let i = 1; i <= count; i++) {
      const q = i / count,
        sign = i % 2 ? 1 : -1,
        next =
          i === count ? b : move(mid(a, b, q), sign * k * 0.36, sign * k * (wide ? 0.71 : 0.38));
      line(
        prev,
        next,
        wind + ((i - 1) * flight) / count,
        flight * 0.86,
        k * (wide ? 0.21 : 0.13),
        '#e4b447',
        0.94,
      );
      if (wide)
        line(
          prev,
          next,
          wind + ((i - 1) * flight) / count,
          flight * 0.71,
          k * 0.079,
          '#fbecaa',
          0.88,
        );
      prev = next;
    }
  }
}
