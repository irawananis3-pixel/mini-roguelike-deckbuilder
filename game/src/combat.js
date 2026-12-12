// combat.js — turn-based card combat: 3 Energy, draw 5, Block, and the
// status engine (Vulnerable, Weak, Burn, Poison, Strength). Enemy intents
// computed in enemies.js are executed here exactly as displayed. All
// functions mutate the combat object inside the run state and append
// floating damage numbers + log lines for render.js to show.

import { resolveDef, needsTarget } from "./cards.js";
import { spawnEnemy, computeIntent, advanceMove } from "./enemies.js";

export function hasRelic(run, id) { return run.relics.includes(id); }

function addFloater(combat, target, text, kind) {
  combat.floaters.push({ id: ++combat.floaterSeq, target, text, kind });
}

export function logLine(combat, text) {
  combat.log.push(text);
  if (combat.log.length > 6) combat.log.shift();
}

export function createCombat(run, rng, enemyIds, nodeType) {
  const combat = {
    nodeType,
    enemies: enemyIds.map((id) => spawnEnemy(rng, id, run.floor)),
    drawPile: rng.shuffle(run.deck.slice()),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 3, maxEnergy: 3, turn: 0, cardsPlayedThisTurn: 0,
    playerBlock: 0, strength: 0, weak: 0, vuln: 0,
    powers: { blockPerTurn: 0, burnPerTurn: 0 },
    floaters: [], floaterSeq: 0, log: [], over: false, won: false,
  };
  if (run.pendingWeak) { combat.weak += run.pendingWeak; run.pendingWeak = 0; }
  if (hasRelic(run, "paper-umbrella")) combat.playerBlock += 6;
  if (hasRelic(run, "golden-ladle")) combat.strength += 1;
  if (hasRelic(run, "spice-pouch")) for (const e of combat.enemies) e.poison += 2;
  for (const e of combat.enemies) e.intent = computeIntent(e, combat);
  logLine(combat, nodeType === "boss" ? "The Gatekeeper blocks the market gate!"
    : nodeType === "elite" ? "An elite haunting bars your stall!"
    : "Market spirits drift between the stalls…");
  return combat;
}

export function aliveEnemies(combat) { return combat.enemies.filter((e) => !e.dead); }

export function drawCards(run, combat, rng, count) {
  for (let i = 0; i < count; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      logLine(combat, "Discard pile shuffled back into the deck.");
    }
    if (combat.hand.length >= 10) return;
    combat.hand.push(combat.drawPile.pop());
  }
}

// Damage pipeline: Strength adds, Weak cuts the attacker by 25%,
// Vulnerable makes the defender take 50% more, Block soaks the rest.
export function dealDamageToEnemy(run, combat, enemy, base, opts = {}) {
  if (enemy.dead) return 0;
  let amount = base + (opts.fromCard ? combat.strength : 0);
  if (opts.fromCard && combat.weak > 0) amount = Math.floor(amount * 0.75);
  if (enemy.vuln > 0 && !opts.ignoreVuln) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, amount);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const hpLoss = amount - blocked;
  enemy.hp -= hpLoss;
  enemy.flash++;
  addFloater(combat, enemy, hpLoss > 0 ? `-${hpLoss}` : "Blocked", hpLoss > 0 ? "dmg" : "block");
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.dead = true;
    addFloater(combat, enemy, "Banished!", "kill");
    logLine(combat, `${enemy.name} is banished in a puff of incense.`);
  } else if (enemy.tier === "boss" && enemy.phase === 1 && enemy.hp <= enemy.maxHp / 2) {
    enemy.phase = 2;
    enemy.moveIndex = 0;
    enemy.intent = computeIntent(enemy, combat);
    addFloater(combat, enemy, "ENRAGED!", "kill");
    logLine(combat, "The Gatekeeper ENRAGES — its pattern turns savage!");
  }
  checkCombatEnd(run, combat);
  return hpLoss;
}

export function dealDamageToPlayer(run, combat, base, attacker) {
  let amount = base + (attacker ? attacker.strength : 0);
  if (attacker && attacker.weak > 0) amount = Math.floor(amount * 0.75);
  if (combat.vuln > 0) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, amount);
  const blocked = Math.min(combat.playerBlock, amount);
  combat.playerBlock -= blocked;
  const hpLoss = amount - blocked;
  run.hp -= hpLoss;
  addFloater(combat, "player", hpLoss > 0 ? `-${hpLoss}` : "Blocked", hpLoss > 0 ? "hurt" : "block");
  if (run.hp <= 0) { run.hp = 0; combat.over = true; combat.won = false; }
  return hpLoss;
}

