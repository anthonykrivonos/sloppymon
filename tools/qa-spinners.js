// Deferred, unrun real-input route. No imports from the production board or movement
// solver: wrong plates, turns or returns must fail. Letter/row map is in the handoff.
const pt = ([col, row]) => [(col - 6) * 1.1, (row - 5) * 1.1];
export function spinnerRoutes(a) {
  const go = async (...cells) => {
    for (const c of cells) {
      await a.walk(...pt(c), 0.24);
      a.assert(!a.d().spinner?.active, 'Neutral walkway unexpectedly launched at ' + c);
    }
  };
  async function ride(from, to, checkpoint = false) {
    await a.walk(...pt(from), 0.2);
    a.assert(a.d().spinner?.active, 'Expected an arrow at ' + from);
    const atLaunch = a.d().spinner,
      foot = atLaunch.rollback;
    const before = JSON.stringify([
      a.g().flags,
      a.g().bag,
      a.g().money,
      a.packet().field.silphScope,
    ]);
    // Wait past the launch alignment. Merely jumping directly to the stop is not a passing ride.
    await a.until(() => a.d().spinner?.distance > 0.38, 'visible movement before brake');
    const mid = a.d();
    a.assert(
      mid.spinner.active && Math.hypot(mid.localX - foot.x, mid.localZ - foot.z) > 0.1,
      'No intermediate travel',
    );
    const yawChange = Math.abs(
      Math.atan2(
        Math.sin(mid.spinner.modelYaw - atLaunch.modelYaw),
        Math.cos(mid.spinner.modelYaw - atLaunch.modelYaw),
      ),
    );
    a.assert(
      mid.spinner.reduced ? yawChange < 0.03 : yawChange > 0.25,
      'Motion preference does not match the actual model',
    );
    if (checkpoint) {
      a.hit('start');
      a.hit('open', 'save');
      a.hit('save-now');
      a.assert(
        a.packet().spinnerRetry && /before this arrow/i.test(a.words()),
        'Mid-ride save description',
      );
      a.assert(
        Math.hypot(a.packet().roomPos.x - foot.x, a.packet().roomPos.z - foot.z) < 0.0001,
        'Saved beyond the launch',
      );
      await a.load();
      a.assert(
        !a.d().spinner.active &&
          Math.hypot(a.d().localX - foot.x, a.d().localZ - foot.z) < 0.02 &&
          !a.packet().spinnerRetry,
        'Continue did not return ordinary control to launch footing',
      );
      a.pass('Mid-ride Save/Continue returned to the approach, without finishing the puzzle');
      return ride(from, to, false);
    }
    await a.until(() => !a.d().spinner?.active, 'stopper reached');
    const d = a.d(),
      [px, pz] = pt(to);
    a.assert(
      d.spinner.last?.stop.join() === to.join() &&
        !d.spinner.last.blocked &&
        Math.hypot(d.localX - px, d.localZ - pz) < 0.025,
      'Wrong stop ' + from + ' → ' + to,
    );
    a.assert(
      before === JSON.stringify([a.g().flags, a.g().bag, a.g().money, a.packet().field.silphScope]),
      'Spinner awarded items, money or story flags',
    );
  }
  const west = async () => {
    await go([9, 1], [9, 2]);
    await ride([8, 2], [2, 2]);
  };
  async function b2Bank(extra = false) {
    await west();
    await go([2, 3], [2, 4]);
    if (extra) {
      await ride([3, 4], [9, 3]);
      await go([9, 2]);
      await ride([8, 2], [2, 2], true);
      await go([2, 3], [2, 4]);
    }
    await ride([2, 5], [5, 7]);
    await ride([5, 8], [9, 9]);
    await go([10, 9], [11, 9]);
  }
  async function b2Back() {
    await go([10, 9], [10, 8], [10, 7]);
    await ride([9, 7], [5, 7]);
    await ride([5, 6], [9, 3]);
    await go([9, 2], [9, 1], [8, 1]);
  }
  async function b3Key(extra = false) {
    await go([10, 1], [10, 2]);
    if (extra) await ride([10, 3], [9, 2]);
    else await go([9, 2]);
    await ride([8, 2], [4, 4]);
    if (extra) {
      await ride([3, 4], [2, 2]);
      await ride([3, 2], [4, 4]);
    }
    await ride([4, 5], [8, 7]);
    await ride([8, 8], [4, 9]);
    await go([3, 9], [2, 9]);
  }
  async function b3Back() {
    await go([3, 9], [4, 9]);
    await ride([4, 8], [8, 7]);
    await ride([9, 7], [9, 2]);
    await go([9, 1], [10, 1], [11, 1]);
  }
  return { b2Bank, b2Back, b3Key, b3Back, go, ride };
}
export async function focusedSpinners(a) {
  const r = spinnerRoutes(a),
    p = a.fixture({
      room: 'game-corner',
      floor: 3,
      pos: { x: 5.5, z: -4.4 },
      flags: { cornerGuard: true, hideoutOpen: true },
      player: { x: 73.6, z: 9.6 },
    });
  p.spinnerLayout = 1;
  await a.stage(
    'Focused spinner fixture · guard and poster previously cleared, no key or Scope',
    p,
  );
  await r.b2Bank(true);
  a.pass('B2F: return branch, restart and southeast lift-bank stop');
  await a.load();
  a.assert(a.d().floor === 3 && !a.d().spinner.active, 'Reload at rest changed floor');
  await a.talk(/Enter the lift/);
  await a.inside(2, -1.68);
  await a.talk(/Select B4F/);
  a.assert(!a.g().flags.liftKey && /Lift Key/.test(a.words()), 'Lift unlocked by riding');
  await a.dismiss();
  await a.inside(0, 1.85);
  await a.talk(/Leave the lift/);
  a.assert(a.d().floor === 3, 'Wrong cab return');
  await r.b2Back();
  await a.talk(/Down to B3F/);
  await r.b3Key(true);
  await a.talk(/Down to B4F storeroom/);
  a.assert(
    a.d().floor === 5 &&
      !a.g().flags.keyGuard &&
      !a.g().flags.liftKey &&
      !a.packet().field.silphScope,
    'Spinner gave key or Scope',
  );
  a.pass(
    'B3F: return circuit, stores alcove and key-side stop; reached the real unclaimed storeroom',
  );
  await a.inside(-5.8, -2.58);
  await a.talk(/Up to B3F/);
  await r.b3Back();
  await a.talk(/Up to B2F/);
  a.assert(a.d().floor === 3, 'Could not retrace the key route');
  a.pass('Both puzzles release control and have a playable return route');
}
