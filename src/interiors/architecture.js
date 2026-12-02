// The top of a room is architecture, not the black outside of the set. A gently raked
// ceiling keeps the fixed cutaway camera underneath it without putting a south wall back.
// Nothing here contributes to collision or changes the real scene lights.
export function overhead(r, { hw, north, south, h, open }, dye) {
  if (open) return;
  const a = r.address || {},
    kind = a.kind || 'cottage',
    id = a.id || '',
    gym = a.town,
    industry =
      ['silph', 'lab', 'center', 'mart', 'department'].includes(kind) ||
      /bike|game-corner|pokemon-lab/.test(id) ||
      (kind === 'gym' && ['vermilion', 'cinnabar', 'cerulean'].includes(gym)),
    masonry =
      ['league', 'museum', 'tower'].includes(kind) ||
      (kind === 'gym' && ['pewter', 'viridian'].includes(gym)),
    ruin = kind === 'mansion',
    green = kind === 'gym' && gym === 'celadon',
    span = south - north,
    rise = Math.max(0.19, 5.08 - h),
    roof = (z) => h + 0.096 + (rise * (z - north)) / span,
    paper = dye(
      'plaster',
      ruin ? '#78736b' : masonry ? '#c0b8a6' : industry ? '#d2d2c9' : '#cfc6ae',
    ),
    edge = dye(
      industry || green ? 'brushed' : masonry ? 'granite' : 'board',
      ruin ? '#493c32' : industry ? '#acb0a9' : green ? '#747e70' : masonry ? '#b3a995' : '#8e7255',
    );
  // This is the camera-side cutaway of the interior rig. Its lath and joists receive light,
  // but must not blanket the entire room in the shadow of the key above the ceiling.
  const ceiling = { castShadow: false };
  r.flat(
    paper,
    [
      [-hw, north],
      [hw, north],
      [hw, south + 0.8],
      [-hw, south + 0.8],
    ],
    (x, z) => [x, roof(z), z],
    [0, -1, rise / span],
    ceiling,
  );
  for (const s of [-1, 1])
    r.side(
      paper,
      [
        [north, h],
        [south + 0.2, h],
        [south + 0.2, roof(south + 0.2)],
        [north, roof(north)],
      ],
      s * hw,
      -s,
      ceiling,
    );
  const inclination = -Math.atan2(rise, span);
  for (let z = north + 0.2, j = 0; z < south; z += industry ? 1.23 : masonry ? 2.34 : 1.93, j++) {
    const w = industry ? 0.024 : masonry ? 0.18 : 0.122,
      drop = industry ? 0.025 : masonry ? 0.15 : 0.136;
    r.box(edge, 0, roof(z) - drop, z, hw * 2, drop + 0.014, w, {
      rx: inclination,
      r: industry ? 0 : 0.008,
      ...ceiling,
    });
    if (masonry)
      r.box(dye('granite', '#d0c7b2'), 0, roof(z) - drop - 0.024, z, hw * 2, 0.025, w + 0.036, {
        r: 0.004,
        rx: inclination,
        ...ceiling,
      });
    if (!industry && !masonry)
      for (const s of [-1, 1])
        r.box(edge, s * (hw - 0.08), roof(z) - 0.25, z, 0.148, 0.22, w * 0.96, {
          r: 0.006,
          ...ceiling,
        });
  }
  if (industry || green)
    for (let x = -hw + 0.61; x < hw; x += 1.23)
      r.box(
        edge,
        x,
        roof((north + south) / 2) - 0.025,
        (north + south) / 2,
        0.019,
        0.02,
        Math.hypot(span, rise),
        { r: 0, rx: inclination, ...ceiling },
      );
  const rim = dye('brushed', industry ? '#909a9b' : '#827962');
  if (industry)
    for (const x of [-hw * 0.53, hw * 0.53])
      for (const z of [north + 1.5, north + 5.1]) {
        const y = roof(z) - 0.12;
        // The practical represents these luminaires. Don't project the backs of its own
        // ceiling fittings as two dark rectangles on the opposite wall.
        r.box(rim, x, y, z, 1.37, 0.071, 0.285, { r: 0.012, ...ceiling });
        r.box(dye('porcelain', '#d8dbd4'), x, y - 0.014, z, 1.28, 0.024, 0.232, {
          r: 0.008,
          ...ceiling,
        });
        r.rect(dye('litglass', '#e3e9df', 'raw', 1.1), x, z, 1.19, 0.18, y - 0.017, { m: 'glow' });
      }
  else if (!ruin && !green && !masonry && h < 4.35) {
    // A spun shade at the kitchen/dining end, with its socket and suspension visible.
    const x = -hw * 0.4,
      z = north + 1.44,
      y = roof(z) - 0.47;
    r.cyl(rim, x, roof(z) - 0.064, z, 0.073, 0.043, { seg: 14, b: 0.008 });
    r.rod(dye('rubber', '#57534a'), [x, y + 0.13, z], [x, roof(z) - 0.04, z], 0.008, { seg: 6 });
    r.lathe(
      dye('enamel', '#707e73'),
      x,
      y,
      z,
      [
        [0.185, 0],
        [0.195, 0.012],
        [0.171, 0.037, 's'],
        [0.104, 0.108, 's'],
        [0.038, 0.141],
        [0.026, 0.165],
      ],
      { seg: 24 },
    );
    r.lathe(
      dye('porcelain', '#e3d9bb'),
      x,
      y + 0.003,
      z,
      [
        [0.181, 0],
        [0.158, 0.022],
        [0.083, 0.072],
        [0.025, 0.11],
      ],
      { seg: 24 },
    );
    r.ball(dye('litglass', '#f4dfb0', 'raw', 1.05), x, y + 0.029, z, 0.038, 0.046, 0.038, {
      seg: 12,
      rings: 6,
      m: 'glow',
    });
  }
}
