// Emberkeep — the duel engine: turns, combat, resonance, the tide dial, scoring.
// One job: the rules. It knows nothing about the canvas; it only changes state and
// records events (damage, heals, resonance, phase changes) for the renderer to show.
import {
  BASE_ENERGY, DRAW_PER_TURN, ENERGY_RAMP_EVERY, HAND_LIMIT, MAX_ENERGY,
  OPENING_HAND, PHASES, PLAYER_MAX_HP, SCORE_DAMAGE, SCORE_RESONANCE,
  SCORE_TRIAD, SCORE_WIN,
} from './config.js';
import { CARD_BY_ID, effectiveCost } from './cards.js';
import { buildDeck, createPile, drawCards, PLAYER_RECIPE } from './deck.js';
import { createRandom } from './random.js';
import { difficultyById, rivalById } from './rivals.js';

export function maxEnergyFor(round) {
  return Math.min(MAX_ENERGY, BASE_ENERGY + Math.floor((round - 1) / ENERGY_RAMP_EVERY));
}

export function createGame({ rivalId, difficultyId, seed }) {
  const rand = createRandom(seed);
  const rival = rivalById(rivalId);
  const difficulty = difficultyById(difficultyId);
  const playerDeck = buildDeck(PLAYER_RECIPE, 30, rand);
  const enemyDeck = buildDeck(rival.deckWeights, 24, rand);
  const state = {
    seed,
    rand,
    rival,
    difficulty,
    round: 1,
    phaseIndex: 0,
    turn: 'player',
    player: newSide(PLAYER_MAX_HP, playerDeck),
    enemy: newSide(rival.hp + difficulty.enemyHpMod, enemyDeck),
    score: 0,
    combo: 0,
    comboMult: 1,
    resonance: { ember: 0, tide: 0, thorn: 0, star: 0 },
    resonanceFired: { ember: false, tide: false, thorn: false, star: false },
    log: [],
    events: [],
    over: null,
    aiPlan: [],
    aiStep: 0,
  };
  drawCards(state.player.pile, state.player.hand, OPENING_HAND, HAND_LIMIT, state.rand);
  drawCards(state.enemy.pile, state.enemy.hand, OPENING_HAND, HAND_LIMIT, state.rand);
  state.player.energy = maxEnergyFor(1);
  state.player.maxEnergy = maxEnergyFor(1);
  state.enemy.energy = maxEnergyFor(1) + difficulty.enemyEnergyMod;
  state.enemy.maxEnergy = state.enemy.energy;
  pushLog(state, `Round 1 — the ${phaseName(state)} begins.`, 'info');
  return state;
}

function newSide(hp, deckIds) {
  return {
    hp, maxHp: hp, energy: 0, maxEnergy: 0,
    hand: [], pile: createPile(deckIds),
    shield: 0, thorns: 0, weaken: 0, empower: 0, strikeBuff: 0,
  };
}

export function phaseName(state) {
  return PHASES[state.phaseIndex];
}

export function phaseOfRound(round) {
  return PHASES[(round - 1) % PHASES.length];
}

function pushLog(state, text, kind) {
  state.log.push({ text, kind: kind ?? 'info' });
  if (state.log.length > 6) state.log.shift();
}

function pushEvent(state, event) {
  state.events.push(event);
  if (state.events.length > 24) state.events.shift();
}

function other(state, side) {
  return side === 'player' ? state.enemy : state.player;
}

function sideOf(state, name) {
  return name === 'player' ? state.player : state.enemy;
}

function comboMultFor(combo) {
  return Math.min(3, 1 + Math.floor(combo / 3));
}

/** Deal damage to a side, shield first, then HP. Returns damage actually dealt to HP. */
export function dealDamage(state, targetName, raw, sourceName) {
  const target = sideOf(state, targetName);
  let dmg = Math.max(0, raw);
  const blocked = Math.min(target.shield, dmg);
  target.shield -= blocked;
  dmg -= blocked;
  const hpBefore = target.hp;
  target.hp = Math.max(0, target.hp - dmg);
  const dealt = hpBefore - target.hp;
  if (sourceName === 'player' && dealt > 0) {
    state.score += dealt * SCORE_DAMAGE * state.comboMult;
  }
  pushEvent(state, { type: 'damage', side: targetName, amount: dealt, blocked });
  if (target.hp <= 0) finishDuel(state, targetName === 'enemy');
  return dealt;
}