function applyBurn(run, combat, enemy, stacks) {
  const bonus = hasRelic(run, "ember-charm") ? 1 : 0;
  enemy.burn += stacks + bonus;
  addFloater(combat, enemy, `🔥${enemy.burn}`, "burn");
}

export function canPlay(combat, entry) {
  return !combat.over && resolveDef(entry).cost <= combat.energy;
}

// Play hand[handIndex] at enemies[targetIndex] (ignored for untargeted cards).
export function playCard(run, combat, rng, handIndex, targetIndex) {
  const entry = combat.hand[handIndex];
  if (!entry || combat.over) return false;
  const def = resolveDef(entry);
  if (def.cost > combat.energy) return false;
  let target = combat.enemies[targetIndex];
  if (needsTarget(def) && (!target || target.dead)) {
    target = aliveEnemies(combat)[0];
    if (!target) return false;
  }
  combat.energy -= def.cost;
  combat.hand.splice(handIndex, 1);
  combat.cardsPlayedThisTurn++;
  logLine(combat, `You play ${def.name}.`);

  const targets = def.allEnemies ? aliveEnemies(combat) : (target ? [target] : []);
  if (def.doublePoison && target) {
    const before = target.poison;
    target.poison = before * 2;
    addFloater(combat, target, `☠${target.poison}`, "poison");
  }
  for (const enemy of targets) {
    if (def.burn) applyBurn(run, combat, enemy, def.burn);
    if (def.poison && !def.allEnemies) { enemy.poison += def.poison; addFloater(combat, enemy, `☠${enemy.poison}`, "poison"); }
    if (def.poison && def.allEnemies) { enemy.poison += def.poison; addFloater(combat, enemy, `☠${enemy.poison}`, "poison"); }
    if (def.weak) { enemy.weak += def.weak; addFloater(combat, enemy, "Weak", "debuff"); }
    if (def.vuln) { enemy.vuln += def.vuln; addFloater(combat, enemy, "Vulnerable", "debuff"); }
  }
  if (def.dmg !== undefined || def.dmgPerBurn) {
    for (const enemy of targets) {
      let base = def.dmg || 0;
      if (def.bonusVsBurn && enemy.burn > 0) base += def.bonusVsBurn;
      if (def.dmgPerCardPlayed) base += def.dmgPerCardPlayed * (combat.cardsPlayedThisTurn - 1);
      if (def.dmgPerBurn) base = def.dmgPerBurn * enemy.burn;
      const hits = def.hits || 1;
      for (let h = 0; h < hits; h++) dealDamageToEnemy(run, combat, enemy, base, { fromCard: true });
    }
  }
  if (def.block) { combat.playerBlock += def.block; addFloater(combat, "player", `🛡${def.block}`, "block"); }
  if (def.heal) { run.hp = Math.min(run.maxHp, run.hp + def.heal); addFloater(combat, "player", `+${def.heal} HP`, "heal"); }
  if (def.energy) combat.energy += def.energy;
  if (def.strength) { combat.strength += def.strength; addFloater(combat, "player", `💪${combat.strength}`, "buff"); }
  if (def.blockPerTurn) combat.powers.blockPerTurn += def.blockPerTurn;
  if (def.burnPerTurn) combat.powers.burnPerTurn += def.burnPerTurn;
  if (def.draw) drawCards(run, combat, rng, def.draw);

  if (def.type === "power" || def.exhaust) combat.exhaustPile.push(entry);
  else combat.discardPile.push(entry);
  refreshIntents(combat);
  checkCombatEnd(run, combat);
  return true;
}

export function refreshIntents(combat) {
  for (const e of combat.enemies) if (!e.dead) e.intent = computeIntent(e, combat);
}

export function checkCombatEnd(run, combat) {
  if (combat.over) return;
  if (aliveEnemies(combat).length === 0) { combat.over = true; combat.won = true; }
  if (run.hp <= 0) { combat.over = true; combat.won = false; }
}

