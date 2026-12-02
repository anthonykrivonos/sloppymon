// Specification of the material a part is cut from, not a lookup by paint colour. Feature
// sizes are metres. A flow is along the board, brushing, course or warp, in the part's space.
import { surface } from '../render/surfaces.js';

const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1],
  NONE = [0, 0, 0];
function stock(kind, size, finish, flow = NONE, thin = 0, glow = 0) {
  return { surf: surface(kind, { size, finish, thin }), flow, glow };
}
export const STOCK = Object.freeze({
  paint: stock('paint', 0.0027, 0.32),
  enamel: stock('paint', 0.002, 0.72),
  lacquer: stock('paint', 0.0012, 0.96),
  hewn: stock('rock', 0.012, 0.72),
  plaster: stock('plaster', 0.008, 0.15),
  grout: stock('plaster', 0.0035, 0.06),
  board: stock('wood', 0.12, 0.5, X),
  endgrain: stock('wood', 0.09, 0.47, Y),
  tile: stock('tile', 0.3, 0.62, Z),
  brick: stock('brick', 0.24, 0.18, Y),
  ashlar: stock('stone', 0.65, 0.3, Y),
  paving: stock('stone', 0.48, 0.47, Z),
  granite: stock('rock', 0.047, 0.44),
  marble: stock('rock', 0.018, 0.94),
  lapis: stock('rock', 0.021, 0.84),
  cast: stock('metal', 0.019, 0.46, Y),
  crag: stock('rock', 0.13, 0.2),
  earth: stock('soil', 0.034, 0.12),
  gravel: stock('soil', 0.021, 0.3),
  brushed: stock('metal', 0.014, 0.54, X),
  brass: stock('metal', 0.009, 0.71, X),
  linen: stock('cloth', 0.0017, 0.27, X),
  velour: stock('fur', 0.0033, 0.4, Y, 0.1),
  drape: stock('cloth', 0.0023, 0.22, Y, 0.26),
  canvas: stock('cloth', 0.0031, 0.18, Y),
  tatami: stock('cloth', 0.0055, 0.12, Z),
  hide: stock('leather', 0.0045, 0.42),
  // Bare skin: soft and dry, with a little light through it.
  skin: stock('skin', 0.004, 0.3, NONE, 0.14),
  rubber: stock('plastic', 0.005, 0.07),
  polymer: stock('plastic', 0.0026, 0.38),
  porcelain: stock('paint', 0.0013, 0.92),
  paper: stock('plaster', 0.0008, 0.14, NONE, 0.09),
  bark: stock('bark', 0.034, 0.21, Y),
  leaf: stock('leaf', 0.086, 0.47, Y, 0.65),
  petal: stock('leaf', 0.027, 0.27, Y, 0.8),
  fossil: stock('rock', 0.009, 0.42),
  // Window sheets in both rooms and halls use continuous vertex alpha in a noncasting pass.
  // 'clear' is for a thin solid drawn in the opaque batch, such as broken bottle glass.
  pane: stock('glass', 0.012, 0.93),
  clear: stock('glass', 0.012, 0.88, NONE, 0.9),
  crystal: stock('glass', 0.025, 0.69),
  litglass: stock('glass', 0.006, 0.82, NONE, 0.08, 0.82),
  flame: stock('ember', 0.046, 0.33, Y, 0.55, 1),
  blackout: stock('paint', 0.003, 0.08),
  air: stock('mist', 0.1, 0.05, NONE, 1),
});

// A named stock can be attached to a tint or supplied on the primitive. The primitive wins.
// The named layer is a drawn effect or physical finish, never inferred from RGB.
export function stockOf(layer, choice) {
  if (choice) {
    if (!Object.hasOwn(STOCK, choice)) throw new Error(`Unknown interior stock: ${choice}`);
    return STOCK[choice];
  }
  const base = layer?.split(':')[0];
  if (base === 'glass') return STOCK.pane;
  if (base === 'glow') return /:(flame|lava|wisp)$/.test(layer) ? STOCK.flame : STOCK.litglass;
  if (base === 'halo' || base === 'shade') return STOCK.air;
  return base === 'gloss' ? STOCK.enamel : STOCK.paint;
}
