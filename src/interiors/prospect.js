// Scenery beyond a north window. Two original, mipmapped cylindrical strips move at different
// depths as the camera moves: distant terrain/townscape and a nearer stand of trees. The atlas
// is made locally once; there are no image files or frame-dependent texture uploads.
import * as T from 'three';
const W = 1024,
  H = 224,
  styles = 3;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function seed(s) {
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function hash(x, y, s = 0) {
  let n = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ s) >>> 0;
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, cols, rows, offset) {
  x = (x * cols) / W;
  y = (y * rows) / H;
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v),
    at = (p, q) => hash(((p % cols) + cols) % cols, q, offset);
  return (
    (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
    (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
  );
}
let atlases;
function panoramas() {
  if (atlases) return atlases;
  const distant = new Uint8Array(W * H * styles * 4),
    grove = new Uint8Array(distant.length);
  for (let band = 0; band < styles; band++) {
    const rnd = seed(7945 + band * 1063),
      off = band * H;
    const dot = (buf, x, y, col, a = 1) => {
      x = Math.floor(x);
      y = Math.floor(y);
      if (y < 0 || y >= H || a <= 0) return;
      const k = 4 * ((y + off) * W + (((x % W) + W) % W)),
        old = buf[k + 3] / 255,
        alpha = a + old * (1 - a);
      for (let c = 0; c < 3; c++) buf[k + c] = (col[c] * a + buf[k + c] * old * (1 - a)) / alpha;
      buf[k + 3] = alpha * 255;
    };
    const line = (buf, ax, ay, bx, by, w, c) => {
      const len = Math.hypot(bx - ax, by - ay) || 1,
        steps = Math.ceil(len * 1.25);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps,
          x = ax + (bx - ax) * t,
          y = ay + (by - ay) * t,
          rad = w * 0.5;
        for (let v = Math.floor(y - rad); v <= Math.ceil(y + rad); v++)
          for (let u = Math.floor(x - rad); u <= Math.ceil(x + rad); u++) {
            const a = clamp(rad + 0.6 - Math.hypot(u + 0.5 - x, v + 0.5 - y), 0, 1);
            dot(buf, u, v, c, a);
          }
      }
    };
    const polygon = (pts, col, texture) => {
      const minX = Math.floor(Math.min(...pts.map((p) => p[0]))),
        maxX = Math.ceil(Math.max(...pts.map((p) => p[0]))),
        minY = Math.floor(Math.min(...pts.map((p) => p[1]))),
        maxY = Math.ceil(Math.max(...pts.map((p) => p[1])));
      for (let y = minY; y <= maxY; y++)
        for (let x = minX; x <= maxX; x++) {
          let inside = false;
          for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
            const a = pts[i],
              b = pts[j];
            if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0])
              inside = !inside;
          }
          if (inside) {
            const k = texture ? texture(x, y) : 1;
            dot(distant, x, y, [col[0] * k, col[1] * k, col[2] * k]);
          }
        }
    };
    const crown = (buf, cx, cy, rx, ry, col, key, opaque) => {
      const x0 = Math.floor(cx - rx),
        x1 = Math.ceil(cx + rx),
        y0 = Math.floor(cy - ry),
        y1 = Math.ceil(cy + ry);
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const tx = (x + 0.5 - cx) / rx,
            ty = (y + 0.5 - cy) / ry,
            d = tx * tx + ty * ty,
            q = hash(x % W, y, key),
            r = hash((x / 2) | 0, (y / 2) | 0, key + 7);
          if (d > 1 - 0.28 * r || (!opaque && d > 0.55 && q > 0.79)) continue;
          const k =
            0.67 +
            0.25 * Math.sqrt(Math.max(0, 1 - d)) +
            0.13 * ty -
            0.13 * tx +
            0.16 * q +
            0.1 * r;
          dot(
            buf,
            x,
            y,
            col.map((v) => v * k),
            clamp((1 - d) * 7, 0, 1),
          );
        }
    };
    const tree = (buf, x, y, size, near) => {
      const species = rnd(),
        light = near ? 1 : 0.84,
        tone = (v) => v * light + (near ? 0 : 27),
        base = [tone(50 + 30 * species), tone(78 + 19 * species), tone(51 + 9 * species)],
        wood = near ? [83, 77, 61] : [95, 103, 89],
        key = Math.floor(rnd() * 999999);
      const twig = (ax, ay, len, theta, depth) => {
        const bx = ax + Math.cos(theta) * len,
          by = ay + Math.sin(theta) * len;
        line(buf, ax, ay, bx, by, Math.max(0.5, len * 0.11), wood);
        if (depth <= 1) {
          for (let a = 0; a < 5; a++) {
            const q = rnd() * Math.PI * 2,
              sz = size * (0.075 + 0.07 * rnd());
            crown(
              buf,
              bx + Math.cos(q) * sz * 0.64,
              by + Math.sin(q) * sz * 0.64,
              sz,
              sz * (0.67 + 0.28 * rnd()),
              base.map((c) => c * (0.85 + 0.32 * rnd())),
              key + a,
              false,
            );
          }
        }
        if (!depth) return;
        twig(bx, by, len * (0.54 + 0.19 * rnd()), theta - 0.3 - rnd() * 0.51, depth - 1);
        twig(bx, by, len * (0.54 + 0.2 * rnd()), theta + 0.27 + rnd() * 0.5, depth - 1);
        if (depth >= 2) twig(bx, by, len * 0.65, theta + (rnd() - 0.5) * 0.38, depth - 1);
      };
      twig(x, y, size * 0.32, 1.5 + (rnd() - 0.5) * 0.23, 3);
    };
    // Air, a soft cloud field, mountain ridges and successively less hazy tree lines.
    for (let x = 0; x < W; x++) {
      const t = (x / W) * 2 * Math.PI,
        ridge =
          98 +
          10 * Math.sin(t * 3 + 0.4) +
          8 * Math.sin(t * 7) +
          9 * noise(x, 1, 29, 1, 327 + band),
        low = 82 + 8 * Math.sin(t * 5 + 0.8) + 4 * Math.sin(t * 11) + 7 * noise(x, 2, 43, 1, 621),
        edge = 62 + 5 * Math.sin(t * 8) + 7 * noise(x, 3, 67, 1, 344);
      for (let y = 0; y < H; y++) {
        let col;
        const grad = clamp((y - 85) / 137, 0, 1),
          grain = hash(x, y, 114) * 0.8;
        if (y > ridge) {
          const cloud =
            clamp(
              (noise(x, y, 9, 4, 751) +
                0.43 * noise(x, y, 23, 10, 139) +
                0.16 * noise(x, y, 61, 27, 257) -
                0.71) *
                2.8,
              0,
              1,
            ) *
            (0.75 - 0.39 * grad);
          col = [197 - 56 * grad, 211 - 30 * grad, 218 - 9 * grad].map(
            (v, c) => v + (239 - c * 2 - v) * cloud + grain,
          );
        } else if (y > low) {
          const a = noise(x, y, 76, 31, 834);
          col = [141 + 13 * a, 159 + 11 * a, 161 + 12 * a];
        } else if (y > edge) {
          const a = noise(x, y, 114, 41, 273),
            b = noise(x, y, 42, 18, 76);
          col = [99 + 22 * a + 10 * b, 123 + 24 * a + 9 * b, 106 + 22 * a + 7 * b];
        } else {
          const a = noise(x, y, 37, 19, 99) + 0.4 * noise(x, y, 173, 47, 44);
          col = [99 + 27 * a, 120 + 25 * a, 79 + 24 * a];
        }
        dot(distant, x, y, col);
      }
    }
    for (let i = 0; i < 31; i++)
      tree(distant, (i * W) / 31 + rnd() * 15, 52 + rnd() * 10, 17 + rnd() * 18, false);
    if (band === 1) {
      for (let i = 0; i < 22; i++) {
        const x = (i * W) / 22 + rnd() * 12,
          yy = 58 + rnd() * 9,
          ww = 17 + rnd() * 25,
          hh = 30 + rnd() * 48,
          e = ww * 0.19,
          shade = rnd() * 19;
        polygon(
          [
            [x, yy],
            [x + ww, yy],
            [x + ww, yy + hh],
            [x, yy + hh],
          ],
          [142 + shade, 152 + shade, 151 + shade],
        );
        polygon(
          [
            [x + ww, yy],
            [x + ww + e, yy + 2],
            [x + ww + e, yy + hh + 2],
            [x + ww, yy + hh],
          ],
          [111 + shade, 127 + shade, 128 + shade],
        );
        for (let j = 4; j < hh - 3; j += 5)
          for (let k = 2; k < ww - 3; k += 5)
            polygon(
              [
                [x + k, yy + j],
                [x + k + 3, yy + j],
                [x + k + 3, yy + j + 2.8],
                [x + k, yy + j + 2.8],
              ],
              [101 + shade, 122 + shade, 126 + shade],
            );
        line(distant, x - 0.5, yy + hh, x + ww, yy + hh, 1.5, [177, 180, 168]);
        if (i % 3 === 0) {
          polygon(
            [
              [x + 4, yy + hh],
              [x + 13, yy + hh],
              [x + 13, yy + hh + 6],
              [x + 4, yy + hh + 6],
            ],
            [133, 145, 142],
          );
          line(distant, x + 8, yy + hh + 6, x + 8, yy + hh + 14, 1, [118, 130, 128]);
        }
      }
    }
    const roof = (x, y, w, h) => {
      const d = w * 0.25,
        tone = rnd(),
        wall = [167 + tone * 24, 162 + tone * 20, 143 + tone * 22],
        shade = wall.map((c) => c * 0.79),
        slate =
          band === 1
            ? [115 + tone * 28, 120 + tone * 12, 118 + tone * 9]
            : [136 + tone * 25, 103 + tone * 12, 84 + tone * 13];
      polygon(
        [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
        ],
        wall,
      );
      polygon(
        [
          [x + w, y],
          [x + w + d, y + 3],
          [x + w + d, y + h + 3],
          [x + w + d * 0.45, y + h + 12],
          [x + w, y + h],
        ],
        shade,
      );
      polygon(
        [
          [x - 2, y + h],
          [x + w + 1, y + h],
          [x + w + d * 0.45 + 2, y + h + 12],
          [x + d * 0.45, y + h + 12],
        ],
        slate,
        (u, v) =>
          0.89 +
          0.09 * hash(Math.floor((u + (v % 3) * 0.7) / 3), v >> 1, 91) +
          0.14 * (v % 3 !== 0),
      );
      line(distant, x - 1, y + h, x + w + 1, y + h, 1, [83, 81, 70]);
      line(distant, x + d * 0.45, y + h + 12, x + w + d * 0.45 + 1, y + h + 12, 1, [164, 154, 133]);
      for (let i = 0; i < Math.floor(w / 8); i++) {
        const xx = x + 4 + i * 8;
        polygon(
          [
            [xx, y + 3],
            [xx + 3, y + 3],
            [xx + 3, y + 10],
            [xx, y + 10],
          ],
          [92, 113, 111],
        );
        line(distant, xx, y + 2, xx + 4, y + 2, 1, [186, 180, 161]);
      }
      const cx = x + w * 0.65;
      polygon(
        [
          [cx, y + h + 9],
          [cx + 3, y + h + 9],
          [cx + 3, y + h + 16],
          [cx, y + h + 16],
        ],
        [123, 112, 98],
      );
    };
    for (let i = 0; i < (band === 1 ? 24 : 7); i++) {
      const x = i * (W / (band === 1 ? 24 : 7)) + rnd() * 16;
      roof(
        x,
        44 + rnd() * 9,
        band === 1 ? 23 + rnd() * 30 : 20 + rnd() * 20,
        band === 1 ? 15 + rnd() * 18 : 10 + rnd() * 10,
      );
    }
    // A foreground orchard is across the lane, not stuck to the casement. Urban windows
    // have fewer trees; the glasshouse has a denser, taller canopy.
    const count = band === 1 ? 9 : band === 2 ? 22 : 12;
    for (let i = 0; i < count; i++)
      tree(
        grove,
        (i * W) / count + 11 + rnd() * 36,
        12 + rnd() * 17,
        band === 2 ? 83 + rnd() * 62 : 61 + rnd() * 52,
        true,
      );
  }
  const tex = (p) => {
    const t = new T.DataTexture(p, W, H * styles, T.RGBAFormat);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = T.RepeatWrapping;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.magFilter = T.LinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  };
  atlases = [tex(distant), tex(grove)];
  return atlases;
}
const cache = new Map();
export function windowGlow(battle = false) {
  if (cache.has(battle)) return cache.get(battle);
  const m = new T.MeshBasicMaterial({
      vertexColors: true,
      fog: false,
      polygonOffset: battle,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    }),
    ext = { value: null },
    available = { value: 0 };
  m.name = 'Interior · transmitted daylight';
  m.onBeforeRender = (_, scene) => {
    ext.value = scene.userData.look?.radianceMap || null;
    available.value = ext.value ? 1 : 0;
  };
  m.onBeforeCompile = (s) => {
    const [far, near] = panoramas();
    Object.assign(s.uniforms, {
      paneFar: { value: far },
      paneNear: { value: near },
      paneProbe: ext,
      haveProbe: available,
    });
    s.vertexShader =
      'attribute float outlook;varying float vOutlook; varying vec3 vPane;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvOutlook=outlook;vPane=(modelMatrix*vec4(transformed,1.)).xyz;',
      );
    s.fragmentShader =
      'varying vec3 vPane;varying float vOutlook;uniform sampler2D paneFar,paneNear,paneProbe;uniform float haveProbe;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
    if(vOutlook>.5){
      vec3 ray=normalize(vPane-cameraPosition);float inv=1./max(.25,-ray.z),a=clamp(ray.x*inv,-2.6,2.6),b=clamp(ray.y*inv,-1.3,1.3),kind=floor(vOutlook+.001)-1.;
      float seed=fract(vOutlook)*1.83+.16,xy=.456+(vPane.y-1.85)*.034;
      vec2 farUV=vec2(seed+vPane.x*.009+a*.148,(kind+clamp(xy+b*1.12,.010,.988))/3.);
      vec2 nearUV=vec2(seed+.059+vPane.x*.024+a*.160,(kind+clamp(.46+(vPane.y-1.65)*.095+b*.79,.009,.991))/3.);
      vec4 trees=texture2D(paneNear,nearUV);vec3 yard=mix(texture2D(paneFar,farUV).rgb,trees.rgb,trees.a);
      // Sample daylight through the opening of the shared room probe. This follows the
      // renderer's real day clock; no independent timer or animated shader on still frames.
      vec3 sun=haveProbe>.5?texture2D(paneProbe,vec2(.978,.553)).rgb:vec3(.78,.86,.9);
      vec3 exposure=clamp(sun*1.8,vec3(.06,.075,.12),vec3(1.9,1.85,1.8));
      float facing=abs(ray.z),f=.034+.12*pow(1.-facing,3.);diffuseColor.rgb=mix(yard*exposure,vec3(.38,.35,.29),f);
    }`,
      );
  };
  m.customProgramCacheKey = () => 'interior-prospect-1';
  cache.set(battle, m);
  return m;
}
