import { expect, test } from 'bun:test';
import { PerspectiveCamera, Vector3, Raycaster } from 'three';
import { frameTower } from '../src/tower-view.js';
import { interiorFor } from '../src/interiors.js';
import { buildings } from '../src/atlas.js';
const tower = buildings.find(b => b.id === 'tower');
function camera(floor, x, z, w, h) {
  const c = new PerspectiveCamera(49, w/h, .12, 1000);
  const oldEye = new Vector3(.55*x, 3.65, .46*z+6.55), oldAim = new Vector3(.69*x, 1, .64*z-1.2);
  const aim = oldAim.clone(); c.position.copy(oldEye);
  const follow = frameTower(c.position, aim, floor, x, z, w/h, h);
  c.lookAt(aim); c.updateMatrixWorld();
  return { c, aim, oldEye, oldAim, follow, xy(px,py,pz) {const p=new Vector3(px,py,pz).project(c);return [(1+p.x)*w/2,(1-p.y)*h/2];} };
}
test('Tower: desktop keeps its exact eye, aim and lens; lobby and actual upper rooms opt in, spinner rooms do not', () => {
  for(let n=1;n<=7;n++) {
    const {c,aim,follow,oldEye,oldAim}=camera(n,6.05,-1.85,1200,675);
    expect([follow,c.position.equals(oldEye),aim.equals(oldAim),c.fov]).toEqual([0,true,true,49]);
    expect(interiorFor(tower,n).obj.userData.towerFloor).toBe(n);
  }
  for(const n of [3,4]) expect(interiorFor(buildings.find(b=>b.id==='game-corner'),n).obj.userData.towerFloor).toBeUndefined();
});
test('Tower: side arrivals, the Blue/gallery guide split and the actual stair lintel stay inside the portrait shot', () => {
  for(const [n,x,z] of [[1,5.8,-2.2],[2,6.05,-1.85],[2,-4.6,-1.55],[2,-6,-1.4],[3,-6.05,-1.85],[4,6.05,-1.85],[5,-6.05,-1.85],[6,6.05,-1.85]]) {
    const {xy}=camera(n,x,z,390,844),checks=[[x-.28,0,z],[x+.28,1.78,z],[Math.sign(x)*6.1-.36,3.11,-2.834],[Math.sign(x)*6.1+.36,3.55,-2.834]];
    if(n===2&&x>0) checks.push([3.4,1.5,-2.65]);
    for(const [a,b,c] of checks){const [u,v]=xy(a,b,c);expect(u).toBeGreaterThan(4);expect(u).toBeLessThan(386);expect(v).toBeGreaterThan(58);expect(v).toBeLessThan(692);}
  }
});
test('Tower: the seven real nosings on BOTH sides of the south flight are above the floor and above the touch prompt', () => {
  for(const [W,H,limit] of [[390,844,667],[844,390,228],[667,375,213]])for(const n of [6,7]) {
    const r=interiorFor(tower,n);r.obj.updateMatrixWorld(true);const opaque=[];
    r.obj.traverse(m=>{if(m.isMesh&&m.name==='room:matte')opaque.push(m);});
    const {xy}=camera(n,0,n===6?2.6:3.55,W,H);
    for(let i=0;i<7;i++) {
      const z=3.89+i*.16-.067;
      const hit=new Raycaster(new Vector3(.45,2,z),new Vector3(0,-1,0)).intersectObjects(opaque,false)[0];
      expect(hit.point.y).toBeGreaterThan(.06);
      expect(xy(.45,hit.point.y,z)[1]).toBeLessThan(limit);
    }
  }
});
