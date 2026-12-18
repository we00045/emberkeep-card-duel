// Emberkeep — boot and the one loop: input is read every frame, the engine advances
// the duel, the renderer paints what is there. The game moves between screens:
// title → select → duel → win / loss, with pause and help overlays.
// ?seed=N fixes the deal. ?shot=title|play|win|loss (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, PROGRESS_KEY } from './config.js';
import { CARD_BY_ID, effectiveCost } from './cards.js';
import { applyEffect, createGame, endPlayerTurn, phaseName, playCard, startEnemyTurn, startPlayerTurn } from './engine.js';
import { computeIntent, planEnemyTurn, playEnemyCard } from './ai.js';
import { createInput, ACTION } from './input.js';
import { createRenderer, SCREEN_DUEL, SCREEN_HELP, SCREEN_LOSS, SCREEN_PAUSED, SCREEN_SELECT, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { isMuted, setMuted, sfx } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

const app = {
  screen: SCREEN_TITLE,
  game: null,
  ui: { hoverCard: -1, selected: -1, hoverButton: null, playedCard: null, rects: {}, selectedRival: 'sailor', selectedDifficulty: 'keeper' },
  intent: null,
  best: readBest(),
  progress: readProgress(),
  burst: false,
  returnTo: SCREEN_TITLE,
  aiQueue: [],
  aiTimer: 0,
  aiWait: 0,
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function readProgress() {
  try {
    return JSON.parse(window.localStorage.getItem(PROGRESS_KEY) ?? '{}');
  } catch {
    return {};
  }
}

function saveProgress(progress) {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // See saveBest.
  }
}

function startDuel(rivalId, difficultyId, duelSeed) {
  const game = createGame({ rivalId, difficultyId, seed: duelSeed ?? seed });
  app.game = game;
  app.screen = SCREEN_DUEL;
  app.ui.selected = -1;
  app.ui.playedCard = null;
  app.aiQueue = [];
  app.intent = computeIntent(game);
  sfx.turn();
}

function refreshIntent() {
  if (app.game && !app.game.over) app.intent = computeIntent(app.game);
}

function inRect(x, y, rect) {
  return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function drainEvents() {
  const game = app.game;
  if (!game) return;
  while (game.events.length > 0) {
    const ev = game.events.shift();
    if (ev.type === 'damage') {
      const target = ev.side === 'enemy' ? { x: 530, y: 57 } : { x: 530, y: 513 };
      if (ev.amount > 0) {
        renderer.addFloater(target.x, target.y, `-${ev.amount}`, '#ff7a7a', ev.amount >= 10);
        if (ev.amount >= 10) renderer.addShake(9);
        else if (ev.amount >= 6) renderer.addShake(5);
        sfx.hit();
      }
      if (ev.blocked > 0) renderer.addFloater(target.x, target.y - 24, `blocked ${ev.blocked}`, '#7fc4ff', false);
    } else if (ev.type === 'heal') {
      const target = ev.side === 'enemy' ? { x: 530, y: 57 } : { x: 530, y: 513 };
      if (ev.amount > 0) renderer.addFloater(target.x, target.y, `+${ev.amount}`, '#7ddc6a', false);
      sfx.heal();
    } else if (ev.type === 'shield') {
      const target = ev.side === 'enemy' ? { x: 530, y: 57 } : { x: 530, y: 513 };
      renderer.addFloater(target.x, target.y, `+${ev.amount} shield`, '#7fc4ff', false);
      sfx.shield();
    } else if (ev.type === 'thorn') {
      const target = ev.side === 'enemy' ? { x: 760, y: 57 } : { x: 760, y: 513 };
      renderer.addFloater(target.x, target.y, `+${ev.amount} thorns`, '#7ddc6a', false);
      sfx.thorn();
    } else if (ev.type === 'draw') {
      sfx.draw();
    } else if (ev.type === 'resonance') {
      renderer.addFloater(640, 420, 'RESONANCE!', '#ffd94d', true);
      sfx.resonance();
    } else if (ev.type === 'triad') {
      renderer.addFloater(640, 380, 'TRIAD ×2!', '#ffd94d', true);
      renderer.addShake(6);
      sfx.resonance();
    } else if (ev.type === 'phase') {
      renderer.addPhaseSweep();
      sfx.phase();
    } else if (ev.type === 'win') {
      renderer.burstEmbers(640, 300, 90);
      sfx.win();
    } else if (ev.type === 'lose') {
      sfx.lose();
    }
  }
}

function checkOver() {
  const game = app.game;
  if (!game || !game.over || app.screen !== SCREEN_DUEL) return;
  if (game.over.won) {
    app.screen = SCREEN_WIN;
    const prev = app.progress[game.rival.id] ?? 0;
    if (game.over.stars > prev) {
      app.progress[game.rival.id] = game.over.stars;
      saveProgress(app.progress);
    }
    if (game.score > app.best) {
      app.best = game.score;
      saveBest(app.best);
    }
  } else {
    app.screen = SCREEN_LOSS;
  }
}

function enemyPlayOne(id) {
  const game = app.game;
  const idx = game.enemy.hand.indexOf(id);
  if (idx < 0) return;
  const card = playEnemyCard(game, idx);
  if (!card) return;
  app.ui.playedCard = { card, cost: effectiveCost(card, phaseName(game)), t: 0 };
  applyEffect(game, 'enemy', card, card.effect, card.power);
  if (card.extra && !game.over) applyEffect(game, 'enemy', card, card.extra.effect, card.extra.power);
}

function endTurn() {
  const game = app.game;
  if (!game || game.over || game.turn !== 'player') return;
  app.ui.selected = -1;
  endPlayerTurn(game);
  if (game.over) return;
  startEnemyTurn(game);
  app.aiQueue = planEnemyTurn(game);
  app.aiTimer = 0;
  app.aiWait = 0;
  sfx.turn();
}

function stepAi(dt) {
  const game = app.game;
  if (!game || game.turn !== 'enemy' || game.over) return;
  app.aiTimer += dt;
  if (app.aiQueue.length > 0) {
    if (app.aiTimer >= 0.75) {
      app.aiTimer = 0;
      enemyPlayOne(app.aiQueue.shift());
    }
  } else {
    app.aiWait += dt;
    if (app.aiWait >= 0.6) {
      app.aiWait = 0;
      startPlayerTurn(game);
      refreshIntent();
      sfx.turn();
    }
  }
}

function playSelected() {
  const game = app.game;
  const idx = app.ui.selected;
  if (!game || idx < 0 || game.turn !== 'player' || game.over) return;
  const card = CARD_BY_ID.get(game.player.hand[idx]);
  if (!card) return;
  const cost = effectiveCost(card, phaseName(game));
  if (game.player.energy < cost) {
    renderer.addFloater(640, 480, 'Not enough energy', '#ff7a7a', false);
    return;
  }
  app.ui.playedCard = { card, cost, t: 0 };
  if (playCard(game, idx)) {
    app.ui.selected = -1;
    sfx.play();
    refreshIntent();
  }
}

function handleClick(x, y) {
  const ui = app.ui;
  const rects = ui.rects;
  if (app.screen === SCREEN_TITLE) {
    if (inRect(x, y, rects.start)) { sfx.click(); app.screen = SCREEN_SELECT; return; }
    if (inRect(x, y, rects.howto)) { sfx.click(); app.returnTo = SCREEN_TITLE; app.screen = SCREEN_HELP; return; }
    return;
  }
  if (app.screen === SCREEN_SELECT) {
    for (const r of rects.rivals ?? []) {
      if (inRect(x, y, r)) { sfx.click(); ui.selectedRival = r.id; return; }
    }
    for (const d of rects.difficulties ?? []) {
      if (inRect(x, y, d)) { sfx.click(); ui.selectedDifficulty = d.id; return; }
    }
    if (inRect(x, y, rects.begin)) { sfx.click(); startDuel(ui.selectedRival, ui.selectedDifficulty); return; }
    if (inRect(x, y, rects.back)) { sfx.click(); app.screen = SCREEN_TITLE; return; }
    return;
  }
  if (app.screen === SCREEN_HELP) {
    if (inRect(x, y, rects.close)) { sfx.click(); app.screen = app.returnTo; return; }
    return;
  }
  if (app.screen === SCREEN_WIN) {
    if (inRect(x, y, rects.next)) {
      sfx.click();
      const idx = ['sailor', 'witch', 'herald'].indexOf(app.game.rival.id) + 1;
      startDuel(['sailor', 'witch', 'herald'][idx], app.game.difficulty.id);
      return;
    }
    if (inRect(x, y, rects.rematch)) { sfx.click(); startDuel(app.game.rival.id, app.game.difficulty.id); return; }
    if (inRect(x, y, rects.title)) { sfx.click(); app.screen = SCREEN_TITLE; return; }
    return;
  }
  if (app.screen === SCREEN_LOSS) {
    if (inRect(x, y, rects.retry)) { sfx.click(); startDuel(app.game.rival.id, app.game.difficulty.id); return; }
    if (inRect(x, y, rects.title)) { sfx.click(); app.screen = SCREEN_TITLE; return; }
    return;
  }
  if (app.screen === SCREEN_PAUSED) return;
  // duel
  const game = app.game;
  if (!game) return;
  if (inRect(x, y, rects.endTurn)) { sfx.click(); endTurn(); return; }
  if (game.turn !== 'player' || game.over) return;
  for (let i = game.player.hand.length - 1; i >= 0; i -= 1) {
    const rect = renderer.handCardRect(i, game.player.hand.length, ui.hoverCard, ui.selected);
    if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
      if (ui.selected === i) playSelected();
      else { ui.selected = i; sfx.click(); }
      return;
    }
  }
  ui.selected = -1;
}

function handleHover(x, y) {
  const ui = app.ui;
  ui.hoverCard = -1;
  ui.hoverButton = null;
  const game = app.game;
  if (app.screen === SCREEN_DUEL && game && game.turn === 'player' && !game.over) {
    for (let i = game.player.hand.length - 1; i >= 0; i -= 1) {
      const rect = renderer.handCardRect(i, game.player.hand.length, -1, ui.selected);
      if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
        ui.hoverCard = i;
        break;
      }
    }
  }
  const rects = ui.rects;
  const buttons = [
    ['start', rects.start], ['howto', rects.howto], ['begin', rects.begin], ['back', rects.back],
    ['end', rects.endTurn], ['next', rects.next], ['rematch', rects.rematch], ['retry', rects.retry],
    ['title', rects.title], ['close', rects.close],
  ];
  for (const [name, rect] of buttons) {
    if (inRect(x, y, rect)) { ui.hoverButton = name; break; }
  }
  for (const d of rects.difficulties ?? []) {
    if (inRect(x, y, d)) { ui.hoverButton = `diff-${d.id}`; break; }
  }
}

