// cards.js — the 28-card pool for Lantern Stall, plus relics and potions.
// Cards are data: combat.js reads the effect fields (dmg, block, burn, ...)
// and `up` holds the upgraded values a rest site can apply. Synergies are
// deliberate: Burn feeds Street Satay / Burning Finale, Poison feeds Poison
// Feast, cheap 0-cost cards chain into Golden Wok's per-card scaling.

export const CARD_DEFS = [
  { id: "spark-strike", name: "Spark Strike", cost: 1, type: "attack", icon: "✦", rarity: "starter",
    dmg: 6, text: "Deal 6 damage.", up: { dmg: 9, text: "Deal 9 damage." } },
  { id: "bamboo-guard", name: "Bamboo Guard", cost: 1, type: "skill", icon: "🎋", rarity: "starter",
    block: 5, text: "Gain 5 Block.", up: { block: 8, text: "Gain 8 Block." } },
  { id: "ember-toss", name: "Ember Toss", cost: 1, type: "attack", icon: "🔥", rarity: "common",
    dmg: 4, burn: 2, text: "Deal 4 damage. Apply 2 Burn.", up: { dmg: 6, burn: 3, text: "Deal 6 damage. Apply 3 Burn." } },
  { id: "chili-skewer", name: "Chili Skewer", cost: 1, type: "attack", icon: "🌶", rarity: "common",
    dmg: 3, hits: 2, text: "Deal 3 damage twice.", up: { dmg: 4, text: "Deal 4 damage twice." } },
  { id: "paper-fan", name: "Paper Fan", cost: 0, type: "skill", icon: "🪭", rarity: "common",
    weak: 1, draw: 1, text: "Apply 1 Weak. Draw 1 card.", up: { weak: 2, text: "Apply 2 Weak. Draw 1 card." } },
  { id: "oil-splash", name: "Oil Splash", cost: 1, type: "skill", icon: "🫗", rarity: "common",
    burn: 4, text: "Apply 4 Burn.", up: { burn: 6, text: "Apply 6 Burn." } },
  { id: "street-satay", name: "Street Satay", cost: 1, type: "attack", icon: "🍢", rarity: "common",
    dmg: 7, bonusVsBurn: 5, text: "Deal 7 damage. +5 if target is Burning.", up: { dmg: 9, bonusVsBurn: 7, text: "Deal 9 damage. +7 if target is Burning." } },
  { id: "wok-slam", name: "Wok Slam", cost: 2, type: "attack", icon: "🍳", rarity: "common",
    dmg: 14, text: "Deal 14 damage.", up: { dmg: 19, text: "Deal 19 damage." } },
  { id: "lantern-shield", name: "Lantern Shield", cost: 1, type: "skill", icon: "🏮", rarity: "common",
    block: 7, retain: true, text: "Retain. Gain 7 Block.", up: { block: 10, text: "Retain. Gain 10 Block." } },
  { id: "market-rush", name: "Market Rush", cost: 0, type: "attack", icon: "💨", rarity: "common",
    dmg: 3, draw: 1, text: "Deal 3 damage. Draw 1 card.", up: { dmg: 5, text: "Deal 5 damage. Draw 1 card." } },
  { id: "ginger-tea", name: "Ginger Tea", cost: 1, type: "skill", icon: "🍵", rarity: "common",
    heal: 5, exhaust: true, text: "Heal 5 HP. Exhaust.", up: { heal: 8, text: "Heal 8 HP. Exhaust." } },
  { id: "sambal-fumes", name: "Sambal Fumes", cost: 1, type: "skill", icon: "☁", rarity: "common",
    poison: 2, allEnemies: true, text: "Apply 2 Poison to ALL enemies.", up: { poison: 3, text: "Apply 3 Poison to ALL enemies." } },
  { id: "venom-noodle", name: "Venom Noodle", cost: 1, type: "attack", icon: "🍜", rarity: "common",
    dmg: 5, poison: 3, text: "Deal 5 damage. Apply 3 Poison.", up: { dmg: 7, poison: 4, text: "Deal 7 damage. Apply 4 Poison." } },
  { id: "firecracker", name: "Firecracker", cost: 1, type: "attack", icon: "🧨", rarity: "common",
    dmg: 4, allEnemies: true, text: "Deal 4 damage to ALL enemies.", up: { dmg: 6, text: "Deal 6 damage to ALL enemies." } },
  { id: "drum-beat", name: "Drum Beat", cost: 1, type: "skill", icon: "🥁", rarity: "uncommon",
    energy: 1, draw: 1, exhaust: true, text: "Gain 1 Energy. Draw 1 card. Exhaust.", up: { draw: 2, text: "Gain 1 Energy. Draw 2 cards. Exhaust." } },
  { id: "market-muscle", name: "Market Muscle", cost: 1, type: "power", icon: "💪", rarity: "uncommon",
    strength: 2, text: "Gain 2 Strength.", up: { strength: 3, text: "Gain 3 Strength." } },
  { id: "thick-apron", name: "Thick Apron", cost: 1, type: "power", icon: "🧥", rarity: "uncommon",
    blockPerTurn: 3, text: "At the start of your turn, gain 3 Block.", up: { blockPerTurn: 4, text: "At the start of your turn, gain 4 Block." } },
  { id: "ember-heart", name: "Ember Heart", cost: 2, type: "power", icon: "❤", rarity: "rare",
    burnPerTurn: 2, text: "At the start of your turn, apply 2 Burn to ALL enemies.", up: { burnPerTurn: 3, text: "At the start of your turn, apply 3 Burn to ALL enemies." } },
  { id: "quick-hands", name: "Quick Hands", cost: 0, type: "skill", icon: "👐", rarity: "uncommon",
    draw: 2, exhaust: true, text: "Draw 2 cards. Exhaust.", up: { draw: 3, text: "Draw 3 cards. Exhaust." } },
  { id: "heavy-cleaver", name: "Heavy Cleaver", cost: 2, type: "attack", icon: "🔪", rarity: "uncommon",
    dmg: 10, vuln: 2, text: "Deal 10 damage. Apply 2 Vulnerable.", up: { dmg: 13, vuln: 3, text: "Deal 13 damage. Apply 3 Vulnerable." } },
  { id: "banana-peel", name: "Banana Peel", cost: 1, type: "skill", icon: "🍌", rarity: "common",
    weak: 2, draw: 1, text: "Apply 2 Weak. Draw 1 card.", up: { weak: 3, text: "Apply 3 Weak. Draw 1 card." } },
  { id: "golden-wok", name: "Golden Wok", cost: 2, type: "attack", icon: "🥘", rarity: "rare",
    dmg: 4, dmgPerCardPlayed: 2, text: "Deal 4 damage, +2 for each card played this turn.", up: { dmg: 6, dmgPerCardPlayed: 3, text: "Deal 6 damage, +3 for each card played this turn." } },
  { id: "second-helping", name: "Second Helping", cost: 1, type: "skill", icon: "🍚", rarity: "common",
    block: 4, draw: 1, retain: true, text: "Retain. Gain 4 Block. Draw 1 card.", up: { block: 6, text: "Retain. Gain 6 Block. Draw 1 card." } },
  { id: "stall-barricade", name: "Stall Barricade", cost: 2, type: "skill", icon: "🛖", rarity: "uncommon",
    block: 14, text: "Gain 14 Block.", up: { block: 18, text: "Gain 18 Block." } },
  { id: "burning-finale", name: "Burning Finale", cost: 2, type: "attack", icon: "🎆", rarity: "rare",
    dmgPerBurn: 3, exhaust: true, text: "Deal 3 damage per Burn on target. Exhaust.", up: { dmgPerBurn: 4, text: "Deal 4 damage per Burn on target. Exhaust." } },
  { id: "poison-feast", name: "Poison Feast", cost: 1, type: "skill", icon: "🦠", rarity: "uncommon",
    doublePoison: true, text: "Double the target's Poison.", up: { draw: 1, text: "Double the target's Poison. Draw 1 card." } },
  { id: "borrowed-oil", name: "Borrowed Oil", cost: 0, type: "skill", icon: "🪔", rarity: "uncommon",
    energy: 2, exhaust: true, text: "Gain 2 Energy. Exhaust.", up: { energy: 3, text: "Gain 3 Energy. Exhaust." } },
  { id: "festival-dance", name: "Festival Dance", cost: 1, type: "skill", icon: "💃", rarity: "rare",
    draw: 2, block: 3, text: "Draw 2 cards. Gain 3 Block.", up: { draw: 3, block: 4, text: "Draw 3 cards. Gain 4 Block." } },
];

