// Emberkeep — decks: build, shuffle, draw, discard.
// A deck is a shuffled pile of card ids; the hand is a list of card ids.
// The player's 30-card deck is dealt from the 72-card pool by suit recipe;
// each rival's 24-card deck follows its own weights.
import { CARDS } from './cards.js';
import { shuffle } from './random.js';

export function buildDeck(recipe, size, rand) {
  const pool = [];
  for (const [suit, weight] of Object.entries(recipe)) {
    const cards = CARDS.filter((c) => c.suit === suit);
    for (let i = 0; i < weight; i += 1) pool.push(cards[i % cards.length].id);
  }
  shuffle(pool, rand);
  const deck = [];
  while (deck.length < size) {
    deck.push(...shuffle(pool.slice(), rand));
  }
  return deck.slice(0, size);
}

export const PLAYER_RECIPE = { ember: 8, tide: 7, thorn: 7, star: 8 };

export function createPile(cardIds) {
  return { draw: cardIds.slice(), discard: [] };
}

export function drawCards(pile, hand, count, limit, rand) {
  let drawn = 0;
  for (let i = 0; i < count; i += 1) {
    if (hand.length >= limit) break;
    if (pile.draw.length === 0) {
      if (pile.discard.length === 0) break;
      pile.draw = shuffle(pile.discard, rand);
      pile.discard = [];
    }
    hand.push(pile.draw.pop());
    drawn += 1;
  }
  return drawn;
}

export function discardCard(pile, hand, index) {
  const [id] = hand.splice(index, 1);
  if (id) pile.discard.push(id);
  return id;
}
