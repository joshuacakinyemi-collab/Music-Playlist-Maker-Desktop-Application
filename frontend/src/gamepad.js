// Adds game-controller navigation to the whole app using the browser's
// built-in Gamepad API — no dependencies, no native modules. The D-pad
// (or left stick) moves real DOM focus between on-screen buttons/inputs
// using nearest-neighbor spatial navigation (like a TV app), A activates
// whatever's focused (or opens the on-screen keyboard if it's a text
// field), and B/X/Y/bumpers/Start are wired up by whichever screen
// currently cares about them via registerGamepadActions.
//
// Button indices follow the "standard" Gamepad API mapping, which the
// browser normalizes most Xbox/PlayStation/generic controllers to.
const BUTTON = {
  A: 0,
  B: 1,
  X: 2,
  Y: 3,
  LB: 4,
  RB: 5,
  START: 9,
  DPAD_UP: 12,
  DPAD_DOWN: 13,
  DPAD_LEFT: 14,
  DPAD_RIGHT: 15,
};

const STICK_DEADZONE = 0.5;
const REPEAT_DELAY_MS = 400;
const REPEAT_RATE_MS = 150;

// Whatever's on screen registers the actions it supports — the music
// player registers onX/onNext/onPrev, App registers onBack/onStart, and
// the on-screen keyboard registers its own onX/onY/onBack/... while it's
// open. Whatever isn't registered right now is simply a no-op.
//
// Each registration is a layer. A button runs the handler from the
// highest-priority layer that has one (newest wins a tie), and
// unregistering just removes that layer. So the keyboard (a modal, high
// priority) keeps B even if App re-registers underneath it, and whatever B
// meant before comes back on its own once the keyboard closes.
export const MODAL_PRIORITY = 10;

const layers = [];
let layerSeq = 0;

export function registerGamepadActions(handlers, { priority = 0 } = {}) {
  const layer = { handlers, priority, seq: ++layerSeq };
  layers.push(layer);
  return () => {
    const i = layers.indexOf(layer);
    if (i !== -1) layers.splice(i, 1);
  };
}

function getAction(key) {
  let best = null;
  for (const layer of layers) {
    if (!layer.handlers[key]) continue;
    if (!best || layer.priority > best.priority || (layer.priority === best.priority && layer.seq > best.seq)) best = layer;
  }
  return best ? best.handlers[key] : null;
}

const runAction = (key) => getAction(key)?.();

// Whether the last thing the user touched was the mouse/touchscreen (as
// opposed to the keyboard or a controller). Screens only move focus for
// the user when they're navigating without a pointer, so a mouse click
// doesn't leave a stray selection highlight on some other row.
let usingPointer = true;

export const isUsingPointer = () => usingPointer;

// "Pad nav" mode: on while the controller or arrow keys are in charge.
// It switches the mouse off (base.css) so a resting cursor can't leave a
// hover highlight on one button while A presses another, and it marks the
// focused element with .pad-focus so the selection always shows. (After a
// mouse click Chromium stops showing :focus-visible for focus() calls,
// which left controller users with no visible selection at all.)
function setPadNav(on) {
  usingPointer = !on;
  document.body.classList.toggle('pad-nav', on);
  document.querySelectorAll('.pad-focus').forEach((el) => el.classList.remove('pad-focus'));
  if (on && document.activeElement && document.activeElement !== document.body) {
    document.activeElement.classList.add('pad-focus');
  }
}

document.addEventListener('focusin', (e) => {
  if (!usingPointer) e.target.classList?.add('pad-focus');
});
document.addEventListener('focusout', (e) => {
  e.target.classList?.remove('pad-focus');
});