export function startPlayerTurn(run, combat, rng) {
  combat.turn++;
  combat.energy = combat.maxEnergy;
  combat.cardsPlayedThisTurn = 0;
  combat.playerBlock = 0;
  if (combat.turn === 1) {
    if (hasRelic(run, "brass-bell")) combat.energy += 1;
    if (hasRelic(run, "paper-umbrella")) combat.playerBlock = 6;
  }
  if (combat.powers.blockPerTurn) combat.playerBlock += combat.powers.blockPerTurn;
  if (combat.powers.burnPerTurn) {
    for (const e of aliveEnemies(combat)) applyBurn(run, combat, e, combat.powers.burnPerTurn);
  }
  // Player Weak/Vulnerable tick in endTurn, not here: ticking at turn start
  // erased a debuff the enemy had just applied before it could ever bite.
  const drawCount = 5 + (combat.turn === 1 && hasRelic(run, "festival-drum") ? 1 : 0);
  drawCards(run, combat, rng, drawCount);
  refreshIntents(combat);
}

// End Turn: discard non-retained cards, then each enemy ticks Burn/Poison
// and executes exactly the intent it displayed.
export function endTurn(run, combat, rng) {
  if (combat.over) return;
  const kept = [];
  for (const entry of combat.hand) {
    if (resolveDef(entry).retain) kept.push(entry);
    else combat.discardPile.push(entry);
  }
  combat.hand = kept;

  // Weak has done its work on the cards just played, so it ticks now;
  // Vulnerable must still cover the enemy attacks below, so it ticks after.
  if (combat.weak > 0) combat.weak--;
  for (const enemy of combat.enemies) {
    if (enemy.dead || combat.over) continue;
    enemy.block = 0;
    if (enemy.burn > 0) {
      logLine(combat, `${enemy.name} burns for ${enemy.burn}.`);
      dealDamageToEnemy(run, combat, enemy, enemy.burn, { ignoreVuln: true });
      enemy.burn = Math.max(0, enemy.burn - 1);
      if (enemy.dead) continue;
    }
    if (enemy.poison > 0) {
      logLine(combat, `Poison bites ${enemy.name} for ${enemy.poison}.`);
      dealDamageToEnemy(run, combat, enemy, enemy.poison, { ignoreVuln: true });
      enemy.poison = Math.max(0, enemy.poison - 1);
      if (enemy.dead) continue;
    }
    const intent = enemy.intent || computeIntent(enemy, combat);
    if (intent.kind === "attack") {
      const hits = intent.hits || 1;
      for (let h = 0; h < hits && !combat.over; h++) {
        dealDamageToPlayer(run, combat, intent.amount, enemy);
      }
      logLine(combat, `${enemy.name} attacks for ${intent.display}${hits > 1 ? ` x${hits}` : ""}.`);
    } else if (intent.kind === "defend") {
      enemy.block += intent.amount;
      addFloater(combat, enemy, `🛡${intent.amount}`, "block");
      logLine(combat, `${enemy.name} guards itself (+${intent.amount} Block).`);
    } else if (intent.kind === "buff") {
      enemy.strength += intent.strength;
      addFloater(combat, enemy, `💪${enemy.strength}`, "buff");
      logLine(combat, `${enemy.name} grows stronger (+${intent.strength} Strength).`);
    } else if (intent.kind === "debuff") {
      if (intent.weak) { combat.weak += intent.weak; addFloater(combat, "player", "Weak", "debuff"); }
      if (intent.vuln) { combat.vuln += intent.vuln; addFloater(combat, "player", "Vulnerable", "debuff"); }
      logLine(combat, `${enemy.name} curses you (${intent.weak ? "Weak" : "Vulnerable"}).`);
    }
    if (enemy.weak > 0) enemy.weak--;
    if (enemy.vuln > 0) enemy.vuln--;
    advanceMove(enemy);
  }
  if (combat.vuln > 0) combat.vuln--;
  checkCombatEnd(run, combat);
  if (!combat.over) startPlayerTurn(run, combat, rng);
}

export function usePotion(run, combat, potionId, targetIndex) {
  if (!combat || combat.over) return false;
  const target = combat.enemies[targetIndex] && !combat.enemies[targetIndex].dead
    ? combat.enemies[targetIndex] : aliveEnemies(combat)[0];
  if (potionId === "fire-potion") {
    if (!target) return false;
    dealDamageToEnemy(run, combat, target, 12, { ignoreVuln: true });
  } else if (potionId === "block-potion") combat.playerBlock += 12;
  else if (potionId === "energy-potion") combat.energy += 2;
  else if (potionId === "heal-potion") run.hp = Math.min(run.maxHp, run.hp + 15);
  else return false;
  logLine(combat, "You quaff a potion.");
  refreshIntents(combat);
  checkCombatEnd(run, combat);
  return true;
}
