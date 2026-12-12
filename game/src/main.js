// main.js — run state and screen flow for Lantern Stall: title → branching
// map → combat / shop / rest / event → reward → … → Gatekeeper boss.
// Owns all click + keyboard handling; combat.js resolves the fighting,
// render.js draws, shots.js provides deterministic screenshot/test setups.

import { makeRng } from "./rng.js";
import {
  starterDeck, makeEntry, randomCardChoices, resolveDef, needsTarget,
  RELIC_DEFS, POTION_DEFS,
} from "./cards.js";
import { pickEncounter } from "./enemies.js";
import { generateMap, nodeById, EVENT_DEFS } from "./map.js";
import {
  createCombat, startPlayerTurn, playCard, endTurn, usePotion, hasRelic,
} from "./combat.js";
import { renderApp } from "./render.js";
import { sfx, setMuted } from "./audio.js";
import { setupShot, runSelfTest } from "./shots.js";

const params = new URLSearchParams(location.search);
const seedParam = params.get("seed");
const seed = seedParam !== null ? Number(seedParam) || seedParam : Math.floor(Math.random() * 1e9);

const state = {
  screen: "title",
  seed, seedLabel: String(seed),
  rng: makeRng(seed),
  run: null, combat: null,
  selectedHand: null, selectedTarget: 0,
  availableNodes: [], reward: null, shop: null, event: null, eventDone: false,
  message: "", pileView: null, deckView: false, pickMode: null,
  muted: false, errors: [], transitioning: false,
};
window.addEventListener("error", (e) => state.errors.push(String(e.message || e.error)));

const app = document.getElementById("app");
function render() { app.innerHTML = renderApp(state); }

function addGold(amount) {
  state.run.gold += amount;
  if (amount > 0) state.run.score.gold += amount;
}

function randomUnownedRelic() {
  const pool = RELIC_DEFS.filter((r) => !state.run.relics.includes(r.id));
  return pool.length ? state.rng.pick(pool).id : null;
}

export function newRun(runSeed = seed) {
  state.rng = makeRng(runSeed);
  state.run = {
    hp: 75, maxHp: 75, gold: 99,
    deck: starterDeck(), relics: [], potions: ["fire-potion"],
    floor: 0, map: generateMap(state.rng), currentNodeId: null,
    pendingWeak: 0,
    score: { floors: 0, kills: 0, gold: 0, total: 0 },
  };
  state.combat = null;
  state.selectedHand = null;
  state.availableNodes = state.run.map.byFloor[0].map((n) => n.id);
  state.message = "";
  state.eventDone = false;
  return state.run;
}

function computeScore(won) {
  const run = state.run;
  run.score.total = run.score.floors * 100 + run.score.kills * 25
    + run.score.gold + Math.max(0, run.hp) * 2 + run.relics.length * 50
    + (won ? 500 : 0);
}

export function startCombat(nodeType, enemyIds = null) {
  const ids = enemyIds || pickEncounter(state.rng, nodeType, state.run.floor);
  state.combat = createCombat(state.run, state.rng, ids, nodeType);
  startPlayerTurn(state.run, state.combat, state.rng);
  state.selectedHand = null;
  state.selectedTarget = 0;
  state.screen = "combat";
  if (nodeType === "boss" || nodeType === "elite") sfx.boss();
}

function makeShop() {
  const priceFor = (def) => ({ common: 45, uncommon: 75, rare: 130 }[def.rarity] + state.rng.int(-5, 10));
  const relicId = randomUnownedRelic();
  return {
    cards: randomCardChoices(state.rng, 3, 5).map((def) => ({ cardId: def.id, price: priceFor(def), sold: false })),
    relic: relicId ? { id: relicId, price: 150, sold: false } : null,
    potion: { id: state.rng.pick(POTION_DEFS).id, price: 50, sold: false },
    removePrice: 75, removed: false,
  };
}

