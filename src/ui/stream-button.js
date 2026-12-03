// The P button of the touch pad: hold it and the stream runs (src/stream), as holding P does
// on a keyboard. It is on unless the player turns it off in Options, and what they chose is
// remembered by this device, like the text speed: it is no part of a journey or a save.
import { copy } from '../locales/ui/index.js';
import './stream-button.css';

const KEY = 'kanto.yellow.stream-button';

/** Whether this device shows the button. On by default, and when storage cannot be read. */
export function streamButtonPreference(storage = () => globalThis.localStorage) {
  let enabled = true;
  try {
    enabled = storage()?.getItem(KEY) !== 'off';
  } catch {
    /* unavailable storage: On */
  }
  return {
    get enabled() {
      return enabled;
    },
    set(on) {
      if (typeof on !== 'boolean') return;
      enabled = on;
      try {
        storage()?.setItem(KEY, on ? 'on' : 'off');
      } catch {
        /* still honoured for this session */
      }
    },
  };
}

/**
 * The button itself. It is in the page only while the setting is on, directly above B in
 * `.pk-thumb-buttons`; with the setting off the pad is as it was without it. `dispatch('stream',
 * true | false)` says when it is held. It is held by one finger (or Space / Enter on it), and
 * lets go when that finger lifts, wherever it lifts, or when the page loses the player.
 */
export function streamButton(root, dispatch) {
  const doc = root.ownerDocument,
    win = doc.defaultView,
    pad = root.querySelector('.pk-thumb-buttons');
  let node = null,
    held = null; // a pointer id, or the code of the key that holds it
  function letGo() {
    if (held === null) return;
    held = null;
    node?.classList.remove('held');
    dispatch('stream', false);
  }
  function hold(by) {
    if (held !== null) return;
    held = by;
    node.classList.add('held');
    dispatch('stream', true);
  }
  const lifted = (e) => {
    if (e.pointerId === held) letGo();
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    win.addEventListener(type, lifted, true);
  win.addEventListener('blur', letGo);
  win.addEventListener('pagehide', letGo);
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) letGo();
  });
  function make() {
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'fu-touch-stream';
    b.setAttribute('aria-label', copy('shell.holdToLeak'));
    b.dataset.caption = copy('shell.leakCaption');
    // its card, for a pointer that rests on it (src/ui/tooltips.js): the one of its setting
    b.dataset.tip = 'stream-button:on';
    b.textContent = copy('controlHints.touchStreamKey');
    b.onpointerdown = (e) => {
      // A finger on it is the stream, at once: it is not a hold that asks what the button is.
      if (e.pointerType !== 'mouse') e.stopPropagation();
      if (held !== null || e.button !== 0) return;
      try {
        b.setPointerCapture(e.pointerId);
      } catch {
        /* a pointer that is already gone is released by pointerup or pointercancel */
      }
      e.preventDefault();
      hold(e.pointerId);
    };
    // no menu, no selection and no magnifier under a finger that stays down
    b.oncontextmenu = (e) => e.preventDefault();
    b.addEventListener('keydown', (e) => {
      if (!['Space', 'Enter'].includes(e.code)) return;
      e.preventDefault();
      if (!e.repeat) hold(e.code);
    });
    b.addEventListener('keyup', (e) => {
      if (e.code === held) letGo();
    });
    b.addEventListener('blur', () => {
      if (typeof held === 'string') letGo();
    });
    return b;
  }
  return {
    /** Puts the button on the pad, or takes it off. */
    show(on) {
      if (!pad || !!on === !!node) return;
      if (on) {
        node = make();
        pad.append(node);
        root.classList.add('has-stream-button');
      } else {
        letGo();
        node.remove();
        node = null;
        root.classList.remove('has-stream-button');
      }
    },
    release: letGo,
    get shown() {
      return !!node;
    },
  };
}
