// Emberkeep — screenshot staging: play the real rules forward from a fresh game
// with a fixed seed, steered by a simple autopilot, so each frame is what a real
// game looks like and the same seed always gives the same frame.
// ?shot=title|play|win|loss (with &seed=N).
import { CARD_BY_ID, effectiveCost } from './cards.js';
import { applyEffect, createGame, endPlayerTurn, phaseName, playCard, startEnemyTurn, startPlayerTurn } from './engine.js';
import { computeIntent, planEnemyTurn, playEnemyCard } from './ai.js';

function scorePlay(state, card, cost) {
  let v = 0;
  if (card.effect === 'strike' || card.effect === 'drain') v = card.power * 2;
  else if (card.effect === 'shield') v = state.player.hp < 18 ? card.power * 2 : card.power * 0.5;
  else if (card.effect === 'heal') v = state.player.hp < 20 ? card.power * 2 : 0.5;
  else if (card.effect === 'draw') v = 4;
  else if (card.effect === 'energy') v = 3;
  else if (card.effect === 'thorn') v = card.power * 1.5;
  else v = 2;
  return v / Math.max(1, cost);
}

/** Good play: the best value affordable, shields and heals when hurt. */
function autoPlayGood(state) {
  const phase = phaseName(state);
  let guard = 0;
  while (guard < 8 && !state.over) {
    guard += 1;
    const playable = state.player.hand
      .map((id, i) => ({ i, card: CARD_BY_ID.get(id), cost: effectiveCost(CARD_BY_ID.get(id), phase) }))
      .filter((x) => x.cost <= state.player.energy)
      .map((x) => ({ ...x, v: scorePlay(state, x.card, x.cost) }))
      .sort((a, b) => b.v - a.v);
    if (playable.length === 0 || playable[0].v <= 0.4) break;
    if (!playCard(state, playable[0].i)) break;
  }
}

/** Bad play: only the first affordable strike, never a shield or a heal. */
function autoPlayBad(state) {
  const phase = phaseName(state);
  for (let i = 0; i < state.player.hand.length; i += 1) {
    const card = CARD_BY_ID.get(state.player.hand[i]);
    if ((card.effect === 'strike' || card.effect === 'drain') && effectiveCost(card, phase) <= state.player.energy) {
      playCard(state, i);
      return;
    }
  }
}

/** The enemy's whole turn, instantly (no animation delays in a staged shot). */
function enemyTurnInstant(state) {
  startEnemyTurn(state);
  const plan = planEnemyTurn(state);
  for (const id of plan) {
    const idx = state.enemy.hand.indexOf(id);
    if (idx < 0) continue;
    const card = playEnemyCard(state, idx);
    if (!card) continue;
    applyEffect(state, 'enemy', card, card.effect, card.power);
    if (card.extra && !state.over) applyEffect(state, 'enemy', card, card.extra.effect, card.extra.power);
    if (state.over) return;
  }
}

function runRounds(state, rounds, playFn) {
  for (let r = 0; r < rounds; r += 1) {
    if (state.over) return;
    playFn(state);
    if (state.over) return;
    endPlayerTurn(state);
    if (state.over) return;
    enemyTurnInstant(state);
    if (state.over) return;
    startPlayerTurn(state);
  }
}

/** Stage `name` on the app and return the screen to draw. */
export function stageShot(name, app, seed) {
  if (name === 'title') {
    app.screen = 'title';
    app.best = 2450;
    return;
  }
  const game = createGame({ rivalId: name === 'loss' ? 'herald' : 'sailor', difficultyId: 'keeper', seed });
  app.game = game;
  if (name === 'play') {
    runRounds(game, 3, autoPlayGood);
    // Round 4, mid-turn: play two Ember cards to light a resonance, hand still full.
    const phase = phaseName(game);
    let played = 0;
    for (let i = game.player.hand.length - 1; i >= 0 && played < 2; i -= 1) {
      const card = CARD_BY_ID.get(game.player.hand[i]);
      if (card.suit === 'ember' && effectiveCost(card, phase) <= game.player.energy) {
        const shown = card;
        if (playCard(game, i)) {
          played += 1;
          app.ui.playedCard = { card: shown, cost: effectiveCost(shown, phase), t: 0.4 };
        }
      }
    }
    if (played === 0) {
      const i = game.player.hand.findIndex((id) => effectiveCost(CARD_BY_ID.get(id), phase) <= game.player.energy);
      if (i >= 0) {
        const shown = CARD_BY_ID.get(game.player.hand[i]);
        if (playCard(game, i)) app.ui.playedCard = { card: shown, cost: effectiveCost(shown, phase), t: 0.4 };
      }
    }
    app.screen = 'duel';
    app.intent = computeIntent(game);
    return;
  }
  if (name === 'win') {
    runRounds(game, 40, autoPlayGood);
    app.screen = game.over && game.over.won ? 'win' : 'duel';
    app.burst = true;
    return;
  }
  // loss
  runRounds(game, 40, autoPlayBad);
  app.screen = game.over && !game.over.won ? 'loss' : 'duel';
}