const BY_ID = new Map(CARD_DEFS.map((c) => [c.id, c]));

export function cardById(id) { return BY_ID.get(id); }

// A deck entry is {uid, cardId, upgraded}; resolveDef merges upgrade values.
export function resolveDef(entry) {
  const base = BY_ID.get(entry.cardId);
  if (!entry.upgraded || !base.up) return base;
  return { ...base, ...base.up };
}

export function needsTarget(def) {
  return !def.allEnemies && (def.dmg !== undefined || def.burn || def.poison || def.weak || def.vuln || def.doublePoison);
}

let uidCounter = 1;
export function makeEntry(cardId, upgraded = false) {
  return { uid: uidCounter++, cardId, upgraded };
}

export function starterDeck() {
  const ids = [
    "spark-strike", "spark-strike", "spark-strike", "spark-strike",
    "bamboo-guard", "bamboo-guard", "bamboo-guard", "bamboo-guard",
    "ember-toss", "paper-fan",
  ];
  return ids.map((id) => makeEntry(id));
}

// Reward / shop choices: rarity-weighted, never offers starter cards.
export function randomCardChoices(rng, count, rareBoost = 0) {
  const pool = CARD_DEFS.filter((c) => c.rarity !== "starter");
  const weight = { common: 60, uncommon: 32, rare: 8 + rareBoost };
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard++ < 200) {
    const def = rng.weighted(pool.map((c) => [c, weight[c.rarity]]));
    if (!chosen.some((c) => c.id === def.id)) chosen.push(def);
  }
  return chosen;
}

