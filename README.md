# Lantern Stall — Night Market Roguelike

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/irawananis3-pixel/mini-roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/irawananis3-pixel/mini-roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

You keep the last lit stall in a haunted kampung night market. Paper ghosts,
skull hawkers, alley cats and worse drift between the stalls — and at the
market gate, **The Gatekeeper** waits. Build a deck of spices, skewers and
lantern-light, choose your path through 15 floors, and survive until dawn.

A complete roguelike deckbuilder in plain HTML/CSS/JS. No build step, no
libraries, no network requests, no cookies or storage — open it offline and play.

## How to play

**Run it:** `node serve.ts` then open <http://localhost:8080>, or just open
`game/index.html` in a browser.

### Combat
- You have **3 Energy** per turn and **draw 5 cards**. Click a card to play
  it; if it needs a target and several enemies live, click the enemy next.
- The badge above each spirit is its **intent** — the exact move it will make
  after you press **END TURN**: `⚔ 12` attack, `🛡 8` defend, `💪 +2 STR`
  buff, `↓ Weak` debuff. The number already includes Strength, Weak and
  Vulnerable, so what you see is what hits you.
- **Block** soaks damage and resets each turn. Statuses: **Vulnerable**
  (+50% damage taken), **Weak** (−25% damage dealt), **Burn** and **Poison**
  (tick down each enemy turn), **Strength** (+damage on every hit).
- Click the draw/discard piles to inspect them. Potions in the top bar are
  one click, any time in combat.
- Keys: **1–9** play cards, **E** or **Enter** ends the turn, **Esc** cancels.

### Deckbuilding
- 28 unique cards: attacks, skills and powers with real synergies — stack
  Burn for *Street Satay* and *Burning Finale*, double Poison with *Poison
  Feast*, chain 0-cost cards into *Golden Wok*'s per-card scaling, or grow
  Strength and multi-hit everything. Retain, Exhaust, card draw and Energy
  gain are all in the pool.
- Win a fight: gain Gold, pick **1 of 3 cards** (or skip), sometimes a potion;
  elites always drop a **relic** (8 in the game, from Ember Charm to the
  Festival Drum).

### The route
- A branching map of **15 floors**: battles, elites (relic guardians on a few
  spaced floors, never the first three), rests
  (heal 35% *or* upgrade a card), shops (buy cards/relics/potions, remove a
  card), and risky street events with real choices.
- Floor 15 is the boss. Below half HP The Gatekeeper **enrages** and switches
  to a savage pattern — plan your Block.
- Win or die, you get a score screen and can start a fresh run instantly.
- Every run is seeded: add `?seed=123` to replay the exact same market.

## Screenshots

| Combat | The route |
| --- | --- |
| ![Combat with two spirits, intents and a five-card hand](screenshots/1-cover.jpg) | ![Branching 15-floor map](screenshots/2-map.jpg) |
| **Reward draft** | **The Gatekeeper, enraged** |
| ![Choose one of three cards](screenshots/3-reward.jpg) | ![Boss fight in phase two](screenshots/4-boss.jpg) |

## Project layout

```
game/index.html        entry page
game/style.css         night-market theme, big readable cards
game/src/rng.js        seeded RNG (mulberry32)
game/src/cards.js      28-card pool, relics, potions
game/src/enemies.js    7 spirits, 3 elites, the boss + intent maths
game/src/map.js        branching 15-floor route + street events
game/src/combat.js     turn engine: energy, block, statuses, intents
game/src/render.js     DOM rendering, original SVG spirits & backdrop
game/src/audio.js      WebAudio synth SFX (no audio files)
game/src/shots.js      deterministic ?shot= setups + ?test=1 self-test
game/src/main.js       run state, screen flow, input
shots.json             screenshot manifest for the dossier
main.ts / serve.ts     make.fun starter harness (unmodified)
```

Deterministic modes: `?shot=cover|map|reward|boss&seed=42` jumps straight to
a staged scene; `?test=1&seed=42` auto-plays real combats, rewards, shops,
rests and events through the actual game logic and writes a JSON report into
the DOM (`data-test-result`).

All art is original inline SVG drawn for this game; all sound is synthesized
in the browser. MIT licensed — see `LICENSE`.
