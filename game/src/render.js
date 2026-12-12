// render.js — all DOM rendering for Lantern Stall: the layered night-market
// backdrop, original SVG spirits, big readable cards, numbered enemy
// intents, the branching map, shop / rest / event / reward screens.
// Pure HTML-string builders; main.js owns state and click handling via
// data-action attributes, so this file never mutates the game.

import { resolveDef, relicById, potionById } from "./cards.js";
import { NODE_META } from "./map.js";

export function esc(text) {
  return String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

// ---------- backdrop: moon, stall silhouettes, strings of lanterns ----------
export function backdropHtml() {
  let lanterns = "";
  const colors = ["#ffb35c", "#ff7d6b", "#ffd166", "#7fe0a8", "#ff8fd0"];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 14; i++) {
      const x = 30 + i * 92 + (row % 2) * 40;
      const y = 26 + row * 44 + Math.sin(i * 1.3 + row) * 10;
      lanterns += `<g class="lantern-dot" style="animation-delay:${(i * 0.37 + row) % 2.4}s">
        <line x1="${x}" y1="${y - 16}" x2="${x}" y2="${y - 6}" stroke="#00000055" stroke-width="2"/>
        <ellipse cx="${x}" cy="${y}" rx="9" ry="12" fill="${colors[(i + row) % colors.length]}" opacity="0.92"/>
        <ellipse cx="${x}" cy="${y}" rx="4" ry="7" fill="#fff3c4" opacity="0.85"/></g>`;
    }
  }
  let stalls = "";
  const roofs = [90, 250, 430, 610, 790, 960, 1120];
  roofs.forEach((x, i) => {
    const h = 120 + (i % 3) * 34;
    stalls += `<g fill="#14102b">
      <rect x="${x - 78}" y="${800 - h}" width="156" height="${h}"/>
      <polygon points="${x - 96},${800 - h} ${x + 96},${800 - h} ${x + 62},${800 - h - 42} ${x - 62},${800 - h - 42}"/>
      <rect x="${x - 60}" y="${800 - h + 26}" width="120" height="10" fill="#ffb35c" opacity="0.16"/>
      <rect x="${x - 46}" y="${800 - h + 48}" width="26" height="34" fill="#ffd166" opacity="0.22"/>
      <rect x="${x + 18}" y="${800 - h + 48}" width="26" height="34" fill="#ff7d6b" opacity="0.18"/></g>`;
  });
  return `<svg class="backdrop" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <circle cx="1178" cy="132" r="34" fill="#f7ead0"/>
    <circle cx="1160" cy="120" r="29" fill="#33205a"/>
    ${lanterns}${stalls}
    <rect x="0" y="756" width="1280" height="44" fill="#0d0a20"/>
  </svg>`;
}