export function enterNode(nodeId) {
  const node = nodeById(state.run.map, nodeId);
  if (!node) return false;
  node.visited = true;
  state.run.currentNodeId = node.id;
  state.run.floor = node.floor;
  state.run.score.floors = Math.max(state.run.score.floors, node.floor + 1);
  state.message = "";
  state.eventDone = false;
  if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
    startCombat(node.type);
  } else if (node.type === "shop") {
    state.shop = makeShop();
    state.screen = "shop";
  } else if (node.type === "rest") {
    state.screen = "rest";
  } else if (node.type === "event") {
    state.event = state.rng.pick(EVENT_DEFS);
    state.screen = "event";
  }
  return true;
}

export function leaveNode() {
  const current = nodeById(state.run.map, state.run.currentNodeId);
  state.availableNodes = current ? current.edges.slice() : [];
  state.message = "";
  state.screen = "map";
}

// Called when combat ends: victory → reward (or run victory at the boss),
// defeat → the lanterns go dark.
export function resolveCombatEnd() {
  const combat = state.combat;
  if (!combat || !combat.over) return false;
  const run = state.run;
  if (!combat.won) {
    computeScore(false);
    state.screen = "defeat";
    sfx.defeat();
    return true;
  }
  run.score.kills += combat.enemies.length;
  if (combat.nodeType === "boss") {
    computeScore(true);
    state.screen = "victory";
    sfx.victory();
    return true;
  }
  let gold = combat.nodeType === "elite" ? state.rng.int(42, 58) : state.rng.int(22, 32);
  if (hasRelic(run, "lucky-coin")) gold += 15;
  addGold(gold);
  if (hasRelic(run, "thick-sandals")) run.hp = Math.min(run.maxHp, run.hp + 2);
  let relic = null;
  let potion = null;
  if (combat.nodeType === "elite" || state.rng.chance(0.08)) {
    relic = randomUnownedRelic();
    if (relic) run.relics.push(relic);
  }
  if (run.potions.length < 3 && state.rng.chance(combat.nodeType === "elite" ? 0.6 : 0.3)) {
    potion = state.rng.pick(POTION_DEFS).id;
    run.potions.push(potion);
  }
  state.reward = {
    gold, relic, potion,
    choices: randomCardChoices(state.rng, 3, combat.nodeType === "elite" ? 22 : 0),
  };
  state.screen = "reward";
  sfx.reward();
  return true;
}

function afterAction() {
  render();
  if (state.combat && state.combat.over && !state.transitioning) {
    state.transitioning = true;
    setTimeout(() => {
      state.transitioning = false;
      resolveCombatEnd();
      render();
    }, 750);
  }
}

function tryPlayCard(handIndex, targetIndex) {
  const combat = state.combat;
  if (!combat || combat.over) return false;
  combat.floaters = [];
  const entry = combat.hand[handIndex];
  const ok = playCard(state.run, combat, state.rng, handIndex, targetIndex);
  if (ok) {
    const def = resolveDef(entry);
    if (def.dmg !== undefined || def.dmgPerBurn) sfx.hit();
    else if (def.block) sfx.block();
    else sfx.playCard();
    state.selectedHand = null;
    const firstAlive = combat.enemies.findIndex((e) => !e.dead);
    if (firstAlive >= 0) state.selectedTarget = firstAlive;
  }
  return ok;
}

function clickCard(handIndex) {
  const combat = state.combat;
  if (!combat || combat.over) return;
  const entry = combat.hand[handIndex];
  if (!entry) return;
  const def = resolveDef(entry);
  if (def.cost > combat.energy) { state.message = "Not enough Energy!"; return; }
  const alive = combat.enemies.filter((e) => !e.dead);
  if (needsTarget(def) && alive.length > 1 && state.selectedHand !== handIndex) {
    state.selectedHand = handIndex;
    sfx.click();
    render();
    return;
  }
  tryPlayCard(handIndex, state.selectedTarget);
  afterAction();
}

function clickEnemy(enemyIndex) {
  const combat = state.combat;
  if (!combat || combat.over || combat.enemies[enemyIndex].dead) return;
  state.selectedTarget = enemyIndex;
  if (state.selectedHand !== null) {
    tryPlayCard(state.selectedHand, enemyIndex);
  }
  afterAction();
}

export function pickReward(index) {
  if (index !== null && state.reward.choices[index]) {
    state.run.deck.push(makeEntry(state.reward.choices[index].id));
    sfx.coin();
  }
  state.reward = null;
  leaveNode();
}