// A real mouse movement (not a few pixels of jitter from a bumped desk)
// hands control back to the mouse.
let pointerTravel = 0;
window.addEventListener('pointermove', (e) => {
  if (usingPointer) return;
  pointerTravel += Math.abs(e.movementX) + Math.abs(e.movementY);
  if (pointerTravel > 12) {
    pointerTravel = 0;
    setPadNav(false);
  }
}, true);
window.addEventListener('pointerdown', () => { if (!usingPointer) setPadNav(false); }, true);
window.addEventListener('wheel', () => { if (!usingPointer) setPadNav(false); }, { capture: true, passive: true });

function enterPadNav() {
  pointerTravel = 0;
  if (usingPointer) setPadNav(true);
}

function isFocusable(el) {
  if (el.disabled) return false;
  if (el.tabIndex < 0) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  return el.offsetParent !== null || style.position === 'fixed';
}

function isTextEntry(el) {
  if (el.tagName === 'TEXTAREA') return true;
  if (el.tagName === 'INPUT') {
    const type = (el.type || 'text').toLowerCase();
    return ['text', 'search', 'email', 'url', 'tel', 'password'].includes(type);
  }
  return false;
}

function getFocusableElements() {
  // While the on-screen keyboard is open, keep the D-pad inside it so it
  // can't "escape" onto the screen behind.
  const scope = document.querySelector('.vkbd') || document;
  return Array.from(scope.querySelectorAll('button, input, a[href], [tabindex]')).filter(isFocusable);
}

