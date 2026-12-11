// Keyboard input. Every frame the held direction becomes a move; E looks, R rests, P pauses,
// N or Space confirm. Held keys repeat, so holding a direction walks the pass steadily.

export const ACTION_NONE = 0;
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_LOOK = 4;
export const ACTION_REST = 8;

const MOVE_KEYS = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1],
};

export function createInput() {
  const held = new Map();
  const presses = [];
  window.addEventListener('keydown', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (MOVE_KEYS[key]) {
      event.preventDefault();
      held.set(key, MOVE_KEYS[key]);
      return;
    }
    if (key === ' ') presses.push(ACTION_CONFIRM);
    else if (key === 'p') presses.push(ACTION_PAUSE);
    else if (key === 'e') presses.push(ACTION_LOOK);
    else if (key === 'r') presses.push(ACTION_REST);
    else if (key === 'n') presses.push(ACTION_CONFIRM);
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    held.delete(key);
  });
  return {
    /** The direction to step this turn, or null when no key is held. */
    direction() {
      const last = [...held.values()].pop();
      return last ?? null;
    },
    takeActions() {
      let actions = ACTION_NONE;
      while (presses.length > 0) actions |= presses.shift();
      return actions;
    },
  };
}