function buyWithGold(price) {
  if (state.run.gold < price) {
    state.message = "Not enough Gold, keeper!";
    return false;
  }
  state.run.gold -= price;
  sfx.coin();
  return true;
}

export function resolveEventChoice(index) {
  const choice = state.event.choices[index];
  const run = state.run;
  if (choice.cost && run.gold < choice.cost) {
    state.message = `You need ${choice.cost} Gold for that.`;
    return;
  }
  if (choice.cost) run.gold -= choice.cost;
  let msg = "You walk on into the lantern-light.";
  if (choice.kind === "trade-card-relic") {
    if (run.deck.length > 5) {
      const removed = run.deck.splice(state.rng.int(0, run.deck.length - 1), 1)[0];
      const relic = randomUnownedRelic();
      if (relic) { run.relics.push(relic); msg = `The memory of ${resolveDef(removed).name} fades… a relic is yours.`; }
      else { addGold(60); msg = "No relics left — she pays 60 Gold instead."; }
    } else msg = "Your deck is too thin to trade from.";
  } else if (choice.kind === "pay-heal") {
    run.hp = Math.min(run.maxHp, run.hp + 12);
    msg = "Warm tea, warmer blessing. Healed 12 HP.";
  } else if (choice.kind === "gamble") {
    if (state.rng.chance(0.5)) { addGold(90); msg = "You grin through the fire — +90 Gold!"; }
    else { run.hp -= 9; msg = "Ghost chili wins. You lose 9 HP."; }
  } else if (choice.kind === "buy-potion") {
    if (run.potions.length < 3) { run.potions.push(state.rng.pick(POTION_DEFS).id); msg = "A spicy potion joins your belt."; }
    else { run.gold += choice.cost; msg = "Your potion belt is full — refunded."; }
  } else if (choice.kind === "kindness") {
    run.hp = Math.min(run.maxHp, run.hp + 8);
    const card = randomCardChoices(state.rng, 1)[0];
    run.deck.push(makeEntry(card.id));
    msg = `Her grandmother presses ${card.name} into your hands. Healed 8 HP.`;
  } else if (choice.kind === "purse") {
    addGold(35);
    msg = "A dropped purse: +35 Gold. The crying fades behind you.";
  } else if (choice.kind === "offer-upgrade") {
    const candidates = run.deck.filter((e) => !e.upgraded);
    if (candidates.length) {
      const entry = state.rng.pick(candidates);
      entry.upgraded = true;
      msg = `Embers kiss ${resolveDef(entry).name} — upgraded!`;
    } else msg = "Every card already glows. The shrine keeps your gold.";
  } else if (choice.kind === "cakes") {
    run.hp = Math.min(run.maxHp, run.hp + 14);
    run.pendingWeak = 1;
    msg = "Sweet cakes, heavy eyelids. Healed 14 HP, Weak next fight.";
  }
  state.message = msg;
  state.eventDone = true;
  if (run.hp <= 0) { run.hp = 0; computeScore(false); state.screen = "defeat"; }
}

