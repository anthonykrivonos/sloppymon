// Each image is one original rendering of our own rig in a single, fixed camera direction.
// The build converts its bounds to actual field metres using fitCreature. Frame a PAIR, not
// the individual subjects: the projected floor, lens and metres per pixel never move.
import { copy } from '../locales/battle/index.js';

export function evolutionFraming(plates, aspect = 1.55) {
  const left = Math.min(...plates.map((p) => p.box[0])),
    right = Math.max(...plates.map((p) => p.box[0] + p.box[2])),
    top = Math.max(...plates.map((p) => p.box[1])),
    bottom = Math.min(...plates.map((p) => p.box[1] - p.box[3])),
    h = Math.max(top - bottom, (right - left) / aspect, 0.01) * 1.22,
    w = h * aspect,
    x0 = (right + left - w) / 2,
    y1 = (top + bottom + h) / 2;
  const xy = (x, y) => [(x - x0) / w, (y1 - y) / h];
  return {
    metres: [w, h],
    floor: xy(0, 0),
    centers: plates.map((p) => xy(...p.at)),
    rects: plates.map(({ box: [x, y, ww, hh] }) => [...xy(x, y), ww / w, hh / h]),
  };
}

let full,
  tail = Promise.resolve();
const loaded = new Map();
// Most static servers accept byte ranges: download only the two species that actually change.
// Serialize the first reads so a server ignoring Range supplies its whole book only ONCE. The
// portable edition reads its embedded copy. No asset request at boot, on damage or in Standard.
function fetchPlate(doc, name) {
  if (!loaded.has(name)) {
    const load = async () => {
      if (!full) {
        const inline = doc.getElementById('ev-local-plates');
        if (inline) full = JSON.parse(inline.textContent);
      }
      if (full) return full[name];
      const bytes =
          typeof __EVENT_PLATE_RANGES__ === 'undefined' ? null : __EVENT_PLATE_RANGES__[name],
        ctrl = new AbortController(),
        timeout = setTimeout(() => ctrl.abort(), 2200);
      try {
        const r = await fetch('./event-plates.json', {
          signal: ctrl.signal,
          headers: bytes ? { Range: `bytes=${bytes[0]}-${bytes[1]}` } : {},
        });
        if (!r.ok) throw Error('Missing plate');
        const data = await r.json();
        if (r.status === 206) {
          if (data.name !== name) throw Error('Mismatched edition');
          return data;
        }
        full = data;
        return full[name];
      } finally {
        clearTimeout(timeout);
      }
    };
    const pending = tail.then(load).catch(() => {
      loaded.delete(name);
      return null;
    });
    loaded.set(name, pending);
    tail = pending.then(() => {});
  }
  return loaded.get(name);
}
export async function preparePlates(doc, from, to) {
  const pair = await Promise.all([fetchPlate(doc, from), fetchPlate(doc, to)]);
  if (!pair.every(Boolean)) return null;
  const { centers, rects, metres } = evolutionFraming(pair);
  try {
    const images = await Promise.all(
      pair.map(async (p, i) => {
        const layer = doc.createElement('span');
        layer.className = 'ev-exposure';
        const img = doc.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        img.draggable = false;
        img.src = 'data:image/webp;base64,' + p.webp;
        const [l, t, w, h] = rects[i];
        for (const [key, v] of Object.entries({ left: l, top: t, width: w, height: h }))
          img.style[key] = (100 * v).toFixed(4) + '%';
        await img.decode();
        layer.append(img);
        return layer;
      }),
    );
    const unit = [5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02].find((n) => n <= 0.23 * metres[0]) || 0.01;
    return {
      images,
      centers,
      rule: {
        width: (100 * unit) / metres[0],
        label:
          unit < 1
            ? copy('evolutionPlates.ruleCentimetres', { length: Math.round(unit * 100) })
            : copy('evolutionPlates.ruleMetres', { length: unit }),
      },
    };
  } catch {
    return null;
  }
}
