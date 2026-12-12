// map.js — the branching night-market route: 15 floors from the market
// entrance to the Gatekeeper, plus the risky street events. Every node
// links forward to 1-2 nodes on the next floor, so each run is a real
// choice between fights, elites, rests, shops and events.

export const FLOORS = 15;

export const NODE_META = {
  battle: { icon: "⚔", label: "Battle", color: "#ff9d5c" },
  elite: { icon: "👹", label: "Elite", color: "#ff5c7a" },
  rest: { icon: "🏮", label: "Rest", color: "#7fe0a8" },
  shop: { icon: "🛒", label: "Shop", color: "#ffd166" },
  event: { icon: "❓", label: "Event", color: "#c39bff" },
  boss: { icon: "👑", label: "BOSS", color: "#ff3860" },
};

// Elites are relic guardians, not wallpaper: they can only appear on a few
// spaced-out floors (never the first three), at most one per such floor
// (enforced in generateMap), so a wise route can dodge them and a greedy
// route can hunt them — roughly one elite opportunity every 3 floors.
const ELITE_FLOORS = [4, 6, 9, 12];

function pickNodeType(rng, floor) {
  if (floor === 0) return "battle";
  if (floor === FLOORS - 1) return "boss";
  if (floor === FLOORS - 2) return rng.weighted([["rest", 50], ["shop", 50]]);
  if (floor === 7) return rng.weighted([["rest", 34], ["shop", 33], ["event", 33]]);
  const entries = [["battle", 50], ["event", 16], ["rest", 9], ["shop", 11]];
  if (ELITE_FLOORS.includes(floor)) entries.push(["elite", 16]);
  return rng.weighted(entries);
}

export function generateMap(rng) {
  const nodes = [];
  const byFloor = [];
  for (let floor = 0; floor < FLOORS; floor++) {
    const count = floor === FLOORS - 1 ? 1 : rng.int(2, 4);
    const row = [];
    for (let col = 0; col < count; col++) {
      const node = {
        id: `f${floor}c${col}`,
        floor, col,
        // x spread across the lane, y runs bottom (entrance) to top (boss)
        x: (count === 1 ? 0.5 : count === 2 ? 0.3 + col * 0.4
          : count === 3 ? 0.18 + col * 0.32 : 0.12 + col * 0.253) + rng.range(-0.025, 0.025),
        y: floor / (FLOORS - 1),
        type: pickNodeType(rng, floor),
        edges: [], visited: false,
      };
      row.push(node);
      nodes.push(node);
    }
    byFloor.push(row);
  }
  // Cap elites at one per elite floor (extras become plain battles), then
  // guarantee at least two elites on the whole map so relic hunting is
  // always an option — placed on spaced floors, still avoidable.
  for (const floor of ELITE_FLOORS) {
    const elites = byFloor[floor].filter((n) => n.type === "elite");
    for (const extra of elites.slice(1)) extra.type = "battle";
  }
  for (const floor of [6, 12, 4, 9]) {
    if (nodes.filter((n) => n.type === "elite").length >= 2) break;
    if (byFloor[floor].some((n) => n.type === "elite")) continue;
    const candidate = byFloor[floor].find((n) => n.type === "battle");
    if (candidate) candidate.type = "elite";
  }
  // Guarantee at least one rest and one shop in the middle stretch.
  const mid = nodes.filter((n) => n.floor >= 4 && n.floor <= 10);
  if (!mid.some((n) => n.type === "rest")) rng.pick(mid.filter((n) => n.type !== "elite")).type = "rest";
  if (!mid.some((n) => n.type === "shop")) rng.pick(mid.filter((n) => n.type !== "rest" && n.type !== "elite")).type = "shop";

  for (let floor = 0; floor < FLOORS - 1; floor++) {
    const row = byFloor[floor];
    const next = byFloor[floor + 1];
    for (const node of row) {
      const sorted = next.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.edges.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.edges.push(sorted[1].id);
    }
    // No orphan nodes: every next-floor node gets an incoming path.
    for (const target of next) {
      if (!row.some((n) => n.edges.includes(target.id))) {
        const nearest = row.slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.edges.push(target.id);
      }
    }
  }
  return { nodes, byFloor };
}

export function nodeById(map, id) { return map.nodes.find((n) => n.id === id); }

// Street events: a small story with a risky choice. Effects are applied
// by main.js; `kind` names the outcome it must resolve.
export const EVENT_DEFS = [
  { id: "old-lantern", title: "The Old Lantern Maker",
    text: "An old woman polishes a lantern that burns blue. “Trade me a memory, keeper, and it is yours.”",
    choices: [
      { label: "Trade a card (lose a random card, gain a Relic)", kind: "trade-card-relic" },
      { label: "Pay 40 Gold for her blessing (heal 12)", kind: "pay-heal", cost: 40 },
      { label: "Bow and walk on", kind: "leave" },
    ] },
  { id: "spice-gamble", title: "The Spice Gambler",
    text: "“One bite of my ghost chili, friend! Win gold, or feel the fire.” The crowd is already chanting.",
    choices: [
      { label: "Eat the chili (50%: +90 Gold, else lose 9 HP)", kind: "gamble" },
      { label: "Buy spices instead (−30 Gold, gain a Potion)", kind: "buy-potion", cost: 30 },
      { label: "Refuse politely", kind: "leave" },
    ] },
  { id: "lost-child", title: "A Lost Child",
    text: "A small child clutches a paper crane, crying between the stalls. The gate bells ring far away.",
    choices: [
      { label: "Walk her home (heal 8, gain a random card)", kind: "kindness" },
      { label: "Point the way and hurry on (+35 Gold from a dropped purse)", kind: "purse" },
    ] },
  { id: "shrine", title: "Shrine of Embers",
    text: "A stone shrine glows with banked coals. Offerings of rice cakes smoulder in a brass bowl.",
    choices: [
      { label: "Offer 25 Gold (upgrade a random card)", kind: "offer-upgrade", cost: 25 },
      { label: "Take the rice cakes (heal 14, gain 1 Weak next fight)", kind: "cakes" },
      { label: "Leave the shrine in peace", kind: "leave" },
    ] },
];
