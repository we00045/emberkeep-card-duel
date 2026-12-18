// Emberkeep — mouse + keyboard input for the duel.
// One job: turn pointer and key events into game actions the main loop reads.
// Click a card to select it (click again, or Enter, to play it); Space ends the turn.
// Number keys 1-8 select a hand card; H help; M mute; P pause; Esc deselect.
export const ACTION = {
  PLAY: 'play',
  END_TURN: 'end-turn',
  NEXT: 'next',
  RETRY: 'retry',
  START: 'start',
  HELP: 'help',
  MUTE: 'mute',
  PAUSE: 'pause',
  SELECT: 'select',
  DESELECT: 'deselect',
};

export function createInput(canvas, hooks) {
  const state = { mouseX: -1, mouseY: -1, clicked: null, hoverCard: -1 };

  function pos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = pos(event);
    state.mouseX = p.x;
    state.mouseY = p.y;
    if (hooks.onHover) hooks.onHover(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => {
    state.mouseX = -1;
    state.mouseY = -1;
    if (hooks.onHover) hooks.onHover(-1, -1);
  });
  canvas.addEventListener('click', (event) => {
    const p = pos(event);
    state.clicked = p;
    if (hooks.onClick) hooks.onClick(p.x, p.y);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key >= '1' && key <= '8') {
      if (hooks.onAction) hooks.onAction(ACTION.SELECT, Number.parseInt(key, 10) - 1);
      return;
    }
    switch (key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (hooks.onAction) hooks.onAction(event.key === ' ' ? ACTION.END_TURN : ACTION.PLAY);
        break;
      case 'Escape':
        if (hooks.onAction) hooks.onAction(ACTION.DESELECT);
        break;
      case 'h':
      case 'H':
        if (hooks.onAction) hooks.onAction(ACTION.HELP);
        break;
      case 'm':
      case 'M':
        if (hooks.onAction) hooks.onAction(ACTION.MUTE);
        break;
      case 'p':
      case 'P':
        if (hooks.onAction) hooks.onAction(ACTION.PAUSE);
        break;
      default:
        break;
    }
  });

  return state;
}
