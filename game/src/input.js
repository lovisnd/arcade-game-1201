// Keyboard and mouse input, read once per frame. The skiff follows the
// mouse when it moves and answers the arrow keys / A-D otherwise; Space,
// click or tap dashes, Enter/Space confirms, P pauses, M mutes, R restarts.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_DASH = 4;
export const ACTION_MUTE = 8;
export const ACTION_RESTART = 16;

export function createInput(canvas) {
  let left = false;
  let right = false;
  let mouseX = null;
  let mouseActive = false;
  let queued = 0;

  function press(action) {
    queued |= action;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    switch (event.code) {
      case 'ArrowLeft':
      case 'KeyA':
        left = true;
        event.preventDefault();
        break;
      case 'ArrowRight':
      case 'KeyD':
        right = true;
        event.preventDefault();
        break;
      case 'Space':
        press(ACTION_DASH | ACTION_CONFIRM);
        event.preventDefault();
        break;
      case 'Enter':
        press(ACTION_CONFIRM);
        break;
      case 'KeyP':
      case 'Escape':
        press(ACTION_PAUSE);
        break;
      case 'KeyM':
        press(ACTION_MUTE);
        break;
      case 'KeyR':
        press(ACTION_RESTART);
        break;
      default:
        break;
    }
  });
  window.addEventListener('keyup', (event) => {
    switch (event.code) {
      case 'ArrowLeft':
      case 'KeyA':
        left = false;
        break;
      case 'ArrowRight':
      case 'KeyD':
        right = false;
        break;
      default:
        break;
    }
  });

  function pointFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return (event.clientX - rect.left) * (canvas.width / rect.width);
  }
  canvas.addEventListener('pointermove', (event) => {
    mouseX = pointFromEvent(event);
    mouseActive = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    mouseX = pointFromEvent(event);
    mouseActive = true;
    // Keep steering even if the pointer slides off the canvas mid-drag.
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // Some browsers refuse capture on a synthetic event; steering still works.
    }
    press(ACTION_DASH | ACTION_CONFIRM);
  });

  return {
    /** -1, 0 or 1 from the keys; null when the mouse is steering instead. */
    direction() {
      if (left && !right) return -1;
      if (right && !left) return 1;
      return 0;
    },
    /** The mouse's x in canvas pixels, or null when the mouse never moved. */
    mouseX() {
      return mouseActive ? mouseX : null;
    },
    /** Actions queued since the last read; reading clears them. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
  };
}
