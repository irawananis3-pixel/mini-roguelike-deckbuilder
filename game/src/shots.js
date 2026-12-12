// shots.js — deterministic screenshot setups (?shot=cover|map|reward|boss)
// and the automated self-test (?test=1) that genuinely plays the game with
// the real combat/map/shop/rest/event logic and reports JSON to the DOM.

import { makeEntry, cardById, CARD_DEFS, resolveDef, needsTarget } from "./cards.js";
import { computeIntent } from "./enemies.js";
import { playCard, endTurn, canPlay } from "./combat.js";
import { nodeById } from "./map.js";

function enrichRun(state, { floor = 5, hp = 58, gold = 137 } = {}) {
  const run = state.run;
  run.floor = floor;
  run.hp = hp;
  run.gold = gold;
  run.relics = ["ember-charm", "paper-umbrella", "lucky-coin"];
  run.potions = ["fire-potion", "heal-potion"];
  for (const id of ["street-satay", "lantern-shield", "chili-skewer", "festival-dance",
    "venom-noodle", "golden-wok", "wok-slam", "second-helping"]) {
    run.deck.push(makeEntry(id));
  }
  run.score.floors = floor + 1;
}

function setHand(state, cardIds, upgradedIndex = -1) {
  const combat = state.combat;
  combat.hand = cardIds.map((id, i) => makeEntry(id, i === upgradedIndex));
  combat.discardPile = [makeEntry("bamboo-guard"), makeEntry("spark-strike")];
  combat.drawPile = state.run.deck.slice(0, 9);
  combat.energy = 3;
  combat.maxEnergy = 3;
}

export function setupShot(api, shot) {
  const { state } = api;
  if (shot === "cover") {
    api.newRun(state.seed);
    enrichRun(state);
    api.startCombat("battle", ["skull-hawker", "alley-cat"]);
    const combat = state.combat;
    setHand(state, ["ember-toss", "street-satay", "lantern-shield", "chili-skewer", "festival-dance"], 1);
    combat.playerBlock = 8;
    combat.strength = 1;
    combat.enemies[0].burn = 3;
    combat.enemies[0].vuln = 1;
    combat.enemies[0].moveIndex = 0; // attack 9
    combat.enemies[1].poison = 2;
    combat.enemies[1].moveIndex = 0; // attack 4x2
    for (const e of combat.enemies) e.intent = computeIntent(e, combat);
    state.selectedTarget = 0;
  } else if (shot === "map") {
    api.newRun(state.seed);
    enrichRun(state, { floor: 4, hp: 64, gold: 112 });
    const run = state.run;
    // Walk a plausible path so visited/current/available all show.
    let current = run.map.byFloor[0][0];
    for (let floor = 0; floor <= 4; floor++) {
      current.visited = true;
      run.currentNodeId = current.id;
      run.floor = floor;
      if (floor < 4) current = nodeById(run.map, current.edges[0]);
    }
    state.availableNodes = current.edges.slice();
    state.screen = "map";
  } else if (shot === "reward") {
    api.newRun(state.seed);
    enrichRun(state, { floor: 3, hp: 61, gold: 164 });
    state.reward = {
      gold: 24, relic: "festival-drum", potion: null,
      choices: [cardById("burning-finale"), cardById("market-muscle"), cardById("firecracker")],
    };
    state.screen = "reward";
  } else if (shot === "boss") {
    api.newRun(state.seed);
    enrichRun(state, { floor: 14, hp: 61, gold: 88 });
    state.run.relics = ["ember-charm", "golden-ladle", "paper-umbrella", "festival-drum"];
    api.startCombat("boss", ["gatekeeper"]);
    const combat = state.combat;
    setHand(state, ["heavy-cleaver", "burning-finale", "stall-barricade", "borrowed-oil", "golden-wok"], 0);
    combat.playerBlock = 10;
    combat.strength = 2;
    const boss = combat.enemies[0];
    boss.hp = 82;
    boss.phase = 2;
    boss.burn = 4;
    boss.poison = 3;
    boss.strength = 2;
    boss.moveIndex = 1; // phase-2 attack 22
    boss.intent = computeIntent(boss, combat);
    state.selectedTarget = 0;
  } else {
    state.screen = "title";
  }
}

