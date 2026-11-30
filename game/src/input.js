// Keyboard and pointer input. Held keys steer the survivor; one-shot presses
// (gather, attack, eat, build, start, pause) are queued as bit flags and taken
// once by the loop, so a press between two frames is never lost or counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_GATHER = 4;
export const ACTION_ATTACK = 8;
export const ACTION_EAT = 16;
export const ACTION_FIRE = 32;
export const ACTION_SHELTER = 64;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Enter']);
const ATTACK = new Set(['Space']);
const GATHER = new Set(['KeyE']);
const EAT = new Set(['KeyQ']);
const FIRE = new Set(['Digit1']);
const SHELTER = new Set(['Digit2']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;

  function press(event, flag) {
    if (!event.repeat) actions |= flag;
    event.preventDefault();
  }

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) press(event, ACTION_CONFIRM);
    else if (ATTACK.has(event.code)) press(event, ACTION_ATTACK | ACTION_CONFIRM);
    else if (GATHER.has(event.code)) press(event, ACTION_GATHER);
    else if (EAT.has(event.code)) press(event, ACTION_EAT);
    else if (FIRE.has(event.code)) press(event, ACTION_FIRE);
    else if (SHELTER.has(event.code)) press(event, ACTION_SHELTER);
    else if (PAUSE.has(event.code)) press(event, ACTION_PAUSE);
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    up = false;
    down = false;
    left = false;
    right = false;
  });
  // Clicking swings the axe (and confirms on the title and end screens).
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_ATTACK | ACTION_CONFIRM;
  });

  return {
    /** -1, 0 or 1 on each axis, from the held movement keys. */
    move() {
      return {
        x: (right ? 1 : 0) - (left ? 1 : 0),
        y: (down ? 1 : 0) - (up ? 1 : 0),
      };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