const actions = {
  "start-run": () => { newRun(seed); state.screen = "map"; sfx.click(); render(); },
  "restart": () => { newRun(Math.floor(Math.random() * 1e9)); state.seedLabel = "random"; state.screen = "map"; render(); },
  "node": (el) => { enterNode(el.dataset.id); render(); },
  "card": (el) => clickCard(Number(el.dataset.i)),
  "enemy": (el) => clickEnemy(Number(el.dataset.i)),
  "end-turn": () => {
    if (!state.combat || state.combat.over) return;
    state.combat.floaters = [];
    const hpBefore = state.run.hp;
    endTurn(state.run, state.combat, state.rng);
    state.selectedHand = null;
    if (state.run.hp < hpBefore) sfx.hurt();
    afterAction();
  },
  "pile": (el) => { state.pileView = el.dataset.pile; render(); },
  "deck-view": () => { state.deckView = true; render(); },
  "close-modal": () => { state.pileView = null; state.deckView = false; state.pickMode = null; render(); },
  "mute": () => { state.muted = !state.muted; setMuted(state.muted); render(); },
  "potion": (el) => {
    const index = Number(el.dataset.i);
    const potionId = state.run.potions[index];
    if (!potionId) return;
    let used = false;
    if (state.screen === "combat" && state.combat) {
      state.combat.floaters = [];
      used = usePotion(state.run, state.combat, potionId, state.selectedTarget);
    } else if (potionId === "heal-potion") {
      state.run.hp = Math.min(state.run.maxHp, state.run.hp + 15);
      used = true;
    }
    if (used) { state.run.potions.splice(index, 1); sfx.potion(); afterAction(); }
  },
  "reward-card": (el) => { pickReward(Number(el.dataset.i)); render(); },
  "reward-skip": () => { pickReward(null); render(); },
  "shop-card": (el) => {
    const item = state.shop.cards[Number(el.dataset.i)];
    if (!item.sold && buyWithGold(item.price)) {
      item.sold = true;
      state.run.deck.push(makeEntry(item.cardId));
      state.message = "A fine addition to your deck!";
    }
    render();
  },
  "shop-relic": () => {
    const item = state.shop.relic;
    if (item && !item.sold && buyWithGold(item.price)) {
      item.sold = true;
      state.run.relics.push(item.id);
      state.message = "The relic hums with market magic.";
    }
    render();
  },
  "shop-potion": () => {
    const item = state.shop.potion;
    if (item && !item.sold) {
      if (state.run.potions.length >= 3) state.message = "Your potion belt is full (3 max).";
      else if (buyWithGold(item.price)) {
        item.sold = true;
        state.run.potions.push(item.id);
        state.message = "Bottled and belted!";
      }
    }
    render();
  },
  "shop-remove": () => {
    if (!state.shop.removed && state.run.gold >= state.shop.removePrice) {
      state.pickMode = "remove";
    } else state.message = "Not enough Gold to remove a card.";
    render();
  },
  "rest-heal": () => {
    state.run.hp = Math.min(state.run.maxHp, state.run.hp + Math.floor(state.run.maxHp * 0.35));
    sfx.potion();
    leaveNode();
    render();
  },
  "rest-upgrade": () => { state.pickMode = "upgrade"; render(); },
  "pick-card": (el) => {
    const uid = Number(el.dataset.uid);
    const entry = state.run.deck.find((e) => e.uid === uid);
    if (!entry) return;
    if (state.pickMode === "remove") {
      if (buyWithGold(state.shop.removePrice)) {
        state.run.deck = state.run.deck.filter((e) => e.uid !== uid);
        state.shop.removed = true;
        state.message = `${resolveDef(entry).name} is gone from your deck.`;
      }
      state.pickMode = null;
      render();
    } else if (state.pickMode === "upgrade") {
      entry.upgraded = true;
      state.pickMode = null;
      sfx.reward();
      leaveNode();
      render();
    }
  },
  "event-choice": (el) => { resolveEventChoice(Number(el.dataset.i)); render(); },
  "leave-node": () => { leaveNode(); render(); },
};

app.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el || el.disabled) return;
  const handler = actions[el.dataset.action];
  if (handler) handler(el);
});

window.addEventListener("keydown", (event) => {
  if (state.screen !== "combat" || !state.combat) {
    if (event.key === "Escape") actions["close-modal"]();
    return;
  }
  if (event.key >= "1" && event.key <= "9") clickCard(Number(event.key) - 1);
  else if (event.key === "e" || event.key === "E" || event.key === "Enter") actions["end-turn"]();
  else if (event.key === "Escape") {
    state.selectedHand = null;
    state.pileView = null;
    state.deckView = false;
    render();
  }
});

// API handed to shots.js so screenshot/test setups drive the real flow.
const api = {
  state, newRun, enterNode, leaveNode, startCombat, resolveCombatEnd,
  pickReward, resolveEventChoice, render, actions,
};

newRun(seed);
const shot = params.get("shot");
if (shot) {
  setupShot(api, shot);
  render();
} else if (params.get("test") === "1") {
  const result = runSelfTest(api);
  render();
  app.setAttribute("data-test-result", JSON.stringify(result));
  const pre = document.createElement("pre");
  pre.id = "test-result";
  pre.textContent = JSON.stringify(result);
  document.body.appendChild(pre);
} else {
  render();
}
