// Emberkeep — the card collection: 72 unique cards, 18 per suit.
// Effect vocabulary (small on purpose, so every card reads at a glance):
//   strike  deal power damage · shield  gain power block · heal  restore power HP
//   draw    draw power cards · thorn   apply power thorns (damage at end of their turn)
//   drain   deal power damage and heal half of it · energy  gain power energy now
//   weaken  their next strike loses power · cleanse  clear your thorns, heal power
//   empower your next strike gains power
// A card may carry one `extra` effect besides its main one.
// `text` is what the card shows; `flavor` is the story line under it.
export const CARDS = [
  // ---- Ember (red flame): direct damage, the suit of the lighthouse fire ----
  { id: 'ember-01', name: 'Kindling Spark', suit: 'ember', cost: 1, power: 3, effect: 'strike', text: 'Deal 3 damage.', flavor: 'Every great fire starts small.' },
  { id: 'ember-02', name: 'Cinder Flick', suit: 'ember', cost: 1, power: 4, effect: 'strike', text: 'Deal 4 damage.', flavor: 'It bites before you see it.' },
  { id: 'ember-03', name: 'Flare', suit: 'ember', cost: 1, power: 2, effect: 'strike', extra: { effect: 'draw', power: 1 }, text: 'Deal 2 damage. Draw 1 card.', flavor: 'Light first, then the way.' },
  { id: 'ember-04', name: 'Ashen Blade', suit: 'ember', cost: 2, power: 6, effect: 'strike', text: 'Deal 6 damage.', flavor: 'Forged in the lighthouse forge.' },
  { id: 'ember-05', name: 'Ember Fan', suit: 'ember', cost: 2, power: 4, effect: 'strike', extra: { effect: 'draw', power: 1 }, text: 'Deal 4 damage. Draw 1 card.', flavor: 'Fan the coals, find the spark.' },
  { id: 'ember-06', name: 'Bonfire Roar', suit: 'ember', cost: 2, power: 5, effect: 'strike', extra: { effect: 'thorn', power: 2 }, text: 'Deal 5 damage. Apply 2 thorns.', flavor: 'The fire throws sparks.' },
  { id: 'ember-07', name: 'Spark Dance', suit: 'ember', cost: 2, power: 3, effect: 'strike', extra: { effect: 'energy', power: 1 }, text: 'Deal 3 damage. Gain 1 energy.', flavor: 'Quick feet, quicker flame.' },
  { id: 'ember-08', name: 'Hearth Guard', suit: 'ember', cost: 2, power: 3, effect: 'strike', extra: { effect: 'shield', power: 4 }, text: 'Deal 3 damage. Gain 4 shield.', flavor: 'Warmth is a wall too.' },
  { id: 'ember-09', name: 'Forge Breath', suit: 'ember', cost: 3, power: 8, effect: 'strike', text: 'Deal 8 damage.', flavor: 'The bellows sing.' },
  { id: 'ember-10', name: 'Molten Rain', suit: 'ember', cost: 3, power: 6, effect: 'strike', extra: { effect: 'thorn', power: 2 }, text: 'Deal 6 damage. Apply 2 thorns.', flavor: 'It rains fire on the tide.' },
  { id: 'ember-11', name: 'Pyre Hymn', suit: 'ember', cost: 3, power: 7, effect: 'drain', text: 'Deal 7 damage. Heal 3.', flavor: 'The hymn feeds the singer.' },
  { id: 'ember-12', name: 'Ash Storm', suit: 'ember', cost: 3, power: 5, effect: 'strike', extra: { effect: 'weaken', power: 2 }, text: 'Deal 5 damage. Weaken 2.', flavor: 'Ash in their eyes.' },
  { id: 'ember-13', name: 'Wildfire', suit: 'ember', cost: 4, power: 11, effect: 'strike', text: 'Deal 11 damage.', flavor: 'No one outruns it.' },
  { id: 'ember-14', name: 'Inferno Bloom', suit: 'ember', cost: 4, power: 9, effect: 'strike', extra: { effect: 'thorn', power: 3 }, text: 'Deal 9 damage. Apply 3 thorns.', flavor: 'It blooms, and burns.' },
  { id: 'ember-15', name: 'Burning Vow', suit: 'ember', cost: 4, power: 6, effect: 'strike', extra: { effect: 'empower', power: 3 }, text: 'Deal 6 damage. Empower 3.', flavor: 'Sworn on the flame.' },
  { id: 'ember-16', name: 'Coal Heart', suit: 'ember', cost: 5, power: 13, effect: 'strike', text: 'Deal 13 damage.', flavor: 'It never went out.' },
  { id: 'ember-17', name: 'Ember Crown', suit: 'ember', cost: 5, power: 10, effect: 'drain', text: 'Deal 10 damage. Heal 5.', flavor: 'Wear the fire, own it.' },
  { id: 'ember-18', name: 'Sunfall', suit: 'ember', cost: 5, power: 15, effect: 'strike', text: 'Deal 15 damage.', flavor: 'The lighthouse, weaponised.' },
  // ---- Tide (blue wave): draw, energy, control ----
  { id: 'tide-01', name: 'Still Pool', suit: 'tide', cost: 1, power: 1, effect: 'draw', text: 'Draw 1 card.', flavor: 'Calm water hides depth.' },
  { id: 'tide-02', name: 'First Rain', suit: 'tide', cost: 1, power: 2, effect: 'heal', extra: { effect: 'draw', power: 1 }, text: 'Heal 2. Draw 1 card.', flavor: 'Rain remembers the sea.' },
  { id: 'tide-03', name: 'Ripple', suit: 'tide', cost: 1, power: 1, effect: 'draw', extra: { effect: 'weaken', power: 1 }, text: 'Draw 1 card. Weaken 1.', flavor: 'Small waves, long reach.' },
  { id: 'tide-04', name: 'Ebb', suit: 'tide', cost: 1, power: 1, effect: 'energy', extra: { effect: 'draw', power: 1 }, text: 'Gain 1 energy. Draw 1 card.', flavor: 'The tide gives back.' },
  { id: 'tide-05', name: 'Undertow', suit: 'tide', cost: 2, power: 2, effect: 'draw', text: 'Draw 2 cards.', flavor: 'What it takes, it keeps.' },
  { id: 'tide-06', name: 'Moonpull', suit: 'tide', cost: 2, power: 2, effect: 'draw', extra: { effect: 'energy', power: 1 }, text: 'Draw 2 cards. Gain 1 energy.', flavor: 'The moon does the lifting.' },
  { id: 'tide-07', name: 'Deep Current', suit: 'tide', cost: 2, power: 4, effect: 'strike', extra: { effect: 'draw', power: 1 }, text: 'Deal 4 damage. Draw 1 card.', flavor: 'Strong beneath, still above.' },
  { id: 'tide-08', name: 'Fog Bank', suit: 'tide', cost: 2, power: 5, effect: 'shield', extra: { effect: 'draw', power: 1 }, text: 'Gain 5 shield. Draw 1 card.', flavor: 'Hide in the grey.' },
  { id: 'tide-09', name: 'Tidal Memory', suit: 'tide', cost: 2, power: 4, effect: 'heal', extra: { effect: 'draw', power: 1 }, text: 'Heal 4. Draw 1 card.', flavor: 'The sea never forgets.' },
  { id: 'tide-10', name: 'Riptide', suit: 'tide', cost: 3, power: 6, effect: 'strike', extra: { effect: 'weaken', power: 3 }, text: 'Deal 6 damage. Weaken 3.', flavor: 'It pulls you under.' },
  { id: 'tide-11', name: 'High Water', suit: 'tide', cost: 3, power: 3, effect: 'draw', text: 'Draw 3 cards.', flavor: 'The tide is generous today.' },
  { id: 'tide-12', name: 'Salt Spray', suit: 'tide', cost: 3, power: 5, effect: 'strike', extra: { effect: 'cleanse', power: 0 }, text: 'Deal 5 damage. Cleanse your thorns.', flavor: 'Salt washes everything.' },
  { id: 'tide-13', name: 'Whirlpool', suit: 'tide', cost: 3, power: 5, effect: 'strike', extra: { effect: 'weaken', power: 4 }, text: 'Deal 5 damage. Weaken 4.', flavor: 'Round and round it goes.' },
  { id: 'tide-14', name: 'Siren Song', suit: 'tide', cost: 3, power: 5, effect: 'weaken', extra: { effect: 'draw', power: 1 }, text: 'Weaken 5. Draw 1 card.', flavor: 'Beautiful. Do not listen.' },
  { id: 'tide-15', name: 'Floodgate', suit: 'tide', cost: 4, power: 8, effect: 'strike', extra: { effect: 'draw', power: 2 }, text: 'Deal 8 damage. Draw 2 cards.', flavor: 'Open it all at once.' },
  { id: 'tide-16', name: 'Storm Surge', suit: 'tide', cost: 4, power: 10, effect: 'strike', text: 'Deal 10 damage.', flavor: 'The sea stands up.' },
  { id: 'tide-17', name: 'Drowned Bell', suit: 'tide', cost: 4, power: 7, effect: 'strike', extra: { effect: 'thorn', power: 3 }, text: 'Deal 7 damage. Apply 3 thorns.', flavor: 'It still rings, underwater.' },
  { id: 'tide-18', name: 'Abyssal Pull', suit: 'tide', cost: 5, power: 12, effect: 'strike', extra: { effect: 'draw', power: 1 }, text: 'Deal 12 damage. Draw 1 card.', flavor: 'Down where the light cannot go.' },
  // ---- Thorn (green thorn): damage over time, slow poison of the garden ----
  { id: 'thorn-01', name: 'Briar Prick', suit: 'thorn', cost: 1, power: 2, effect: 'thorn', text: 'Apply 2 thorns.', flavor: 'One prick is enough.' },
  { id: 'thorn-02', name: 'Nettle Sting', suit: 'thorn', cost: 1, power: 2, effect: 'strike', extra: { effect: 'thorn', power: 2 }, text: 'Deal 2 damage. Apply 2 thorns.', flavor: 'It stings twice.' },
  { id: 'thorn-03', name: 'Vine Snare', suit: 'thorn', cost: 2, power: 3, effect: 'thorn', extra: { effect: 'weaken', power: 2 }, text: 'Apply 3 thorns. Weaken 2.', flavor: 'The garden holds you.' },
  { id: 'thorn-04', name: 'Bramble Lash', suit: 'thorn', cost: 2, power: 4, effect: 'strike', extra: { effect: 'thorn', power: 2 }, text: 'Deal 4 damage. Apply 2 thorns.', flavor: 'It whips, it clings.' },
  { id: 'thorn-05', name: 'Rose Guard', suit: 'thorn', cost: 2, power: 4, effect: 'shield', extra: { effect: 'thorn', power: 2 }, text: 'Gain 4 shield. Apply 2 thorns.', flavor: 'Beautiful, and armed.' },
  { id: 'thorn-06', name: 'Seed Burst', suit: 'thorn', cost: 2, power: 3, effect: 'strike', extra: { effect: 'thorn', power: 2 }, text: 'Deal 3 damage. Apply 2 thorns.', flavor: 'It pops, it spreads.' },
  { id: 'thorn-07', name: 'Root Grasp', suit: 'thorn', cost: 2, power: 3, effect: 'weaken', extra: { effect: 'thorn', power: 2 }, text: 'Weaken 3. Apply 2 thorns.', flavor: 'Roots do not let go.' },
  { id: 'thorn-08', name: 'Thornwall', suit: 'thorn', cost: 3, power: 6, effect: 'shield', extra: { effect: 'thorn', power: 3 }, text: 'Gain 6 shield. Apply 3 thorns.', flavor: 'A wall that bites back.' },
  { id: 'thorn-09', name: 'Poison Ivy', suit: 'thorn', cost: 3, power: 5, effect: 'thorn', text: 'Apply 5 thorns.', flavor: 'Do not touch. Do not scratch.' },
  { id: 'thorn-10', name: 'Stranglekelp', suit: 'thorn', cost: 3, power: 5, effect: 'strike', extra: { effect: 'thorn', power: 3 }, text: 'Deal 5 damage. Apply 3 thorns.', flavor: 'From the drowned garden.' },
  { id: 'thorn-11', name: 'Cactus Crown', suit: 'thorn', cost: 3, power: 5, effect: 'shield', extra: { effect: 'thorn', power: 4 }, text: 'Gain 5 shield. Apply 4 thorns.', flavor: 'Royalty, with spikes.' },
  { id: 'thorn-12', name: 'Hollow Oak', suit: 'thorn', cost: 3, power: 5, effect: 'heal', extra: { effect: 'thorn', power: 2 }, text: 'Heal 5. Apply 2 thorns.', flavor: 'Old wood, old grudges.' },
  { id: 'thorn-13', name: 'Witches’ Hedge', suit: 'thorn', cost: 4, power: 7, effect: 'thorn', text: 'Apply 7 thorns.', flavor: 'Planted by Sable herself.' },
  { id: 'thorn-14', name: 'Bloodroot', suit: 'thorn', cost: 4, power: 6, effect: 'strike', extra: { effect: 'thorn', power: 4 }, text: 'Deal 6 damage. Apply 4 thorns.', flavor: 'It drinks what it cuts.' },
  { id: 'thorn-15', name: 'Thistle Rain', suit: 'thorn', cost: 4, power: 4, effect: 'strike', extra: { effect: 'thorn', power: 5 }, text: 'Deal 4 damage. Apply 5 thorns.', flavor: 'It falls like weather.' },
  { id: 'thorn-16', name: 'Nightshade', suit: 'thorn', cost: 4, power: 8, effect: 'strike', extra: { effect: 'thorn', power: 3 }, text: 'Deal 8 damage. Apply 3 thorns.', flavor: 'Pretty berries. Deadly ones.' },
  { id: 'thorn-17', name: 'Tanglevine', suit: 'thorn', cost: 5, power: 7, effect: 'strike', extra: { effect: 'thorn', power: 6 }, text: 'Deal 7 damage. Apply 6 thorns.', flavor: 'The whole garden, at once.' },
  { id: 'thorn-18', name: 'Everthorn', suit: 'thorn', cost: 5, power: 10, effect: 'thorn', text: 'Apply 10 thorns.', flavor: 'It grows back. Always.' },
  // ---- Star (gold star): shield, heal, empower — the lighthouse light itself ----
  { id: 'star-01', name: 'First Light', suit: 'star', cost: 1, power: 4, effect: 'shield', text: 'Gain 4 shield.', flavor: 'Dawn, on time.' },
  { id: 'star-02', name: 'Star Mote', suit: 'star', cost: 1, power: 3, effect: 'shield', extra: { effect: 'heal', power: 2 }, text: 'Gain 3 shield. Heal 2.', flavor: 'A speck of the lighthouse.' },
  { id: 'star-03', name: 'Stardust', suit: 'star', cost: 1, power: 1, effect: 'draw', extra: { effect: 'shield', power: 2 }, text: 'Draw 1 card. Gain 2 shield.', flavor: 'It settles on everything.' },
  { id: 'star-04', name: 'Lantern Glow', suit: 'star', cost: 2, power: 7, effect: 'shield', text: 'Gain 7 shield.', flavor: 'Warm, and very hard to hit.' },
  { id: 'star-05', name: 'Guiding Star', suit: 'star', cost: 2, power: 3, effect: 'empower', extra: { effect: 'draw', power: 1 }, text: 'Empower 3. Draw 1 card.', flavor: 'Follow it. Hit harder.' },
  { id: 'star-06', name: 'Dawn Prayer', suit: 'star', cost: 2, power: 6, effect: 'heal', text: 'Heal 6.', flavor: 'Said at the top of the stairs.' },
  { id: 'star-07', name: 'Halo', suit: 'star', cost: 2, power: 5, effect: 'shield', extra: { effect: 'cleanse', power: 0 }, text: 'Gain 5 shield. Cleanse your thorns.', flavor: 'Clean light, clean skin.' },
  { id: 'star-08', name: 'Silver Veil', suit: 'star', cost: 3, power: 10, effect: 'shield', text: 'Gain 10 shield.', flavor: 'Nothing gets through.' },
  { id: 'star-09', name: 'Starfall', suit: 'star', cost: 3, power: 6, effect: 'strike', extra: { effect: 'shield', power: 4 }, text: 'Deal 6 damage. Gain 4 shield.', flavor: 'The sky fights back.' },
  { id: 'star-10', name: 'Beacon', suit: 'star', cost: 3, power: 8, effect: 'shield', extra: { effect: 'draw', power: 1 }, text: 'Gain 8 shield. Draw 1 card.', flavor: 'Seen for twenty miles.' },
  { id: 'star-11', name: 'Moonward', suit: 'star', cost: 3, power: 8, effect: 'heal', text: 'Heal 8.', flavor: 'Borrowed moonlight.' },
  { id: 'star-12', name: 'Emberstar', suit: 'star', cost: 3, power: 5, effect: 'strike', extra: { effect: 'heal', power: 4 }, text: 'Deal 5 damage. Heal 4.', flavor: 'Where fire meets light.' },
  { id: 'star-13', name: 'Constellation', suit: 'star', cost: 4, power: 12, effect: 'shield', extra: { effect: 'empower', power: 2 }, text: 'Gain 12 shield. Empower 2.', flavor: 'Every star in its place.' },
  { id: 'star-14', name: 'Aurora', suit: 'star', cost: 4, power: 10, effect: 'heal', text: 'Heal 10.', flavor: 'The sky, mending itself.' },
  { id: 'star-15', name: 'North Star', suit: 'star', cost: 4, power: 5, effect: 'empower', text: 'Empower 5.', flavor: 'True north, true aim.' },
  { id: 'star-16', name: 'Lighthouse', suit: 'star', cost: 5, power: 16, effect: 'shield', text: 'Gain 16 shield.', flavor: 'The tower itself, in your hand.' },
  { id: 'star-17', name: 'Supernova', suit: 'star', cost: 5, power: 12, effect: 'strike', text: 'Deal 12 damage.', flavor: 'A star, going out loudly.' },
  { id: 'star-18', name: 'Eclipse', suit: 'star', cost: 5, power: 9, effect: 'strike', extra: { effect: 'shield', power: 8 }, text: 'Deal 9 damage. Gain 8 shield.', flavor: 'Darkness, with a bright edge.' },
];

export const CARD_BY_ID = new Map(CARDS.map((c) => [c.id, c]));

export function cardsOfSuit(suit) {
  return CARDS.filter((c) => c.suit === suit);
}

/** Effective cost of a card in the current tide phase (Tide phase: Tide cards cost 1 less). */
export function effectiveCost(card, phase) {
  if (phase === 'tide' && card.suit === 'tide') return Math.max(0, card.cost - 1);
  return card.cost;
}
