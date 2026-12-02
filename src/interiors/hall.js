// A hall has one opaque stage, baked by made(), and at most one supplemental mesh. Only
// physical surfaces enter the stage/shadow bake. The second mesh holds the light sources and
// clear panes; the panes must not turn into opaque blockers in the key light's depth map.
import * as T from 'three';
import { Room, bindStock, calm, glazing } from './kit.js';
import { fireMaterial } from './plume.js';
import { roomMaterial } from '../render/surfaces.js';
import { windowGlow } from './prospect.js';
import { FLOOR } from './shell.js';

// The battle view lowers the court by 0.058 m. Its floor has to meet the fighters' feet.
export const LIFT = 0.058 - FLOOR;
const STILL = { color: { setScalar() {} }, opacity: 1 },
  GLOW = new T.MeshBasicMaterial({
    vertexColors: true,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });

function geometry(l) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(l.p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(l.n, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(l.c, l.alpha ? 4 : 3));
  bindStock(g, l);
  return g;
}

export class Hall extends Room {
  constructor({ north = -8.2 } = {}) {
    super();
    this.north = north;
    this.panes = [];
  }
  // A room prop can be installed here unchanged. A hall has no collision, interactions,
  // projected contact decals or coloured light pools. The real lamps place the shadows.
  solid() {
    return this;
  }
  company() {
    return this;
  }
  fighter() {
    return this;
  }
  stairs() {
    return this;
  }
  use() {
    return this;
  }
  warp() {
    return this;
  }
  shadow() {
    return this;
  }
  blot() {
    return this;
  }
  glow() {
    return this;
  }
  tick() {}
  own() {
    return STILL;
  }

  put(kind, P, N, C, I, L, o = {}) {
    const base = (kind || 'matte').split(':')[0];
    if (base === 'shade' || base === 'halo') return this;
    const spec = {
      ...o,
      sourceLayer: base === 'matte' ? 'matte' : kind,
      stock: o.stock ?? C.stock,
    };
    if (base === 'glass') {
      super.put('aglow', P, N, C, I, L, { ...spec, indices: this.panes });
      return this;
    }
    if (base === 'glow' && spec.stock !== 'blackout') super.put('aglow', P, N, C, I, L, spec);
    // An emitter has a physical lens, burner or filament. The gas above it has no solid body.
    if (!o.fire) super.put('stage', P, N, C, I, L, spec);
    return this;
  }

  into(group) {
    const body = this.layers.get('stage');
    if (body?.i.length) {
      const g = geometry(body);
      g.setIndex(body.i);
      const m = new T.Mesh(g, roomMaterial());
      m.name = 'hall:stage';
      m.castShadow = m.receiveShadow = true;
      m.position.y = LIFT;
      group.add(m);
      this.triangles = body.i.length / 3;
    }
    const l = this.layers.get('aglow');
    if (!l || (!l.i.length && !this.panes.length)) return null;
    const g = geometry(l),
      base = l.hasView ? windowGlow(true) : GLOW,
      lights = l.fUV ? fireMaterial(base, calm) : base;
    let material = lights;
    if (this.panes.length && l.i.length) {
      material = [lights, glazing()];
      g.addGroup(0, l.i.length, 0);
      g.addGroup(l.i.length, this.panes.length, 1);
    } else if (this.panes.length) material = glazing();
    g.setIndex(l.i.concat(this.panes));
    const m = new T.Mesh(g, material);
    m.name = 'hall:glow';
    m.receiveShadow = true;
    m.position.y = LIFT - 0.058;
    m.frustumCulled = false;
    return m;
  }
}
