import * as T from 'three';
import { jointHeight } from './highland-joints.js';
let tile;
/** A scanned outcrop's displaced surface, sampled in the cliff face plane, including its
 * vertical dimension. A plan-view DEM squeezes a whole sheer wall into one or two cells. */
export function jointMap() {
  if (tile) return tile;
  const n = 128,
    s = atob(jointHeight),
    data = new Uint8Array(4 * n * n);
  const height = (x, z) => s.charCodeAt((x & 127) + (z & 127) * n) / 255;
  for (let y = 0, k = 0; y < n; y++)
    for (let x = 0; x < n; x++, k += 4) {
      const h = height(x, y),
        dx = (height(x + 1, y) - height(x - 1, y)) * 0.5,
        dz = (height(x, y + 1) - height(x, y - 1)) * 0.5;
      // Centred slopes for a 20m exposure with joints recessed into it. Only concave channels
      // collect dark weathering: no sample contains a sunny side or a painted shadow.
      const mean =
        (height(x - 2, y) + height(x + 2, y) + height(x, y - 2) + height(x, y + 2)) * 0.25;
      const long =
        (height(x - 7, y) + height(x + 7, y) + height(x, y - 7) + height(x, y + 7)) * 0.25;
      const seal = Math.max(0, Math.min(1, Math.max(mean - h, 0) * 6 + Math.max(long - h, 0) * 2));
      data[k] = 128 + Math.max(-127, Math.min(127, Math.round(940 * dx)));
      data[k + 1] = 128 + Math.max(-127, Math.min(127, Math.round(940 * dz)));
      data[k + 2] = Math.round(255 * seal);
      data[k + 3] = Math.round(255 * h);
    }
  tile = new T.DataTexture(data, n, n, T.RGBAFormat);
  tile.name = 'Kanto · face-plane joint relief';
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  tile.magFilter = T.LinearFilter;
  tile.minFilter = T.LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.needsUpdate = true;
  return tile;
}
export const jointGLSL = `uniform sampler2D lodgeJoints;
// Scale is in game metres. Three fixed outcrop planes keep a vertical crag from stretching
// one row of surveyed heights down the whole wall. Distinct phases avoid aligned repeats.
void outcrop(vec3 p,vec3 n,out vec3 grad,out float seal,out float strata){
 vec3 w=pow(abs(n),vec3(4.));w/=max(.0001,w.x+w.y+w.z);
 vec4 a=texture2D(lodgeJoints,vec2(p.z+.18*p.y,p.y-.12*p.z)/23.+vec2(.27,.51));
 vec4 b=texture2D(lodgeJoints,p.xz/23.+vec2(.74,.11));
 vec4 c=texture2D(lodgeJoints,vec2(p.x-.16*p.y,p.y+.13*p.x)/27.+vec2(.14,.86));
 vec2 ga=(a.rg*255.-128.)/127.,gb=(b.rg*255.-128.)/127.,gc=(c.rg*255.-128.)/127.;
 grad=w.x*vec3(0.,ga.y+.18*ga.x,ga.x-.12*ga.y)+w.y*vec3(gb.x,0.,gb.y)+w.z*vec3(gc.x+.13*gc.y,gc.y-.16*gc.x,0.);
 grad-=n*dot(grad,n);seal=dot(w,vec3(a.b,b.b,c.b));strata=dot(w,vec3(a.a,b.a,c.a));
}`;
