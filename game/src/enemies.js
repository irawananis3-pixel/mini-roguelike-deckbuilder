// enemies.js — the night-market hauntings: 7 normal foes, 3 elites and the
// Gatekeeper boss. Each enemy cycles a move pattern; the move it will use
// next is shown as a numbered intent above its head and really executes.
// Move kinds: attack (amount x hits), defend (gain Block), buff (Strength),
// debuff (Weak / Vulnerable on the player), summon-free by design.

export const ENEMY_DEFS = [
  { id: "paper-ghost", name: "Paper Ghost", tier: "normal", art: "ghost", color: "#cfd8ff",
    hp: [26, 32], moves: [
      { kind: "attack", amount: 6 }, { kind: "attack", amount: 8 },
      { kind: "defend", amount: 6 }, { kind: "debuff", weak: 1 },
    ] },
  { id: "alley-cat", name: "Alley Cat", tier: "normal", art: "cat", color: "#ffb35c",
    hp: [22, 28], moves: [
      { kind: "attack", amount: 4, hits: 2 }, { kind: "attack", amount: 7 },
      { kind: "buff", strength: 2 }, { kind: "attack", amount: 4, hits: 2 },
    ] },
  { id: "skull-hawker", name: "Skull Hawker", tier: "normal", art: "skull", color: "#f2ead8",
    hp: [34, 42], moves: [
      { kind: "attack", amount: 9 }, { kind: "defend", amount: 9 },
      { kind: "attack", amount: 11 }, { kind: "debuff", vuln: 1 },
    ] },
  { id: "lantern-moth", name: "Lantern Moth", tier: "normal", art: "moth", color: "#ffe08a",
    hp: [20, 26], moves: [
      { kind: "debuff", weak: 1 }, { kind: "attack", amount: 6 },
      { kind: "attack", amount: 5, hits: 2 }, { kind: "defend", amount: 5 },
    ] },
  { id: "drum-imp", name: "Drum Imp", tier: "normal", art: "imp", color: "#ff7d6b",
    hp: [28, 34], moves: [
      { kind: "buff", strength: 2 }, { kind: "attack", amount: 7 },
      { kind: "attack", amount: 9 }, { kind: "attack", amount: 7 },
    ] },
  { id: "noodle-snake", name: "Noodle Snake", tier: "normal", art: "snake", color: "#8fe388",
    hp: [30, 38], moves: [
      { kind: "attack", amount: 8 }, { kind: "debuff", weak: 2 },
      { kind: "attack", amount: 6, hits: 2 }, { kind: "defend", amount: 8 },
    ] },
  { id: "mask-thief", name: "Mask Thief", tier: "normal", art: "mask", color: "#c39bff",
    hp: [32, 40], moves: [
      { kind: "attack", amount: 10 }, { kind: "debuff", vuln: 1 },
      { kind: "attack", amount: 6, hits: 2 }, { kind: "defend", amount: 10 },
    ] },
  { id: "iron-wok-brute", name: "Iron Wok Brute", tier: "elite", art: "brute", color: "#9fb4c7",
    hp: [72, 82], moves: [
      { kind: "attack", amount: 13 }, { kind: "defend", amount: 14 },
      { kind: "attack", amount: 8, hits: 2 }, { kind: "buff", strength: 3 },
      { kind: "attack", amount: 16 },
    ] },
  { id: "nine-tail-cat", name: "Nine-Tail Cat", tier: "elite", art: "cat", color: "#ff8fd0",
    hp: [60, 70], moves: [
      { kind: "attack", amount: 5, hits: 3 }, { kind: "debuff", weak: 2 },
      { kind: "attack", amount: 12 }, { kind: "buff", strength: 2 },
      { kind: "attack", amount: 5, hits: 3 },
    ] },
  { id: "gate-giant", name: "Gate Giant", tier: "elite", art: "giant", color: "#7fd0c2",
    hp: [80, 90], moves: [
      { kind: "attack", amount: 15 }, { kind: "attack", amount: 15 },
      { kind: "defend", amount: 16 }, { kind: "debuff", vuln: 2 },
      { kind: "attack", amount: 17 },
    ] },
  { id: "gatekeeper", name: "The Gatekeeper", tier: "boss", art: "king", color: "#ffd166",
    hp: [140, 140], moves: [
      { kind: "attack", amount: 14 }, { kind: "debuff", weak: 2 },
      { kind: "attack", amount: 8, hits: 2 }, { kind: "defend", amount: 18 },
      { kind: "buff", strength: 3 }, { kind: "attack", amount: 18 },
    ],
    // Below half HP the Gatekeeper enrages: a meaner pattern takes over.
    phase2Moves: [
      { kind: "attack", amount: 10, hits: 3 }, { kind: "attack", amount: 20 },
      { kind: "buff", strength: 2 }, { kind: "attack", amount: 10, hits: 3 },
      { kind: "debuff", vuln: 2 }, { kind: "attack", amount: 22 },
    ] },
];

export function enemyById(id) { return ENEMY_DEFS.find((e) => e.id === id); }

export function enemiesOfTier(tier) { return ENEMY_DEFS.filter((e) => e.tier === tier); }

// Pick a fight for a map node: early floors are gentle singles, later
// floors bring pairs and trios; elites and the boss stand alone.
export function pickEncounter(rng, nodeType, floor) {
  if (nodeType === "boss") return ["gatekeeper"];
  if (nodeType === "elite") return [rng.pick(enemiesOfTier("elite")).id];
  const normals = enemiesOfTier("normal").map((e) => e.id);
  const count = floor <= 1 ? 1 : floor <= 5 ? rng.weighted([[1, 50], [2, 50]])
    : rng.weighted([[1, 25], [2, 60], [3, 15]]);
  const group = [];
  for (let i = 0; i < count; i++) group.push(rng.pick(normals));
  return group;
}

// Fresh combat instance with scaled HP for deeper floors.
export function spawnEnemy(rng, defId, floor) {
  const def = enemyById(defId);
  const scale = def.tier === "normal" ? 1 + floor * 0.03 : def.tier === "elite" ? 1 + floor * 0.012 : 1;
  const maxHp = Math.round(rng.int(def.hp[0], def.hp[1]) * scale);
  return {
    defId, name: def.name, tier: def.tier, art: def.art, color: def.color,
    hp: maxHp, maxHp, block: 0,
    strength: 0, weak: 0, vuln: 0, burn: 0, poison: 0,
    moveIndex: rng.int(0, def.moves.length - 1),
    intent: null, phase: 1, dead: false, flash: 0,
  };
}

// The intent is the actual next move, computed with Strength / Weak /
// Vulnerable already folded in so the number on screen is the truth.
export function computeIntent(enemy, player) {
  const def = enemyById(enemy.defId);
  const moves = enemy.phase === 2 && def.phase2Moves ? def.phase2Moves : def.moves;
  const move = moves[enemy.moveIndex % moves.length];
  const intent = { ...move };
  if (move.kind === "attack") {
    let per = move.amount + enemy.strength;
    if (enemy.weak > 0) per = Math.floor(per * 0.75);
    if (player && player.vuln > 0) per = Math.floor(per * 1.5);
    intent.display = per;
    intent.hits = move.hits || 1;
  }
  return intent;
}

export function advanceMove(enemy) {
  const def = enemyById(enemy.defId);
  const moves = enemy.phase === 2 && def.phase2Moves ? def.phase2Moves : def.moves;
  enemy.moveIndex = (enemy.moveIndex + 1) % moves.length;
}