// Greedy auto-player: energy/draw first, block when a big hit is coming,
// then attacks into the weakest enemy. Uses only the real playCard/endTurn.
function autoPlayCombat(api, stats) {
  const { state } = api;
  const combat = state.combat;
  let guard = 0;
  while (!combat.over && guard++ < 80) {
    if (state.run.hp <= 22 && state.run.potions.includes("heal-potion")) {
      state.run.potions.splice(state.run.potions.indexOf("heal-potion"), 1);
      state.run.hp = Math.min(state.run.maxHp, state.run.hp + 15);
    }
    let played = true;
    let innerGuard = 0;
    while (played && !combat.over && innerGuard++ < 30) {
      played = false;
      const incoming = combat.enemies.filter((e) => !e.dead && e.intent && e.intent.kind === "attack")
        .reduce((sum, e) => sum + e.intent.display * e.intent.hits, 0);
      const order = combat.hand.map((entry, i) => ({ entry, i, def: resolveDef(entry) }))
        .filter(({ entry }) => canPlay(combat, entry))
        .sort((a, b) => scoreCard(b.def, incoming, combat) - scoreCard(a.def, incoming, combat));
      if (order.length) {
        const pick = order[0];
        let target = 0;
        if (needsTarget(pick.def)) {
          let lowest = Infinity;
          combat.enemies.forEach((e, i) => { if (!e.dead && e.hp < lowest) { lowest = e.hp; target = i; } });
        }
        if (playCard(state.run, combat, state.rng, pick.i, target)) {
          stats.cardsPlayed++;
          played = true;
        }
      }
    }
    if (!combat.over) {
      stats.turns++;
      endTurn(state.run, combat, state.rng);
    }
  }
}

function scoreCard(def, incoming, combat) {
  let score = 0;
  if (def.energy || def.draw) score += 30;
  if (def.type === "power") score += 25;
  if (def.block) score += incoming > combat.playerBlock ? 26 : 8;
  if (def.dmg !== undefined) score += 20 + def.dmg;
  if (def.burn || def.poison) score += 12;
  if (def.heal) score += 6;
  return score - def.cost;
}

export function runSelfTest(api) {
  const { state } = api;
  const stats = {
    cardsPlayed: 0, turns: 0, combatsWon: 0, nodesVisited: 0,
    screensSeen: [], shopBought: false, restUsed: false, eventUsed: false,
    rewardTaken: 0, finalScreen: "", hpLeft: 0, deckSize: 0, floorReached: 0,
    cardPool: CARD_DEFS.length, mapFloors: 0, mapNodes: 0, errors: 0, ok: false,
  };
  const seen = (screen) => { if (!stats.screensSeen.includes(screen)) stats.screensSeen.push(screen); };
  try {
    api.newRun(state.seed);
    stats.mapFloors = state.run.map.byFloor.length;
    stats.mapNodes = state.run.map.nodes.length;
    state.screen = "map";
    seen("map");
    const preference = ["rest", "shop", "event", "battle", "elite", "boss"];
    let guard = 0;
    while (guard++ < 24) {
      if (!state.availableNodes.length) break;
      const options = state.availableNodes
        .map((id) => nodeById(state.run.map, id))
        .sort((a, b) => preference.indexOf(a.type) - preference.indexOf(b.type));
      // Take an elite only when healthy, to prove elite fights work too.
      const elite = options.find((n) => n.type === "elite");
      const chosen = elite && state.run.hp > 55 && stats.combatsWon >= 3 ? elite : options[0];
      api.enterNode(chosen.id);
      stats.nodesVisited++;
      seen(state.screen);
      if (state.screen === "combat") {
        autoPlayCombat(api, stats);
        const won = state.combat.won;
        api.resolveCombatEnd();
        seen(state.screen);
        if (!won) break;
        stats.combatsWon++;
        if (state.screen === "reward") {
          api.pickReward(stats.combatsWon % 3);
          stats.rewardTaken++;
          seen(state.screen);
        } else break; // victory at the boss
      } else if (state.screen === "shop") {
        const affordable = state.shop.cards.findIndex((c) => !c.sold && c.price <= state.run.gold);
        if (affordable >= 0) {
          api.actions["shop-card"]({ dataset: { i: String(affordable) } });
          stats.shopBought = state.shop.cards[affordable].sold;
        }
        api.leaveNode();
      } else if (state.screen === "rest") {
        stats.restUsed = true;
        if (state.run.hp < state.run.maxHp - 10) api.actions["rest-heal"]();
        else {
          api.actions["rest-upgrade"]();
          const entry = state.run.deck.find((e) => !e.upgraded);
          if (entry) api.actions["pick-card"]({ dataset: { uid: String(entry.uid) } });
          else api.leaveNode();
        }
      } else if (state.screen === "event") {
        stats.eventUsed = true;
        const idx = state.event.choices.findIndex((c) => !c.cost || c.cost <= state.run.gold);
        api.resolveEventChoice(idx >= 0 ? idx : state.event.choices.length - 1);
        if (state.screen === "event") api.leaveNode();
        else break;
      }
      if (state.screen === "victory" || state.screen === "defeat") break;
    }
  } catch (err) {
    state.errors.push(String(err && err.stack || err));
  }
  stats.finalScreen = state.screen;
  stats.hpLeft = state.run ? state.run.hp : 0;
  stats.deckSize = state.run ? state.run.deck.length : 0;
  stats.floorReached = state.run ? state.run.floor + 1 : 0;
  stats.errors = state.errors.length;
  stats.ok = stats.errors === 0
    && stats.combatsWon >= 2
    && stats.cardsPlayed >= 10
    && stats.turns >= 3
    && stats.screensSeen.includes("combat")
    && stats.screensSeen.includes("reward")
    && (stats.shopBought || stats.restUsed || stats.eventUsed);
  return stats;
}