function rectCenter(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function findNextFocusable(current, direction) {
  const candidates = getFocusableElements();
  if (!current || current === document.body || !candidates.includes(current)) {
    // Nothing selected yet: start on the current screen's first menu row
    // (not the window buttons up in the title bar).
    return (
      candidates.find((el) => el.matches('.screen .menu-row')) ||
      candidates.find((el) => el.closest('.screen')) ||
      candidates[0] ||
      null
    );
  }
  const cur = rectCenter(current);
  let best = null;
  let bestScore = Infinity;
  for (const el of candidates) {
    if (el === current) continue;
    const r = rectCenter(el);
    const dx = r.x - cur.x;
    const dy = r.y - cur.y;
    let primary;
    let cross;
    if (direction === 'up' && dy < -2) { primary = -dy; cross = Math.abs(dx); }
    else if (direction === 'down' && dy > 2) { primary = dy; cross = Math.abs(dx); }
    else if (direction === 'left' && dx < -2) { primary = -dx; cross = Math.abs(dy); }
    else if (direction === 'right' && dx > 2) { primary = dx; cross = Math.abs(dy); }
    else continue;
    // Cross-axis distance is weighted higher so navigation prefers the
    // element roughly aligned with the current one over a closer-but-
    // diagonal one.
    const score = primary + cross * 2;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

function moveFocus(direction) {
  const current = document.activeElement;
  // On a slider, left/right change its value instead of leaving it.
  if (current?.type === 'range' && (direction === 'left' || direction === 'right')) {
    nudgeRange(current, direction === 'right' ? 1 : -1);
    return;
  }
  const next = findNextFocusable(current, direction);
  if (!next) return;
  next.focus({ preventScroll: true });
  next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

// Moves a range input by a twentieth of its span and fires 'input' the way
// a drag would, so React's onChange sees it.
function nudgeRange(el, sign) {
  const min = Number(el.min || 0);
  const max = Number(el.max || 100);
  const next = Math.max(min, Math.min(max, Number(el.value) + sign * ((max - min) / 20)));
  Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(el, String(next));
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function activateFocused() {
  const el = document.activeElement;
  // Nothing selected yet: A selects the first thing on screen.
  if (!el || el === document.body) {
    moveFocus('down');
    return;
  }
  if (el.type === 'range') return;
  const openKeyboard = getAction('onActivateInput');
  if (isTextEntry(el) && openKeyboard) {
    openKeyboard(el);
    return;
  }
  el.click();
}

function directionFromPad(pad) {
  if (pad.buttons[BUTTON.DPAD_UP]?.pressed) return 'up';
  if (pad.buttons[BUTTON.DPAD_DOWN]?.pressed) return 'down';
  if (pad.buttons[BUTTON.DPAD_LEFT]?.pressed) return 'left';
  if (pad.buttons[BUTTON.DPAD_RIGHT]?.pressed) return 'right';
  const [x, y] = pad.axes;
  if (y < -STICK_DEADZONE) return 'up';
  if (y > STICK_DEADZONE) return 'down';
  if (x < -STICK_DEADZONE) return 'left';
  if (x > STICK_DEADZONE) return 'right';
  return null;
}

function handleButtonDown(index) {
  switch (index) {
    case BUTTON.A: activateFocused(); break;
    case BUTTON.B: runAction('onBack'); break;
    case BUTTON.X: runAction('onX'); break;
    case BUTTON.Y: runAction('onY'); break;
    case BUTTON.LB: runAction('onPrev'); break;
    case BUTTON.RB: runAction('onNext'); break;
    case BUTTON.START: runAction('onStart'); break;
    default: break;
  }
}

const previousButtons = {};
// One { direction, since, lastRepeat } entry per pad index, reset whenever
// the held direction changes so switching directions doesn't inherit the
// old hold's repeat timing.
const dpadState = {};

function pollButtons(pad) {
  const prev = previousButtons[pad.index] || [];
  pad.buttons.forEach((button, i) => {
    if (button.pressed && !prev[i]) {
      enterPadNav();
      handleButtonDown(i);
    }
  });
  previousButtons[pad.index] = pad.buttons.map((b) => b.pressed);
}

function pollDirectional(pad, timestamp) {
  const direction = directionFromPad(pad);
  const state = dpadState[pad.index];
  if (!direction) {
    dpadState[pad.index] = null;
    return;
  }
  if (!state || state.direction !== direction) {
    enterPadNav();
    dpadState[pad.index] = { direction, since: timestamp, lastRepeat: timestamp };
    moveFocus(direction);
    return;
  }
  const heldFor = timestamp - state.since;
  const sinceRepeat = timestamp - state.lastRepeat;
  if (heldFor > REPEAT_DELAY_MS && sinceRepeat > REPEAT_RATE_MS) {
    state.lastRepeat = timestamp;
    moveFocus(direction);
  }
}

let rafId = null;

function pollGamepads(timestamp) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const pad of pads) {
    if (!pad) continue;
    pollButtons(pad);
    pollDirectional(pad, timestamp);
  }
  rafId = requestAnimationFrame(pollGamepads);
}

function anyPadConnected() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  return Array.from(pads).some(Boolean);
}

const KEY_DIRECTIONS = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

let started = false;

// Only polls while a controller is actually connected, so the app doesn't
// spend a requestAnimationFrame tick on this every frame when no one has
// one plugged in.
export function startGamepadNavigation() {
  if (started) return;
  started = true;

  const start = () => {
    if (rafId === null) rafId = requestAnimationFrame(pollGamepads);
  };
  const stop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  // The keyboard gets the same menu navigation as the D-pad: arrow keys
  // move the selection bar, Enter/Space activate (native), Esc goes back.
  // Arrow keys are left alone inside text fields so the caret still moves.
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const inText = isTextEntry(document.activeElement);
    const direction = KEY_DIRECTIONS[e.key];
    if (direction && !inText) {
      e.preventDefault();
      enterPadNav();
      moveFocus(direction);
    } else if (e.key === 'Tab') {
      enterPadNav();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (inText && !document.querySelector('.vkbd')) document.activeElement.blur();
      else runAction('onBack');
    }
  });

  window.addEventListener('gamepadconnected', start);
  window.addEventListener('gamepaddisconnected', () => {
    if (!anyPadConnected()) stop();
  });

  // A controller already plugged in before the app loaded doesn't always
  // fire 'gamepadconnected' — check once up front too.
  if (anyPadConnected()) start();
}
