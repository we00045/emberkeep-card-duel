// Emberkeep — the three rivals and the three difficulties.
// Each rival has a chapter, a deck recipe (suit weights over the 72-card pool),
// a personality that shapes the AI, and a taunt line for the table.
export const RIVALS = [
  {
    id: 'sailor',
    chapter: 'Chapter I',
    name: 'Captain Wren',
    title: 'the Drowned Sailor',
    hp: 26,
    color: '#2f9dff',
    accent: '#9fd4ff',
    deckWeights: { ember: 5, tide: 11, thorn: 4, star: 4 },
    style: 'striker', // hits hard, telegraphs big strikes
    taunt: 'The sea took my ship. It will take your light.',
    intent: 'He is weighing his anchor — a heavy strike is coming.',
  },
  {
    id: 'witch',
    chapter: 'Chapter II',
    name: 'Sable',
    title: 'the Thorn Witch',
    hp: 28,
    color: '#5ec94a',
    accent: '#b5ec9f',
    deckWeights: { ember: 4, tide: 5, thorn: 11, star: 4 },
    style: 'poisoner', // stacks thorns, heals when hurt
    taunt: 'My garden grows where your light cannot reach.',
    intent: 'She is pruning her thorns — they will bloom on you.',
  },
  {
    id: 'herald',
    chapter: 'Chapter III',
    name: 'Vey',
    title: 'the Tide Herald',
    hp: 32,
    color: '#b48cff',
    accent: '#d9c2ff',
    deckWeights: { ember: 6, tide: 6, thorn: 6, star: 6 },
    style: 'balanced', // uses everything, adapts to the tide
    taunt: 'The tide does not hate you. It simply does not stop.',
    intent: 'The Herald reads the tide — expect anything.',
  },
];

export const DIFFICULTIES = [
  {
    id: 'apprentice',
    name: 'Apprentice',
    blurb: 'A gentle tide. Learn the ropes.',
    enemyHpMod: -6,
    enemyEnergyMod: -1,
    enemyDraw: 1,
    tideDouble: false,
  },
  {
    id: 'keeper',
    name: 'Keeper',
    blurb: 'The true duel, as the lighthouse keeps it.',
    enemyHpMod: 0,
    enemyEnergyMod: 0,
    enemyDraw: 2,
    tideDouble: false,
  },
  {
    id: 'master',
    name: 'Master',
    blurb: 'The tide at full strength. No mercy.',
    enemyHpMod: +6,
    enemyEnergyMod: +1,
    enemyDraw: 2,
    tideDouble: true, // every 3rd round the tide advances two phases
  },
];

export function rivalById(id) {
  return RIVALS.find((r) => r.id === id) ?? RIVALS[0];
}

export function difficultyById(id) {
  return DIFFICULTIES.find((d) => d.id === id) ?? DIFFICULTIES[1];
}