function handleAction(action, arg) {
  if (action === ACTION.MUTE) {
    setMuted(!isMuted());
    return;
  }
  if (action === ACTION.HELP) {
    if (app.screen === SCREEN_HELP) app.screen = app.returnTo;
    else if (app.screen === SCREEN_DUEL || app.screen === SCREEN_TITLE) {
      app.returnTo = app.screen;
      app.screen = SCREEN_HELP;
    }
    return;
  }
  if (action === ACTION.PAUSE) {
    if (app.screen === SCREEN_DUEL) app.screen = SCREEN_PAUSED;
    else if (app.screen === SCREEN_PAUSED) app.screen = SCREEN_DUEL;
    return;
  }
  if (app.screen === SCREEN_PAUSED) return;
  if (action === ACTION.SELECT && app.screen === SCREEN_DUEL) {
    const game = app.game;
    if (game && arg >= 0 && arg < game.player.hand.length) {
      if (app.ui.selected === arg) playSelected();
      else app.ui.selected = arg;
    }
    return;
  }
  if (action === ACTION.PLAY && app.screen === SCREEN_DUEL) { playSelected(); return; }
  if (action === ACTION.END_TURN && app.screen === SCREEN_DUEL) { endTurn(); return; }
  if (action === ACTION.DESELECT) {
    if (app.screen === SCREEN_HELP) app.screen = app.returnTo;
    else app.ui.selected = -1;
  }
}

function runShot(name) {
  stageShot(name, app, seed);
  let painted = 0;
  function paint() {
    renderer.draw(app, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  createInput(canvas, { onClick: handleClick, onHover: handleHover, onAction: handleAction });
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (app.ui.playedCard) {
      app.ui.playedCard.t += dt;
      if (app.ui.playedCard.t > 1.6) app.ui.playedCard = null;
    }
    stepAi(dt);
    drainEvents();
    checkOver();
    renderer.draw(app, dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

window.__emberkeep = app;
if (shot) runShot(shot);
else runGame();