function finishDuel(state, playerWon) {
  if (state.over) return;
  const stars = !playerWon ? 0 : state.player.hp >= 20 ? 3 : state.player.hp >= 10 ? 2 : 1;
  if (playerWon) {
    state.score += SCORE_WIN + state.player.hp * 10;
  }
  state.over = { won: playerWon, stars, score: state.score };
  pushLog(state, playerWon ? 'The light holds — you win the duel!' : 'The tide takes you…', playerWon ? 'win' : 'lose');
  pushEvent(state, { type: playerWon ? 'win' : 'lose', side: 'player', amount: 0 });
}

/** Apply one effect from `card` played by `byName` onto the duel. */
export function applyEffect(state, byName, card, effect, power) {
  const by = sideOf(state, byName);
  const foe = other(state, byName);
  const phase = phaseName(state);
  switch (effect) {
    case 'strike': {
      let dmg = power + by.empower + by.strikeBuff;
      if (by.weaken > 0) dmg = Math.max(0, dmg - by.weaken);
      if (card.suit === 'ember' && phase === 'ember') dmg += 1;
      by.empower = 0;
      by.weaken = 0;
      dealDamage(state, byName === 'player' ? 'enemy' : 'player', dmg, byName);
      break;
    }
    case 'drain': {
      let dmg = power + by.empower + by.strikeBuff;
      if (by.weaken > 0) dmg = Math.max(0, dmg - by.weaken);
      if (card.suit === 'ember' && phase === 'ember') dmg += 1;
      by.empower = 0;
      by.weaken = 0;
      dealDamage(state, byName === 'player' ? 'enemy' : 'player', dmg, byName);
      const healed = Math.ceil(power / 2);
      by.hp = Math.min(by.maxHp, by.hp + healed);
      pushEvent(state, { type: 'heal', side: byName, amount: healed });
      break;
    }
    case 'shield': {
      let amount = power + (card.suit === 'star' && phase === 'star' ? 2 : 0);
      by.shield += amount;
      pushEvent(state, { type: 'shield', side: byName, amount });
      break;
    }
    case 'heal': {
      let amount = power + (card.suit === 'star' && phase === 'star' ? 2 : 0);
      const before = by.hp;
      by.hp = Math.min(by.maxHp, by.hp + amount);
      pushEvent(state, { type: 'heal', side: byName, amount: by.hp - before });
      break;
    }
    case 'draw': {
      const drawn = drawCards(by.pile, by.hand, power, HAND_LIMIT, state.rand);
      pushEvent(state, { type: 'draw', side: byName, amount: drawn });
      break;
    }
    case 'thorn': {
      let amount = power + (card.suit === 'thorn' && phase === 'thorn' ? 1 : 0);
      foe.thorns += amount;
      pushEvent(state, { type: 'thorn', side: byName === 'player' ? 'enemy' : 'player', amount });
      break;
    }
    case 'energy': {
      by.energy = Math.min(by.maxEnergy + 2, by.energy + power);
      pushEvent(state, { type: 'energy', side: byName, amount: power });
      break;
    }
    case 'weaken': {
      foe.weaken += power;
      pushEvent(state, { type: 'weaken', side: byName === 'player' ? 'enemy' : 'player', amount: power });
      break;
    }
    case 'cleanse': {
      by.thorns = 0;
      pushEvent(state, { type: 'cleanse', side: byName, amount: 0 });
      break;
    }
    case 'empower': {
      by.empower += power;
      pushEvent(state, { type: 'empower', side: byName, amount: power });
      break;
    }
    default:
      break;
  }
}

/** Resonance: the 2nd card of a suit in one turn fires its suit bonus; the 3rd fires a triad. */
function checkResonance(state, byName, card) {
  if (byName !== 'player') return;
  const suit = card.suit;
  state.resonance[suit] += 1;
  const count = state.resonance[suit];
  if (count === 2 && !state.resonanceFired[suit]) {
    state.resonanceFired[suit] = true;
    fireResonance(state, suit, 1);
  } else if (count === 3) {
    fireResonance(state, suit, 2);
    state.score += SCORE_TRIAD * state.comboMult;
    pushLog(state, `TRIAD! Three ${suit} cards.`, 'triad');
    pushEvent(state, { type: 'triad', side: 'player', amount: 0 });
  }
}