export const RELIC_DEFS = [
  { id: "ember-charm", name: "Ember Charm", icon: "🔶", text: "Your Burn applies +1 extra stack." },
  { id: "brass-bell", name: "Brass Bell", icon: "🔔", text: "Gain 1 extra Energy on turn 1 of each fight." },
  { id: "lucky-coin", name: "Lucky Coin", icon: "🪙", text: "Earn 15 extra Gold after each fight." },
  { id: "thick-sandals", name: "Thick Sandals", icon: "🩴", text: "Heal 2 HP after each fight." },
  { id: "spice-pouch", name: "Spice Pouch", icon: "🧂", text: "Enemies start each fight with 2 Poison." },
  { id: "paper-umbrella", name: "Paper Umbrella", icon: "☂", text: "Start each fight with 6 Block." },
  { id: "festival-drum", name: "Festival Drum", icon: "🪘", text: "Draw 1 extra card on turn 1 of each fight." },
  { id: "golden-ladle", name: "Golden Ladle", icon: "🥄", text: "Start each fight with 1 Strength." },
];

export const POTION_DEFS = [
  { id: "fire-potion", name: "Fire Potion", icon: "🧪", text: "Deal 12 damage to the selected enemy." },
  { id: "block-potion", name: "Stone Soup", icon: "🍲", text: "Gain 12 Block." },
  { id: "energy-potion", name: "Kopi Potion", icon: "☕", text: "Gain 2 Energy." },
  { id: "heal-potion", name: "Herb Tonic", icon: "🌿", text: "Heal 15 HP." },
];

export function relicById(id) { return RELIC_DEFS.find((r) => r.id === id); }
export function potionById(id) { return POTION_DEFS.find((p) => p.id === id); }
