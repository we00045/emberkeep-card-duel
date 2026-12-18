// Emberkeep — the rival AI: readable intent, then a greedy turn.
// One job: decide what the enemy does, and tell the player first.
// The intent is shown during the player's turn, so a big strike can be answered
// with a shield, a thorn stack with a cleanse, a surge with a weaken.
// The AI is greedy but honest: it plays the best value it can afford, shaped by
// its rival's style (striker / poisoner / balanced), and never cheats — it draws
// and spends energy exactly like the player.
import { CARD_BY_ID, effectiveCost } from './cards.js';
import { maxEnergyFor, phaseName } from './engine.js';

/** What the enemy is about to do, for the intent bubble. */
export function computeIntent(state) {
  const enemy = state.enemy;
  const player = state.player;
  const phase = phaseName(state);
  // The intent previews the enemy's NEXT turn, so it is costed against the energy
  // it will have then, not the energy it has already spent this round.
  const nextEnergy = Math.max(0, maxEnergyFor(state.round) + state.difficulty.enemyEnergyMod);
  let bestStrike = 0;
  let bestShield = 0;
  let bestHeal = 0;
  let thornTotal = 0;
  for (const id of enemy.hand) {
    const card = CARD_BY_ID.get(id);
    const cost = effectiveCost(card, phase);
    if (cost > nextEnergy) continue;
    if (card.effect === 'strike' || card.effect === 'drain') {
      bestStrike = Math.max(bestStrike, card.power + enemy.empower + enemy.strikeBuff);
    }
    if (card.effect === 'shield') bestShield = Math.max(bestShield, card.power);
    if (card.effect === 'heal') bestHeal = Math.max(bestHeal, card.power);
    if (card.effect === 'thorn') thornTotal += card.power;
  }
  if (enemy.hp <= 12 && (bestHeal > 0 || bestShield > 0)) {
    return { kind: 'defend', text: `${state.rival.name} is falling back — shield and mend.`, value: Math.max(bestHeal, bestShield) };
  }
  if (thornTotal >= 5 && state.rival.style === 'poisoner') {
    return { kind: 'thorns', text: `${state.rival.name} is pruning thorns — they will bloom on you.`, value: thornTotal };
  }
  if (bestStrike >= 8) {
    return { kind: 'strike', text: `${state.rival.name} is winding up a heavy strike (${bestStrike}).`, value: bestStrike };
  }
  if (bestStrike > 0) {
    return { kind: 'strike', text: `${state.rival.name} will strike for ${bestStrike}.`, value: bestStrike };
  }
  if (bestShield > 0) {
    return { kind: 'defend', text: `${state.rival.name} is raising a guard.`, value: bestShield };
  }
  return { kind: 'wait', text: `${state.rival.name} is watching the tide.`, value: 0 };
}

function cardValue(state, card) {
  const enemy = state.enemy;
  const player = state.player;
  const style = state.rival.style;
  const phase = phaseName(state);
  let value = 0;
  const eff = (effect, power) => {
    switch (effect) {
      case 'strike': value += power * 2 + (player.hp <= power ? 12 : 0); break;
      case 'drain': value += power * 2 + 3; break;
      case 'shield': value += enemy.hp <= 14 ? power * 2 : power * 0.8; break;
      case 'heal': value += enemy.hp <= 14 ? power * 2.4 : power * 0.5; break;
      case 'draw': value += power * 2.5; break;
      case 'thorn': value += power * 1.8; break;
      case 'energy': value += power * 2; break;
      case 'weaken': value += power * 1.6; break;
      case 'cleanse': value += enemy.thorns > 0 ? 6 : 0; break;
      case 'empower': value += power * 1.5; break;
      default: break;
    }
  };
  eff(card.effect, card.power);
  if (card.extra) eff(card.extra.effect, card.extra.power);
  if (style === 'striker' && (card.effect === 'strike' || card.effect === 'drain')) value *= 1.3;
  if (style === 'poisoner' && card.effect === 'thorn') value *= 1.5;
  if (style === 'poisoner' && card.effect === 'heal') value *= 1.2;
  if (phase === 'tide' && card.suit === 'tide') value *= 1.2;
  return value / Math.max(1, effectiveCost(card, phase));
}

/** Plan the enemy's whole turn: a list of card ids, best value first. */
export function planEnemyTurn(state) {
  const enemy = state.enemy;
  const phase = phaseName(state);
  const scored = enemy.hand
    .map((id, index) => ({ index, id, card: CARD_BY_ID.get(id), value: cardValue(state, CARD_BY_ID.get(id)) }))
    .filter((s) => effectiveCost(s.card, phase) <= enemy.energy)
    .sort((a, b) => b.value - a.value);
  const plan = [];
  let energy = enemy.energy;
  let played = 0;
  for (const s of scored) {
    if (played >= 4) break;
    const cost = effectiveCost(s.card, phase);
    if (cost > energy) continue;
    // Draw and energy cards first when they unlock a bigger play.
    plan.push(s.id);
    energy -= cost;
    played += 1;
  }
  return plan;
}

/** Play one planned card (by current hand index) for the enemy. */
export function playEnemyCard(state, handIndex) {
  const enemy = state.enemy;
  const id = enemy.hand[handIndex];
  if (!id) return null;
  const card = CARD_BY_ID.get(id);
  const cost = effectiveCost(card, phaseName(state));
  if (enemy.energy < cost) return null;
  enemy.energy -= cost;
  enemy.hand.splice(handIndex, 1);
  enemy.pile.discard.push(id);
  return card;
}