function fireResonance(state, suit, times) {
  const by = state.player;
  const foe = state.enemy;
  state.score += SCORE_RESONANCE * times * state.comboMult;
  if (suit === 'ember') {
    by.strikeBuff += 2 * times;
    pushLog(state, `Ember resonance: strikes +${2 * times}.`, 'resonance');
  } else if (suit === 'tide') {
    const drawn = drawCards(by.pile, by.hand, times, HAND_LIMIT, state.rand);
    pushLog(state, `Tide resonance: draw ${drawn}.`, 'resonance');
  } else if (suit === 'thorn') {
    foe.thorns += 2 * times;
    pushLog(state, `Thorn resonance: +${2 * times} thorns.`, 'resonance');
  } else if (suit === 'star') {
    by.shield += 4 * times;
    pushLog(state, `Star resonance: +${4 * times} shield.`, 'resonance');
  }
  pushEvent(state, { type: 'resonance', side: 'player', amount: 0, suit });
}

/** Play the card at `handIndex` for the player. Returns false when it cannot be played. */
export function playCard(state, handIndex) {
  if (state.over || state.turn !== 'player') return false;
  const player = state.player;
  const id = player.hand[handIndex];
  if (!id) return false;
  const card = CARD_BY_ID.get(id);
  const cost = effectiveCost(card, phaseName(state));
  if (player.energy < cost) return false;
  player.energy -= cost;
  player.hand.splice(handIndex, 1);
  player.pile.discard.push(id);
  state.combo += 1;
  state.comboMult = comboMultFor(state.combo);
  applyEffect(state, 'player', card, card.effect, card.power);
  if (card.extra && !state.over) applyEffect(state, 'player', card, card.extra.effect, card.extra.power);
  if (!state.over) checkResonance(state, 'player', card);
  pushLog(state, `You play ${card.name}.`, 'player');
  return true;
}

/** Thorns bite at the end of the afflicted side's turn, then halve. */
function tickThorns(state, sideName) {
  const side = sideOf(state, sideName);
  if (side.thorns <= 0 || state.over) return;
  const dmg = side.thorns;
  side.thorns = Math.floor(side.thorns / 2);
  dealDamage(state, sideName, dmg, sideName === 'player' ? 'enemy' : 'player');
  pushLog(state, `Thorns bite ${sideName === 'player' ? 'you' : state.rival.name} for ${dmg}.`, 'thorn');
}

/** End the player's turn: thorns tick, then the enemy acts (planned by ai.js). */
export function endPlayerTurn(state) {
  if (state.over || state.turn !== 'player') return;
  tickThorns(state, 'player');
  if (state.over) return;
  state.turn = 'enemy';
  state.combo = 0;
  state.comboMult = 1;
}

/** After the enemy's actions, advance the round and start the player's turn. */
export function startPlayerTurn(state) {
  if (state.over) return;
  tickThorns(state, 'enemy');
  if (state.over) return;
  state.round += 1;
  if (state.difficulty.tideDouble && state.round % 3 === 0) {
    state.phaseIndex = (state.phaseIndex + 2) % PHASES.length;
  } else {
    state.phaseIndex = (state.phaseIndex + 1) % PHASES.length;
  }
  const player = state.player;
  player.shield = 0;
  player.strikeBuff = 0;
  player.maxEnergy = maxEnergyFor(state.round);
  player.energy = player.maxEnergy;
  state.resonance = { ember: 0, tide: 0, thorn: 0, star: 0 };
  state.resonanceFired = { ember: false, tide: false, thorn: false, star: false };
  drawCards(player.pile, player.hand, DRAW_PER_TURN, HAND_LIMIT, state.rand);
  state.turn = 'player';
  pushLog(state, `Round ${state.round} — the ${phaseName(state)} rises.`, 'info');
  pushEvent(state, { type: 'phase', side: 'player', amount: 0 });
}

/** Start the enemy's turn: shield resets, energy refills, it draws, then acts. */
export function startEnemyTurn(state) {
  if (state.over) return;
  const enemy = state.enemy;
  enemy.shield = 0;
  enemy.strikeBuff = 0;
  enemy.maxEnergy = maxEnergyFor(state.round) + state.difficulty.enemyEnergyMod;
  enemy.energy = Math.max(0, enemy.maxEnergy);
  drawCards(enemy.pile, enemy.hand, state.difficulty.enemyDraw, HAND_LIMIT, state.rand);
}
