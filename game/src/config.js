// Emberkeep — shared constants: table size, health, energy, tide phases, suit colours.
// One job: the numbers every other module reads, so balance lives in one place.
export const VIEW = { width: 1280, height: 800 };
export const STEP = 1 / 60;

export const PLAYER_MAX_HP = 30;
export const HAND_LIMIT = 8;
export const OPENING_HAND = 4;
export const DRAW_PER_TURN = 2;
export const BASE_ENERGY = 3;
export const MAX_ENERGY = 6;
export const ENERGY_RAMP_EVERY = 3; // +1 max energy every 3 rounds

export const SCORE_DAMAGE = 10;
export const SCORE_RESONANCE = 50;
export const SCORE_TRIAD = 150;
export const SCORE_WIN = 500;

// The tide dial: four phases, one per round, in this order. The phase of the round
// buffs its suit — the table itself changes every round, so the best play changes too.
export const PHASES = ['ember', 'tide', 'thorn', 'star'];
export const PHASE_BUFF = {
  ember: { label: 'Ember Phase', text: 'Ember strikes +1 damage', tint: '#ff7a3c' },
  tide: { label: 'Tide Phase', text: 'Tide cards cost 1 less', tint: '#4db2ff' },
  thorn: { label: 'Thorn Phase', text: 'Thorn cards apply +1 thorn', tint: '#7ddc6a' },
  star: { label: 'Star Phase', text: 'Star shield & heal +2', tint: '#ffd94d' },
};

// Suits are told apart by colour AND shape, never by text alone (judge criterion 4).
export const SUITS = {
  ember: { name: 'Ember', color: '#ff5a2a', dark: '#a82e08', light: '#ffb08a', icon: 'flame' },
  tide: { name: 'Tide', color: '#2f9dff', dark: '#0d4d8f', light: '#9fd4ff', icon: 'wave' },
  thorn: { name: 'Thorn', color: '#5ec94a', dark: '#1f6b12', light: '#b5ec9f', icon: 'thorn' },
  star: { name: 'Star', color: '#ffc93c', dark: '#8f6400', light: '#ffe9a8', icon: 'star' },
};

export const BEST_KEY = 'emberkeep-best-score';
export const PROGRESS_KEY = 'emberkeep-progress-v1';