// ---------- original SVG spirits, one silhouette per enemy type ----------
export function enemySvg(art, color) {
  const eye = `<circle cx="-16" cy="-6" r="6" fill="#1b1430"/><circle cx="16" cy="-6" r="6" fill="#1b1430"/>
    <circle cx="-14" cy="-8" r="2" fill="#fff"/><circle cx="18" cy="-8" r="2" fill="#fff"/>`;
  const bodies = {
    ghost: `<path d="M-42 58 L-42 -18 Q-42 -62 0 -62 Q42 -62 42 -18 L42 58 L28 42 L14 58 L0 42 L-14 58 L-28 42 Z" fill="${color}"/>
      <ellipse cx="-30" cy="34" rx="10" ry="6" fill="#ff9db0" opacity="0.7"/><ellipse cx="30" cy="34" rx="10" ry="6" fill="#ff9db0" opacity="0.7"/>
      <ellipse cx="0" cy="18" rx="9" ry="12" fill="#1b1430"/>${eye}`,
    cat: `<path d="M38 44 Q78 30 70 -18 Q66 -40 48 -34 Q62 -6 34 22 Z" fill="${color}"/>
      <ellipse cx="0" cy="34" rx="40" ry="30" fill="${color}"/>
      <polygon points="-34,-26 -40,-62 -12,-40" fill="${color}"/><polygon points="34,-26 40,-62 12,-40" fill="${color}"/>
      <polygon points="-31,-34 -34,-52 -18,-40" fill="#ff9db0"/><polygon points="31,-34 34,-52 18,-40" fill="#ff9db0"/>
      <circle cx="0" cy="-14" r="34" fill="${color}"/>${eye}
      <path d="M-6 8 Q0 13 6 8 M-34 4 L-52 0 M-34 12 L-50 16 M34 4 L52 0 M34 12 L50 16" stroke="#1b1430" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    skull: `<path d="M-38 6 Q-44 -52 0 -56 Q44 -52 38 6 L30 34 L-30 34 Z" fill="${color}"/>
      <rect x="-24" y="34" width="48" height="24" rx="6" fill="${color}"/>
      <circle cx="-16" cy="-4" r="11" fill="#1b1430"/><circle cx="16" cy="-4" r="11" fill="#1b1430"/>
      <circle cx="-16" cy="-4" r="4" fill="#ff5c7a"/><circle cx="16" cy="-4" r="4" fill="#ff5c7a"/>
      <polygon points="0,10 -6,24 6,24" fill="#1b1430"/>
      <path d="M-16 38 L-16 54 M0 38 L0 54 M16 38 L16 54" stroke="#1b1430" stroke-width="4"/>
      <path d="M-44 -34 Q0 -72 44 -34 L36 -22 Q0 -48 -36 -22 Z" fill="#3f7d5c"/>`,
    moth: `<ellipse cx="-44" cy="-8" rx="40" ry="24" fill="${color}" opacity="0.85" transform="rotate(-24 -44 -8)"/>
      <ellipse cx="44" cy="-8" rx="40" ry="24" fill="${color}" opacity="0.85" transform="rotate(24 44 -8)"/>
      <ellipse cx="-36" cy="30" rx="30" ry="17" fill="${color}" opacity="0.6" transform="rotate(20 -36 30)"/>
      <ellipse cx="36" cy="30" rx="30" ry="17" fill="${color}" opacity="0.6" transform="rotate(-20 36 30)"/>
      <circle cx="-48" cy="-16" r="8" fill="#ff7d6b"/><circle cx="48" cy="-16" r="8" fill="#ff7d6b"/>
      <ellipse cx="0" cy="8" rx="17" ry="42" fill="#6b4a2f"/>
      <path d="M-6 -34 Q-26 -58 -40 -56 M6 -34 Q26 -58 40 -56" stroke="#6b4a2f" stroke-width="4" fill="none" stroke-linecap="round"/>${eye}`,
    imp: `<polygon points="-30,-34 -52,-66 -14,-48" fill="#8c2f39"/><polygon points="30,-34 52,-66 14,-48" fill="#8c2f39"/>
      <circle cx="0" cy="-16" r="36" fill="${color}"/>
      <ellipse cx="0" cy="38" rx="34" ry="28" fill="${color}"/>
      <ellipse cx="0" cy="42" rx="20" ry="18" fill="#ffd9a8"/>
      <path d="M-18 8 Q0 24 18 8 L12 18 L4 10 L-4 18 L-12 10 Z" fill="#fff"/>${eye}
      <circle cx="0" cy="62" r="15" fill="#a33b47"/><ellipse cx="0" cy="62" rx="15" ry="5" fill="#ffd166"/>`,
    snake: `<path d="M-46 56 Q46 56 40 30 Q34 6 -24 10 Q-52 12 -40 -14 Q-30 -36 8 -30" stroke="${color}" stroke-width="24" fill="none" stroke-linecap="round"/>
      <path d="M-46 56 Q46 56 40 30" stroke="#00000033" stroke-width="24" fill="none" stroke-linecap="round" stroke-dasharray="6 16"/>
      <ellipse cx="22" cy="-34" rx="24" ry="18" fill="${color}"/>
      <path d="M44 -32 L64 -38 M64 -38 L58 -46 M64 -38 L70 -30" stroke="#ff5c7a" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="16" cy="-40" r="5" fill="#1b1430"/><circle cx="30" cy="-42" r="5" fill="#1b1430"/>
      <path d="M8 -22 Q22 -14 36 -24" stroke="#1b1430" stroke-width="3" fill="none"/>`,
    mask: `<path d="M0 -64 Q46 -58 42 -6 Q38 44 0 62 Q-38 44 -42 -6 Q-46 -58 0 -64Z" fill="${color}"/>
      <path d="M-42 -30 Q0 -52 42 -30 L42 -44 Q0 -68 -42 -44Z" fill="#ffd166"/>
      <path d="M-26 -10 Q-16 -18 -6 -10 Q-16 -2 -26 -10Z" fill="#1b1430"/>
      <path d="M26 -10 Q16 -18 6 -10 Q16 -2 26 -10Z" fill="#1b1430"/>
      <path d="M-22 26 Q0 44 22 26 Q14 40 0 40 Q-14 40 -22 26Z" fill="#1b1430"/>
      <circle cx="-30" cy="14" r="7" fill="#ff5c7a"/><circle cx="30" cy="14" r="7" fill="#ff5c7a"/>`,
    brute: `<ellipse cx="0" cy="22" rx="52" ry="46" fill="${color}"/>
      <circle cx="0" cy="-38" r="28" fill="#d9a066"/>
      <path d="M-28 -52 Q0 -74 28 -52 L28 -42 Q0 -58 -28 -42Z" fill="#333"/>
      <circle cx="-10" cy="-38" r="4" fill="#1b1430"/><circle cx="10" cy="-38" r="4" fill="#1b1430"/>
      <path d="M-12 -22 Q0 -16 12 -22" stroke="#1b1430" stroke-width="4" fill="none"/>
      <circle cx="-52" cy="16" r="30" fill="#2b2b33"/><circle cx="-52" cy="16" r="21" fill="#454552"/>
      <path d="M40 0 L76 -34" stroke="#d9a066" stroke-width="15" stroke-linecap="round"/>
      <rect x="66" y="-58" width="12" height="34" rx="4" fill="#8a5a33" transform="rotate(28 72 -41)"/>`,
    giant: `<path d="M-58 66 L-58 -40 Q0 -78 58 -40 L58 66 L40 66 L40 -26 Q0 -52 -40 -26 L-40 66Z" fill="#2e5e54"/>
      <ellipse cx="0" cy="30" rx="38" ry="40" fill="${color}"/>
      <circle cx="0" cy="-26" r="27" fill="${color}"/>
      <polygon points="-20,-46 -28,-72 -6,-52" fill="#ffd166"/><polygon points="20,-46 28,-72 6,-52" fill="#ffd166"/>${eye}
      <path d="M-14 2 Q0 10 14 2" stroke="#1b1430" stroke-width="4" fill="none"/>
      <path d="M-36 8 L-62 44 M36 8 L62 44" stroke="${color}" stroke-width="17" stroke-linecap="round"/>`,
    king: `<path d="M-46 68 L-30 -6 L30 -6 L46 68Z" fill="#7a1f3d"/>
      <path d="M-46 68 L-30 -6 L0 -6 L0 68Z" fill="#93264a"/>
      <circle cx="0" cy="-30" r="29" fill="#e8b98a"/>
      <path d="M-30 -50 L-22 -78 L-8 -58 L0 -84 L8 -58 L22 -78 L30 -50Z" fill="${color}"/>
      <circle cx="0" cy="-64" r="6" fill="#ff5c7a"/>
      <rect x="-34" y="34" width="68" height="9" fill="#ffd166"/>
      <circle cx="-13" cy="-34" r="4.5" fill="#1b1430"/><circle cx="13" cy="-34" r="4.5" fill="#1b1430"/>
      <path d="M-17 -18 Q0 -6 17 -18 L13 2 Q0 10 -13 2Z" fill="#3a3a44"/>
      <path d="M34 6 L58 -30" stroke="#e8b98a" stroke-width="14" stroke-linecap="round"/>
      <line x1="58" y1="-30" x2="58" y2="-64" stroke="#5a3a1a" stroke-width="5"/>
      <ellipse cx="58" cy="-76" rx="13" ry="17" fill="#ffb35c"/><ellipse cx="58" cy="-76" rx="6" ry="9" fill="#fff3c4"/>`,
  };
  return `<svg class="enemy-art" viewBox="-90 -95 180 175" aria-hidden="true">${bodies[art] || bodies.ghost}</svg>`;
}

// The player: the Lantern Keeper with a glowing pole lantern.
export function keeperSvg() {
  return `<svg class="keeper-art" viewBox="-90 -100 180 185" aria-hidden="true">
    <ellipse cx="0" cy="80" rx="46" ry="8" fill="#000" opacity="0.35"/>
    <path d="M-26 78 L-18 6 L18 6 L26 78Z" fill="#2f6f6a"/>
    <path d="M-18 6 L18 6 L22 52 L-22 52Z" fill="#e8dcc0"/>
    <rect x="-22" y="30" width="44" height="7" fill="#b3543f"/>
    <circle cx="0" cy="-24" r="24" fill="#dcaa7c"/>
    <path d="M-38 -38 Q0 -58 38 -38 L30 -30 Q0 -44 -30 -30Z" fill="#c98f3d"/>
    <rect x="-14" y="-58" width="28" height="16" rx="5" fill="#c98f3d"/>
    <circle cx="-8" cy="-24" r="3.4" fill="#1b1430"/><circle cx="9" cy="-24" r="3.4" fill="#1b1430"/>
    <path d="M-7 -12 Q1 -7 9 -12" stroke="#1b1430" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-20 12 L-44 40" stroke="#dcaa7c" stroke-width="12" stroke-linecap="round"/>
    <path d="M20 12 L46 -18" stroke="#dcaa7c" stroke-width="12" stroke-linecap="round"/>
    <line x1="46" y1="-18" x2="52" y2="-66" stroke="#5a3a1a" stroke-width="5" stroke-linecap="round"/>
    <circle cx="52" cy="-52" r="30" fill="#ffb35c" opacity="0.28" class="lantern-glow"/>
    <ellipse cx="52" cy="-52" rx="15" ry="19" fill="#ffb35c"/>
    <ellipse cx="52" cy="-52" rx="7" ry="11" fill="#fff3c4"/>
    <rect x="42" y="-74" width="20" height="6" rx="2" fill="#7a1f3d"/>
  </svg>`;
}

// ---------- cards ----------
const TYPE_LABEL = { attack: "ATTACK", skill: "SKILL", power: "POWER" };

export function cardHtml(entry, opts = {}) {
  const def = resolveDef(entry);
  const classes = ["card", `type-${def.type}`, `rarity-${def.rarity}`];
  if (opts.small) classes.push("small");
  if (opts.selected) classes.push("selected");
  if (opts.unplayable) classes.push("unplayable");
  if (entry.upgraded) classes.push("upgraded");
  const style = opts.style ? ` style="${opts.style}"` : "";
  const action = opts.action ? ` data-action="${opts.action}" data-i="${opts.index ?? ""}" data-uid="${entry.uid}"` : "";
  return `<div class="${classes.join(" ")}"${style}${action} role="button" aria-label="${esc(def.name)}">
    <div class="card-cost">${def.cost}</div>
    <div class="card-icon">${def.icon}</div>
    <div class="card-name">${esc(def.name)}${entry.upgraded ? "+" : ""}</div>
    <div class="card-type">${TYPE_LABEL[def.type]}${def.retain ? " · RETAIN" : ""}${def.exhaust ? " · EXHAUST" : ""}</div>
    <div class="card-text">${esc(def.text)}</div>
    ${opts.price !== undefined ? `<div class="card-price">🪙 ${opts.price}</div>` : ""}
    ${opts.keyHint ? `<div class="card-key">${opts.keyHint}</div>` : ""}
  </div>`;
}

export function statusChips(entity, isPlayer = false) {
  const chips = [];
  if (entity.strength > 0) chips.push(`<span class="chip buff">💪 STR ${entity.strength}</span>`);
  if (entity.weak > 0) chips.push(`<span class="chip debuff">Weak ${entity.weak}</span>`);
  if (entity.vuln > 0) chips.push(`<span class="chip debuff">Vuln ${entity.vuln}</span>`);
  if (!isPlayer && entity.burn > 0) chips.push(`<span class="chip burn">🔥 Burn ${entity.burn}</span>`);
  if (!isPlayer && entity.poison > 0) chips.push(`<span class="chip poison">☠ Poison ${entity.poison}</span>`);
  return chips.length ? `<div class="chips">${chips.join("")}</div>` : "";
}

export function intentBadge(intent) {
  if (!intent) return "";
  let label = "", cls = intent.kind;
  if (intent.kind === "attack") label = `⚔ ${intent.display}${intent.hits > 1 ? `×${intent.hits}` : ""}`;
  else if (intent.kind === "defend") label = `🛡 ${intent.amount}`;
  else if (intent.kind === "buff") label = `💪 +${intent.strength} STR`;
  else if (intent.kind === "debuff") label = intent.weak ? `↓ Weak ${intent.weak}` : `↓ Vuln ${intent.vuln}`;
  return `<div class="intent intent-${cls}" title="This enemy will do this next turn">${label}</div>`;
}

function hpBar(hp, maxHp, cls = "") {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div>
    <span class="hptext">❤ ${hp} / ${maxHp}</span></div>`;
}

function floatersHtml(combat, target) {
  const list = combat.floaters.filter((f) => f.target === target);
  return list.map((f, i) =>
    `<span class="floater floater-${f.kind}" style="left:${38 + i * 14}%;animation-delay:${i * 0.12}s">${esc(f.text)}</span>`).join("");
}

// ---------- top HUD: HP, gold, floor, relics, potions, deck ----------
export function hudHtml(state) {
  const run = state.run;
  const relics = run.relics.map((id) => {
    const r = relicById(id);
    return `<span class="relic" title="${esc(r.name)} — ${esc(r.text)}">${r.icon}</span>`;
  }).join("");
  const potions = run.potions.map((id, i) => {
    const p = potionById(id);
    return `<button class="potion" data-action="potion" data-i="${i}" title="${esc(p.name)} — ${esc(p.text)}">${p.icon}</button>`;
  }).join("");
  return `<header class="hud">
    <div class="hud-title">🏮 Lantern Stall</div>
    <div class="hud-stat">❤ <b>${run.hp}</b>/${run.maxHp}</div>
    <div class="hud-stat gold">🪙 <b>${run.gold}</b></div>
    <div class="hud-stat">Floor <b>${Math.min(run.floor + 1, 15)}</b>/15</div>
    <div class="hud-relics">${relics || '<span class="hud-dim">no relics yet</span>'}</div>
    <div class="hud-potions">${potions}</div>
    <button class="hud-btn" data-action="deck-view">🂠 Deck ${run.deck.length}</button>
    <button class="hud-btn" data-action="mute">${state.muted ? "🔇" : "🔊"}</button>
  </header>`;
}

// ---------- screens ----------
export function titleHtml(state) {
  return `<div class="screen title-screen">
    <div class="title-keeper">${keeperSvg()}</div>
    <h1 class="game-title">LANTERN STALL</h1>
    <div class="game-subtitle">— Night Market Roguelike —</div>
    <p class="title-blurb">You keep the last lit stall in a haunted night market.
      Build a deck of spices, skewers and lantern-light, choose your path through
      15 floors of spirits, and face <b>The Gatekeeper</b> at the market gate.</p>
    <div class="howto">
      <div>🃏 <b>Combat:</b> 3 Energy, draw 5. Click a card, then click an enemy. Watch the numbered intent above each spirit!</div>
      <div>🔥 <b>Synergy:</b> stack Burn &amp; Poison, chain cheap cards, grow Strength. Block stops damage.</div>
      <div>🗺 <b>The route:</b> battles, elites, rests, shops and risky events — every floor is a choice.</div>
      <div>⌨ <b>Keys:</b> 1–9 play cards · E / Enter end turn · Esc cancel</div>
    </div>
    <button class="big-btn" data-action="start-run">▶ START RUN</button>
    <div class="seed-note">Seed ${esc(state.seedLabel)} — add ?seed=123 for a repeatable market</div>
  </div>`;
}

export function combatHtml(state) {
  const { run, combat } = state;
  const enemies = combat.enemies.map((enemy, i) => {
    if (enemy.dead) return `<div class="enemy dead">${enemySvg(enemy.art, enemy.color)}<div class="enemy-name">Banished</div></div>`;
    const targeted = state.selectedTarget === i;
    return `<div class="enemy ${targeted ? "targeted" : ""} ${enemy.tier === "boss" ? "boss" : ""}" data-action="enemy" data-i="${i}">
      ${intentBadge(enemy.intent)}
      <div class="enemy-body bob" style="animation-delay:${i * 0.4}s">${enemySvg(enemy.art, enemy.color)}${floatersHtml(combat, enemy)}</div>
      <div class="enemy-name">${esc(enemy.name)}${enemy.tier === "boss" && enemy.phase === 2 ? " — ENRAGED" : ""}</div>
      ${hpBar(enemy.hp, enemy.maxHp, "enemy-hp")}
      <div class="block-row">${enemy.block > 0 ? `<span class="block-badge">🛡 ${enemy.block}</span>` : ""}${statusChips(enemy)}</div>
    </div>`;
  }).join("");

  const hand = combat.hand.map((entry, i) => {
    const def = resolveDef(entry);
    const mid = (combat.hand.length - 1) / 2;
    const rot = (i - mid) * 3.2;
    const lift = Math.abs(i - mid) * 7;
    return cardHtml(entry, {
      action: "card", index: i, keyHint: i + 1,
      selected: state.selectedHand === i,
      unplayable: def.cost > combat.energy,
      style: `transform:rotate(${rot}deg) translateY(${lift - 4}px);z-index:${i + 1}`,
    });
  }).join("");

  const hint = state.selectedHand !== null && state.selectedHand !== undefined
    ? "🎯 Now click an enemy to strike! (Esc to cancel)"
    : combat.log[combat.log.length - 1] || "";

  return `<div class="screen combat-screen">
    ${hudHtml(state)}
    <div class="battlefield">
      <div class="player-zone">
        <div class="player-body">${keeperSvg()}${floatersHtml(combat, "player")}</div>
        <div class="enemy-name">Lantern Keeper</div>
        ${hpBar(run.hp, run.maxHp, "player-hp")}
        <div class="block-row">${combat.playerBlock > 0 ? `<span class="block-badge">🛡 ${combat.playerBlock} Block</span>` : ""}${statusChips(combat, true)}</div>
      </div>
      <div class="enemies">${enemies}</div>
    </div>
    <div class="combat-hint">${esc(hint)}</div>
    <div class="combat-bottom">
      <button class="pile-btn" data-action="pile" data-pile="draw">🂠<span>${combat.drawPile.length}</span><small>Draw</small></button>
      <div class="energy-orb" title="Energy"><b>${combat.energy}</b><small>/${combat.maxEnergy} ⚡</small></div>
      <div class="hand">${hand || '<div class="hand-empty">No cards in hand — End Turn!</div>'}</div>
      <button class="pile-btn" data-action="pile" data-pile="discard">♻<span>${combat.discardPile.length}</span><small>Discard</small></button>
      <button class="end-turn-btn" data-action="end-turn">END<br>TURN ▶</button>
    </div>
    <div class="turn-note">Turn ${combat.turn} · Exhausted: ${combat.exhaustPile.length}</div>
  </div>`;
}

export function mapHtml(state) {
  const { run } = state;
  const available = new Set(state.availableNodes);
  let lines = "";
  for (const node of run.map.nodes) {
    for (const targetId of node.edges) {
      const t = run.map.nodes.find((n) => n.id === targetId);
      const lit = node.visited || (run.currentNodeId === node.id);
      lines += `<line x1="${node.x * 100}" y1="${100 - node.y * 100}" x2="${t.x * 100}" y2="${100 - t.y * 100}"
        class="map-line ${lit ? "lit" : ""}" vector-effect="non-scaling-stroke"/>`;
    }
  }
  const nodes = run.map.nodes.map((node) => {
    const meta = NODE_META[node.type];
    const isAvail = available.has(node.id);
    const isCurrent = run.currentNodeId === node.id;
    const cls = ["map-node", `node-${node.type}`, isAvail ? "available" : "", node.visited ? "visited" : "", isCurrent ? "current" : ""].join(" ");
    return `<button class="${cls}" style="left:calc(4% + ${node.x * 92}%);bottom:calc(5% + ${node.y * 90}%);--node-color:${meta.color}"
      ${isAvail ? `data-action="node" data-id="${node.id}"` : "disabled"}
      title="Floor ${node.floor + 1}: ${meta.label}">${meta.icon}${isCurrent ? '<span class="you-are-here">YOU</span>' : ""}</button>`;
  }).join("");
  const legend = Object.values(NODE_META).map((m) =>
    `<div class="legend-row"><span class="legend-icon" style="--node-color:${m.color}">${m.icon}</span> ${m.label}</div>`).join("");
  return `<div class="screen map-screen">
    ${hudHtml(state)}
    <div class="map-wrap">
      <div class="map-area">
        <svg class="map-lines" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>
        ${nodes}
        <div class="map-gate">⛩ MARKET GATE — The Gatekeeper waits</div>
        <div class="map-entrance">🏮 Market entrance</div>
      </div>
      <aside class="map-side">
        <h2>Choose your path</h2>
        <p>Glowing stalls are open to you. Climb 15 floors to the gate — elites guard relics, rests mend or sharpen your deck.</p>
        ${legend}
        <div class="map-tip">💡 Rest before the boss. Shops remove weak cards. Events are a gamble.</div>
      </aside>
    </div>
  </div>`;
}

export function rewardHtml(state) {
  const r = state.reward;
  const cards = r.choices.map((def, i) =>
    cardHtml({ uid: -i - 1, cardId: def.id, upgraded: false }, { action: "reward-card", index: i })).join("");
  const extras = [
    r.relic ? `<div class="reward-extra">${relicById(r.relic).icon} Relic gained: <b>${esc(relicById(r.relic).name)}</b> — ${esc(relicById(r.relic).text)}</div>` : "",
    r.potion ? `<div class="reward-extra">${potionById(r.potion).icon} Potion gained: <b>${esc(potionById(r.potion).name)}</b></div>` : "",
  ].join("");
  return `<div class="screen panel-screen">
    ${hudHtml(state)}
    <div class="panel reward-panel">
      <h2>🎉 Stall Saved! +${r.gold} 🪙 Gold</h2>
      ${extras}
      <p class="panel-sub">Choose 1 card to add to your deck:</p>
      <div class="choice-row">${cards}</div>
      <button class="skip-btn" data-action="reward-skip">Skip — take no card</button>
    </div>
  </div>`;
}

export function shopHtml(state) {
  const shop = state.shop;
  const run = state.run;
  const cards = shop.cards.map((item, i) => item.sold
    ? `<div class="card small sold">SOLD</div>`
    : cardHtml({ uid: -100 - i, cardId: item.cardId, upgraded: false },
        { small: true, action: "shop-card", index: i, price: item.price })).join("");
  const relic = shop.relic
    ? `<button class="shop-item" data-action="shop-relic" ${shop.relic.sold ? "disabled" : ""}>
        <span class="shop-icon">${relicById(shop.relic.id).icon}</span>
        <b>${esc(relicById(shop.relic.id).name)}</b><small>${esc(relicById(shop.relic.id).text)}</small>
        <span class="card-price">🪙 ${shop.relic.sold ? "SOLD" : shop.relic.price}</span></button>` : "";
  const potion = shop.potion
    ? `<button class="shop-item" data-action="shop-potion" ${shop.potion.sold ? "disabled" : ""}>
        <span class="shop-icon">${potionById(shop.potion.id).icon}</span>
        <b>${esc(potionById(shop.potion.id).name)}</b><small>${esc(potionById(shop.potion.id).text)}</small>
        <span class="card-price">🪙 ${shop.potion.sold ? "SOLD" : shop.potion.price}</span></button>` : "";
  return `<div class="screen panel-screen">
    ${hudHtml(state)}
    <div class="panel shop-panel">
      <h2>🛒 Auntie Mei's Supply Stall</h2>
      <p class="panel-sub">“Fresh cards, keeper! You have <b>🪙 ${run.gold}</b>.”</p>
      <div class="choice-row">${cards}</div>
      <div class="shop-row">
        ${relic}${potion}
        <button class="shop-item" data-action="shop-remove" ${shop.removed ? "disabled" : ""}>
          <span class="shop-icon">✂</span><b>Remove a Card</b>
          <small>Thin your deck: remove 1 card forever.</small>
          <span class="card-price">🪙 ${shop.removed ? "DONE" : shop.removePrice}</span></button>
      </div>
      ${state.message ? `<div class="panel-message">${esc(state.message)}</div>` : ""}
      <button class="big-btn small-btn" data-action="leave-node">Leave the stall ▶</button>
    </div>
  </div>`;
}

export function restHtml(state) {
  const heal = Math.floor(state.run.maxHp * 0.35);
  return `<div class="screen panel-screen">
    ${hudHtml(state)}
    <div class="panel">
      <h2>🏮 A Quiet Lantern Nook</h2>
      <p class="panel-sub">Steam curls from a teapot. The market hums, far below. Rest a while, keeper.</p>
      <div class="rest-row">
        <button class="rest-option" data-action="rest-heal"><span>🍵</span><b>Rest &amp; Heal</b><small>Recover ${heal} HP (35% of max)</small></button>
        <button class="rest-option" data-action="rest-upgrade"><span>🔨</span><b>Sharpen a Card</b><small>Upgrade 1 card in your deck forever</small></button>
      </div>
    </div>
  </div>`;
}

export function eventHtml(state) {
  const ev = state.event;
  const choices = ev.choices.map((c, i) =>
    `<button class="event-choice" data-action="event-choice" data-i="${i}">${esc(c.label)}</button>`).join("");
  return `<div class="screen panel-screen">
    ${hudHtml(state)}
    <div class="panel event-panel">
      <h2>❓ ${esc(ev.title)}</h2>
      <p class="event-text">${esc(ev.text)}</p>
      ${state.message ? `<div class="panel-message">${esc(state.message)}</div>` : ""}
      ${state.eventDone ? `<button class="big-btn small-btn" data-action="leave-node">Walk on ▶</button>`
        : `<div class="event-choices">${choices}</div>`}
    </div>
  </div>`;
}

export function deckPickHtml(state) {
  const title = state.pickMode === "upgrade" ? "🔨 Choose a card to upgrade"
    : state.pickMode === "remove" ? "✂ Choose a card to remove" : "🂠 Your Deck";
  const cards = state.run.deck.map((entry) => {
    const actionable = state.pickMode && !(state.pickMode === "upgrade" && entry.upgraded);
    return cardHtml(entry, { small: true, action: actionable ? "pick-card" : null });
  }).join("");
  return `<div class="modal-overlay"><div class="modal">
    <h2>${title} <span class="hud-dim">(${state.run.deck.length} cards)</span></h2>
    <div class="deck-grid">${cards}</div>
    <button class="skip-btn" data-action="close-modal">${state.pickMode ? "Cancel" : "Close"}</button>
  </div></div>`;
}

export function pileHtml(state) {
  const pile = state.pileView;
  const entries = pile === "draw" ? state.combat.drawPile : state.combat.discardPile;
  const sorted = entries.slice().sort((a, b) => resolveDef(a).name.localeCompare(resolveDef(b).name));
  const cards = sorted.map((entry) => cardHtml(entry, { small: true })).join("");
  return `<div class="modal-overlay"><div class="modal">
    <h2>${pile === "draw" ? "🂠 Draw Pile" : "♻ Discard Pile"} <span class="hud-dim">(${entries.length} cards${pile === "draw" ? ", order hidden" : ""})</span></h2>
    <div class="deck-grid">${cards || '<p class="panel-sub">Empty.</p>'}</div>
    <button class="skip-btn" data-action="close-modal">Close</button>
  </div></div>`;
}

export function endHtml(state) {
  const run = state.run;
  const won = state.screen === "victory";
  const score = run.score;
  return `<div class="screen end-screen">
    <div class="end-art">${won ? keeperSvg() : enemySvg("king", "#ffd166")}</div>
    <h1 class="end-title ${won ? "won" : "lost"}">${won ? "🌅 DAWN BREAKS — YOU WIN!" : "🌑 THE LANTERNS GO DARK…"}</h1>
    <p class="title-blurb">${won
      ? "The Gatekeeper bows and opens the market gate. Your stall stands lit as the sun rises over the kampung."
      : `Your lantern guttered out on floor ${run.floor + 1}. The night market keeps its secrets… this time.`}</p>
    <div class="score-box">
      <div>🏮 Floors climbed <b>${score.floors}</b></div>
      <div>👻 Spirits banished <b>${score.kills}</b></div>
      <div>🪙 Gold gathered <b>${score.gold}</b></div>
      <div>🃏 Deck size <b>${run.deck.length}</b> · Relics <b>${run.relics.length}</b></div>
      <div class="score-total">SCORE <b>${score.total}</b></div>
    </div>
    <button class="big-btn" data-action="restart">↻ NEW RUN</button>
  </div>`;
}

export function renderApp(state) {
  let body = "";
  if (state.screen === "title") body = titleHtml(state);
  else if (state.screen === "combat") body = combatHtml(state);
  else if (state.screen === "map") body = mapHtml(state);
  else if (state.screen === "reward") body = rewardHtml(state);
  else if (state.screen === "shop") body = shopHtml(state);
  else if (state.screen === "rest") body = restHtml(state);
  else if (state.screen === "event") body = eventHtml(state);
  else if (state.screen === "victory" || state.screen === "defeat") body = endHtml(state);
  let modal = "";
  if (state.pileView) modal = pileHtml(state);
  else if (state.deckView || state.pickMode) modal = deckPickHtml(state);
  return backdropHtml() + body + modal;
}
