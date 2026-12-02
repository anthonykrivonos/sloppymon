import * as T from 'three';
import { animateActor } from '../art/actors.js';
import { ballHand } from '../trainer-acting.js';
import { machine, sockets } from './treatment.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const docks = sockets.map((s) => V(machine.x + s.x, machine.y + 0.265, machine.z + s.z));
const dock = (i) => docks[i];
const tray = sockets.map((_, i) =>
  V(-0.24 + (i % 3) * 0.195, 1.097, -2.65 + Math.floor(i / 3) * 0.185),
);
const perch = V(-0.51, 1.015, -2.18);
function balls() {
  const mat = (color, roughness) => new T.MeshStandardMaterial({ color, roughness });
  const top = mat('#b52c33', 0.28),
    bottom = mat('#f1eee1', 0.4),
    inset = mat('#25292a', 0.45);
  const shell = [
    new T.SphereGeometry(0.084, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new T.SphereGeometry(0.084, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new T.CylinderGeometry(0.0848, 0.0848, 0.013, 20),
    new T.SphereGeometry(0.019, 10, 8),
  ];
  const halo = new T.RingGeometry(0.085, 0.111, 30),
    items = [];
  for (let i = 0; i < 6; i++) {
    const g = new T.Group();
    [top, bottom, inset, bottom].forEach((m, j) => {
      const mesh = new T.Mesh(shell[j], m);
      if (j === 3) {
        mesh.position.z = 0.081;
        mesh.scale.z = 0.45;
      }
      g.add(mesh);
    });
    const lamp = new T.Mesh(
      halo,
      new T.MeshBasicMaterial({
        color: '#ffcd94',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    lamp.rotation.x = -Math.PI / 2;
    lamp.position.copy(dock(i));
    lamp.position.y = machine.y + 0.238;
    items.push({ g, lamp });
  }
  return items;
}
export function makeStage() {
  let kit = null,
    scene = null,
    camera = new T.PerspectiveCamera(37, 1, 0.065, 50),
    home = null,
    resting = null;
  const hand = V(),
    trainerHand = V(),
    pikaFrom = V(),
    pose = V(),
    look = V(),
    savedNurse = V();
  let still = false,
    enterFace = 0;
  return {
    start(w, at, reduced) {
      kit ??= balls();
      scene = w.room;
      still = reduced;
      home = { ...at };
      enterFace = w.red.rotation.y;
      savedNurse.copy(scene.patron.position);
      pikaFrom.copy(w.buddy.position);
      // Immediately continued blackout scenes can start before an interior frame was drawn.
      if (Math.hypot(pikaFrom.x - at.x, pikaFrom.z - at.z) > 2.4)
        pikaFrom.set(at.x + 0.46, 0.06, at.z + 0.65);
      resting = null;
      w.marker.visible = false;
      w.red.position.set(at.x, 0.065, at.z);
      w.sh.position.set(at.x, 0.1, at.z);
      w.red.rotation.y = Math.PI;
      for (const { g, lamp } of kit) {
        g.visible = lamp.visible = false;
        w.indoor.add(g, lamp);
      }
    },
    paint(w, session, f, t, day, recovery) {
      const { plan, accepted } = session,
        actor = scene.patron;
      const turn = accepted ? (1 - f.handover) * f.hand : 0;
      actor.position.copy(savedNurse);
      actor.position.x -= turn * 0.96;
      actor.rotation.y = -turn * 0.78;
      scene.ps.position.x = actor.position.x;
      animateActor(actor, t, 0, !still && turn > 0.3 ? 'command' : 'idle');
      for (const c of scene.cast) animateActor(c.obj, t + (c.x || 0), 0, 'idle');
      ballHand(actor, hand);
      ballHand(w.red, trainerHand);
      for (let i = 0; i < 6; i++) {
        const { g, lamp } = kit[i],
          s = f.slots[i];
        g.visible = !!(accepted && s && s.into > 0 && !f.done);
        lamp.visible = !!(accepted && s?.light > 0.001);
        if (!s) continue;
        if (g.visible) {
          // One mesh per actual member: nurse's palm → socket → palm → counter → trainer.
          if (s.away === 0) {
            const u = still ? 1 : s.into;
            g.position.copy(hand).lerp(dock(i), u);
            if (!still) g.position.y += 0.14 * Math.sin(Math.PI * u);
          } else if (still || s.away === 1) {
            g.position.copy(tray[i]);
            if (!still) g.position.lerp(trainerHand, f.handover);
          } else if (s.away < 0.48) g.position.copy(dock(i)).lerp(hand, s.away / 0.48);
          else g.position.copy(hand).lerp(tray[i], (s.away - 0.48) / 0.52);
          g.name = `center:ball:${i}:${plan.party[i].species}`;
        }
        if (lamp.visible) lamp.material.opacity = still ? 0.8 : Math.min(0.86, s.light * 0.86);
      }
      const bp = plan.party[plan.buddy];
      const jumping = accepted && f.phase === 'handoff' && !bp?.down && !recovery,
        emerging = accepted && f.handover > 0.9;
      w.buddy.visible = w.psh.visible = !!bp && ((!accepted && !bp.down) || jumping || emerging);
      if (w.buddy.visible) {
        const p = jumping ? f.hand : emerging ? 1 : 0;
        pose.copy(pikaFrom).lerp(perch, still ? (p > 0 ? 1 : 0) : p);
        if (!still && jumping) pose.y += 0.4 * Math.sin(Math.PI * p);
        w.buddy.position.copy(pose);
        w.buddy.rotation.y = emerging ? 0.2 : Math.PI;
        w.psh.position.set(pose.x, p > 0.85 ? 1.028 : 0.09, pose.z);
        animateActor(w.buddy, t, 0, emerging ? 'happy' : 'idle');
      }
      // Camera is for this modal only. It never edits zoom/yaw or the field camera controller.
      const portrait = w.cam.aspect < 0.82;
      // Stay wide for the hop. Only move in as the first ball travels to the bank.
      const focus =
        accepted && !still ? (f.slots[0]?.into ?? 0) * (1 - (f.slots.at(-1)?.away ?? 0)) : 0;
      camera.aspect = w.cam.aspect;
      camera.fov = portrait ? 53 : 37;
      camera.updateProjectionMatrix();
      camera.position.set(
        -0.8 - focus * 0.9,
        3.12 - focus * 0.78,
        portrait ? 2.18 - focus * 2.77 : 0.93 - focus * 1.94,
      );
      look.set(-0.74 - focus * 0.86, 1.13 + focus * 0.15, -2.67);
      camera.lookAt(look);
      w.finish.render(w.indoor, camera, null, day);
      w.frames++;
    },
    stop(w, plan, keep) {
      if (!scene) return;
      for (const { g, lamp } of kit) {
        w.indoor.remove(g, lamp);
        g.visible = lamp.visible = false;
      }
      scene.patron.position.copy(savedNurse);
      scene.patron.rotation.y = 0;
      scene.ps.position.x = savedNurse.x;
      w.red.rotation.y = enterFace;
      w.buddyInit = false;
      resting = keep && plan.buddy >= 0 ? { room: scene, at: home } : null;
      scene = null;
    },
    // Keep Yellow's partner on the counter after the party has been handed back, rather
    // than immediately teleporting it to the player's feet when the UI closes.
    afterBuddy(w, at) {
      if (!resting) return;
      if (resting.room !== w.room || Math.hypot(at.x - resting.at.x, at.z - resting.at.z) > 0.22) {
        resting = null;
        w.buddyInit = false;
        return;
      }
      if (w.buddy.visible) {
        w.buddy.position.copy(perch);
        w.psh.position.set(perch.x, perch.y + 0.012, perch.z);
        w.buddy.rotation.y = 0.2;
      }
    },
    get perched() {
      return !!resting;
    },
    state() {
      return kit
        ? kit.map(({ g, lamp }) => ({
            visible: g.visible,
            species: g.visible ? g.name.split(':')[3] : null,
            seated:
              g.visible &&
              !!sockets.find((_, i) => g.position.distanceToSquared(dock(i)) < 0.000025),
            light: lamp.visible,
          }))
        : [];
    },
  };
}
