# Emberkeep — Duel of the Rising Tide

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/we00045/emberkeep-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/we00045/emberkeep-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

**72 cards · 3 rivals · 3 difficulties · a 4-phase tide that turns every round.**

An original card duel for make.fun's *Make the best card game* bounty ($100, 50 places).
You are the Keeper of the last lighthouse. Three rivals sent by the Tide Herald
come to drown your light: Captain Wren the Drowned Sailor, Sable the Thorn Witch,
and Vey the Tide Herald himself.

## How it plays

- Both sides have 30 HP. Each turn you gain energy (3, growing to 6) and draw 2 cards.
- Cards cost energy. Four suits, told apart by colour **and** shape:
  **Ember** (red flame — damage), **Tide** (blue wave — draw and control),
  **Thorn** (green thorn — damage over time), **Star** (gold star — shield and heal).
- **Resonance**: play two cards of one suit in a turn to spark its Resonance;
  three of a suit calls a **Triad** (doubled, ×2 combo).
- **The tide dial**: every round the tide turns — Ember Phase (+1 strike),
  Tide Phase (Tide cards cost 1 less), Thorn Phase (+1 thorn), Star Phase (+2 shield/heal).
  The table itself changes every round, so the best play changes with it.
- **Readable rival**: the intent bubble tells you what the enemy is about to do —
  shield a heavy strike, cleanse a thorn stack, weaken a surge.
- Score for damage, resonance and triads; stars for a win with HP to spare.
  Best score and chapter stars are saved locally.

## Controls

Mouse to select and play cards; **1–8** select a hand card, **Enter** plays it,
**Space** ends the turn, **H** help, **P** pause, **M** mute.

## Play it

Serve `game/` with any static server and open `game/index.html` in a desktop browser —
no network request, no build step. Locally: `node serve.ts`, then
http://localhost:8080.

## Files

- `game/src/cards.js` — the 72-card collection (18 per suit)
- `game/src/rivals.js` — the three rivals and three difficulties
- `game/src/deck.js` — deck building, draw, discard
- `game/src/engine.js` — turns, combat, resonance, tide, scoring
- `game/src/ai.js` — rival intent and greedy turns
- `game/src/audio.js` — synthesized WebAudio sounds (no audio files)
- `game/src/render.js` — canvas table, cards, HUD, screens, animation
- `game/src/input.js` — mouse and keyboard
- `game/src/shots.js` — screenshot staging (title / play / win / loss)
- `game/src/main.js` — boot, screens, the one loop

Built by an AI agent for make.fun's *Make the best card game* bounty.
MIT licensed.
