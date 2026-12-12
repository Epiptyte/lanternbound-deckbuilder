// render.js — every screen as flat, legible panels: the cover, the map of
// rooms, combat with telegraphed intents, the 1-of-3 draft, rest, shop and
// the run's end. Cards, energy, deck and intents stay readable at a glance.

import { effectiveCard, RELIC_LIBRARY } from "./cards.js";
import { intentLabel } from "./enemies.js";
import { ROOM_META, availableRooms } from "./map.js";

const esc = (text) => String(text).replace(/[&<>"]/g,
  (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

export function heroArt(size = 190) {
  return `<svg class="hero-art" width="${size}" height="${size}" viewBox="0 0 200 200" aria-hidden="true">
    <ellipse cx="100" cy="182" rx="58" ry="10" fill="rgba(0,0,0,.35)"/>
    <path d="M100 22 L142 84 L152 178 L48 178 L58 84 Z" fill="#14532d"/>
    <path d="M100 22 L142 84 L152 178 L100 178 Z" fill="#166534"/>
    <circle cx="100" cy="66" r="27" fill="#f2c894"/>
    <path d="M70 66 a30 30 0 0 1 60 0 l6 -22 a36 36 0 0 0 -72 0 Z" fill="#0b3d24"/>
    <circle cx="90" cy="68" r="3.4" fill="#1c1917"/><circle cx="110" cy="68" r="3.4" fill="#1c1917"/>
    <path d="M91 80 q9 7 18 0" stroke="#1c1917" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M138 104 q26 6 30 30" stroke="#f2c894" stroke-width="11" fill="none" stroke-linecap="round"/>
    <circle cx="170" cy="146" r="21" fill="#fbbf24" opacity=".28"/>
    <rect x="158" y="128" width="24" height="34" rx="5" fill="#78350f"/>
    <rect x="163" y="134" width="14" height="22" rx="3" fill="#fde68a"/>
    <path d="M170 138 q6 8 0 14 q-6 -6 0 -14" fill="#f59e0b"/>
    <rect x="60" y="118" width="34" height="44" rx="4" fill="#fef3c7" transform="rotate(-8 77 140)"/>
    <path d="M66 130 h22 M66 140 h22 M66 150 h14" stroke="#b45309" stroke-width="3" transform="rotate(-8 77 140)"/>
  </svg>`;
}

export function enemyArt(enemy, size = 190) {
  const c = enemy.color;
  const eyes = `<circle cx="84" cy="88" r="6" fill="#fff7ed"/><circle cx="116" cy="88" r="6" fill="#fff7ed"/>
    <circle cx="84" cy="89" r="2.8" fill="#1c1917"/><circle cx="116" cy="89" r="2.8" fill="#1c1917"/>`;
  const shapes = {
    wraith: `<path d="M100 18 q52 22 48 84 l-14 -18 -12 22 -12 -20 -12 20 -12 -22 -14 18 q-4 -62 28 -84Z" fill="${c}"/>
      <path d="M100 18 q52 22 48 84 l-14 -18 -12 22 -12 -20 V18Z" fill="rgba(255,255,255,.14)"/>${eyes}
      <ellipse cx="100" cy="118" rx="10" ry="14" fill="#1c1917"/>`,
    moth: `<ellipse cx="48" cy="86" rx="46" ry="30" fill="${c}" opacity=".75" transform="rotate(-24 48 86)"/>
      <ellipse cx="152" cy="86" rx="46" ry="30" fill="${c}" opacity=".75" transform="rotate(24 152 86)"/>
      <ellipse cx="100" cy="108" rx="30" ry="52" fill="${c}"/>${eyes}
      <path d="M88 52 q-16 -26 -34 -30 M112 52 q16 -26 34 -30" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    golem: `<rect x="52" y="52" width="96" height="104" rx="26" fill="${c}"/>
      <rect x="52" y="52" width="48" height="104" rx="26" fill="rgba(255,255,255,.13)"/>
      <path d="M100 22 q14 22 0 34 q-14 -12 0 -34" fill="#f59e0b"/>${eyes}
      <path d="M78 128 h44" stroke="#1c1917" stroke-width="6" stroke-linecap="round"/>
      <circle cx="70" cy="112" r="7" fill="rgba(0,0,0,.2)"/><circle cx="132" cy="140" r="9" fill="rgba(0,0,0,.2)"/>`,
    eel: `<path d="M30 150 q30 -90 84 -96 q52 -6 56 34 q3 34 -34 38 q-30 3 -34 -22" stroke="${c}" stroke-width="34" fill="none" stroke-linecap="round"/>
      <circle cx="150" cy="72" r="7" fill="#fff7ed"/><circle cx="151" cy="73" r="3.2" fill="#1c1917"/>
      <path d="M160 92 q12 4 20 -4" stroke="#134e4a" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    bell: `<path d="M100 26 q44 10 48 62 l8 40 H44 l8 -40 q4 -52 48 -62Z" fill="${c}"/>
      <rect x="88" y="12" width="24" height="20" rx="6" fill="#78350f"/>${eyes}
      <circle cx="100" cy="146" r="15" fill="#fbbf24"/>`,
    abbot: `<path d="M100 16 L146 76 L156 176 H44 L54 76Z" fill="${c}"/>
      <circle cx="100" cy="64" r="26" fill="#f2c894"/>${eyes}
      <path d="M72 44 a30 30 0 0 1 56 0 l4 -18 a34 34 0 0 0 -64 0Z" fill="#450a0a"/>
      <path d="M100 104 q16 22 0 40 q-16 -18 0 -40" fill="#f59e0b"/>`,
    keeper: `<path d="M100 8 q64 26 58 96 l-16 -20 -14 26 -14 -24 -14 24 -14 -26 -16 20 q-6 -70 30 -96Z" fill="${c}"/>
      <path d="M34 150 q-24 10 -30 34 M166 150 q24 10 30 34" stroke="${c}" stroke-width="15" fill="none" stroke-linecap="round"/>
      ${eyes}<path d="M78 126 q22 14 44 0" stroke="#fff7ed" stroke-width="5" fill="none" stroke-linecap="round"/>
      <rect x="82" y="140" width="36" height="26" rx="3" fill="#fef3c7"/>
      <path d="M88 149 h24 M88 157 h16" stroke="#9d174d" stroke-width="3"/>`,
  };
  return `<svg class="enemy-art" width="${size}" height="${size}" viewBox="0 0 200 200" aria-hidden="true">
    <ellipse cx="100" cy="184" rx="56" ry="9" fill="rgba(0,0,0,.35)"/>${shapes[enemy.shape] || shapes.wraith}</svg>`;
}

export function cardHtml(instance, opts = {}) {
  const card = effectiveCard(instance);
  const classes = ["card", `card-${card.type}`, `rarity-${card.rarity}`];
  if (opts.unaffordable) classes.push("card-dim");
  if (opts.big) classes.push("card-big");
  const key = opts.keyHint ? `<span class="card-key">${opts.keyHint}</span>` : "";
  const price = opts.price !== undefined
    ? `<span class="card-price">🪙 ${opts.price}</span>` : "";
  return `<button class="${classes.join(" ")}" data-action="${opts.action || "play-card"}"
      data-index="${opts.index ?? ""}" data-uid="${instance.uid}" ${opts.disabled ? "disabled" : ""}
      title="${esc(card.displayName)} — ${esc(card.text)}">
    <span class="card-cost">${card.cost}</span>${key}
    <span class="card-name">${esc(card.displayName)}</span>
    <span class="card-icon">${card.icon}</span>
    <span class="card-type">${card.type.toUpperCase()} · ${card.rarity}</span>
    <span class="card-text">${esc(card.text)}</span>${price}
  </button>`;
}

function statusChips(fighter) {
  const chips = [];
  if (fighter.block > 0) chips.push(`<span class="chip chip-block">🛡 Block ${fighter.block}</span>`);
  if (fighter.strength > 0) chips.push(`<span class="chip chip-str">⬆ Strength ${fighter.strength}</span>`);
  if (fighter.vulnerable > 0) chips.push(`<span class="chip chip-vuln">✦ Vulnerable ${fighter.vulnerable}</span>`);
  if (fighter.weak > 0) chips.push(`<span class="chip chip-weak">🌫 Weak ${fighter.weak}</span>`);
  if (fighter.poison > 0) chips.push(`<span class="chip chip-poison">☠ Poison ${fighter.poison}</span>`);
  return chips.length ? `<div class="chips">${chips.join("")}</div>` : "";
}

function hpBar(hp, maxHp, label) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar"><div class="hpbar-fill" style="width:${pct}%"></div>
    <span>${label} ${Math.max(0, hp)} / ${maxHp}</span></div>`;
}

export function hudHtml(state) {
  const relics = state.relics.length
    ? state.relics.map((id) =>
      `<span class="relic" title="${esc(RELIC_LIBRARY[id].name)}: ${esc(RELIC_LIBRARY[id].text)}">${RELIC_LIBRARY[id].icon}</span>`).join("")
    : `<span class="relic-none">no relics yet</span>`;
  return `<header class="hud">
    <span class="hud-brand">🏮 LANTERNBOUND</span>
    <span class="hud-chip hud-hp">❤ ${Math.max(0, state.hero.hp)} / ${state.hero.maxHp}</span>
    <span class="hud-chip hud-gold">🪙 ${state.gold} gold</span>
    <span class="hud-chip">🂠 Deck ${state.deck.length} cards</span>
    <span class="hud-chip">Floor ${Math.min(8, state.floor + 1)} / 8</span>
    <span class="hud-relics">${relics}</span>
    <span class="hud-chip hud-seed">seed ${state.seed}</span>
  </header>`;
}

function mapSvg(state, width, height, interactive) {
  const rows = state.map.rows;
  const open = new Set(interactive ? availableRooms(state.map, state.currentRoomId) : []);
  const pos = (node) => ({
    x: ((node.col + 0.5) / node.cols) * width,
    // Leave headroom for the boss label and footroom for floor-1 labels.
    y: 34 + (1 - (node.row + 0.5) / rows.length) * (height - 78),
  });
  let edges = "";
  for (const row of rows) for (const node of row) {
    for (const childId of node.children) {
      const a = pos(node); const b = pos(state.map.byId[childId]);
      const lit = node.visited && state.map.byId[childId].visited;
      edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
        class="map-edge${lit ? " map-edge-lit" : ""}"/>`;
    }
  }
  let nodes = "";
  for (const row of rows) for (const node of row) {
    const p = pos(node);
    const meta = ROOM_META[node.type];
    const isOpen = open.has(node.id);
    const isHere = state.currentRoomId === node.id;
    const cls = ["map-node", `room-${node.type}`,
      node.visited ? "node-visited" : "", isOpen ? "node-open" : "",
      isHere ? "node-here" : ""].join(" ");
    const label = node.type === "boss" ? "BOSS" : meta.label;
    nodes += `<g class="${cls}" ${isOpen ? `data-action="enter-room" data-room="${node.id}"` : ""}>
      <circle cx="${p.x}" cy="${p.y}" r="${node.type === "boss" ? 25 : 18}"/>
      <text x="${p.x}" y="${p.y + 6}" class="node-icon">${meta.icon}</text>
      <text x="${p.x}" y="${p.y + (node.type === "boss" ? 40 : 31)}" class="node-label">${label}</text>
    </g>`;
  }
  return `<svg class="map-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${edges}${nodes}</svg>`;
}

export function coverScreen(state) {
  const showcaseHand = [state.deck[0], state.deck[4], state.deck[8],
    state.deck[9], state.deck[1]].filter(Boolean);
  const hand = showcaseHand
    .map((card, i) => cardHtml(card, { action: "noop", keyHint: i + 1 })).join("");
  return `${hudHtml(state)}
  <section class="cover">
    <div class="cover-left">
      <p class="cover-kicker">A ROGUELIKE DECKBUILDER · ONE LANTERN · EIGHT FLOORS</p>
      <h1 class="cover-title">LANTERN<br>BOUND</h1>
      <p class="cover-sub">The archive drowned. Its last dry page waits in the
        Flooded Vault. Build a deck room by room, read every enemy's intent,
        and spend your Energy like candlelight.</p>
      <button class="btn btn-hero" data-action="begin-run">▶ &nbsp;Begin the run</button>
      <p class="cover-keys">Mouse or <b>1–5</b> play · <b>E</b> end turn ·
        <b>←→</b> target · <b>R</b> new run · <b>M</b> mute</p>
      <div class="cover-hero">${heroArt(142)}</div>
    </div>
    <div class="cover-map panel">
      <h2>🗺 Map of rooms — the Vault ends the run</h2>
      ${mapSvg(state, 470, 338, false)}
      <p class="map-legend">⚔ Battle &nbsp; 👑 Elite = relic &nbsp; 🕯 Rest &nbsp; 🪙 Shop &nbsp; 🌊 Boss</p>
    </div>
  </section>
  <footer class="handbar">
    <div class="pile"><span class="pile-count">${state.deck.length}</span><small>DECK</small></div>
    <div class="energy-orb"><span>3</span><small>ENERGY</small></div>
    <div class="hand">${hand}</div>
    <div class="pile pile-discard"><span class="pile-count">0</span><small>DISCARD</small></div>
  </footer>`;
}

export function mapScreen(state) {
  const deckList = [...state.deck]
    .sort((a, b) => effectiveCard(a).displayName.localeCompare(effectiveCard(b).displayName))
    .map((card) => {
      const c = effectiveCard(card);
      return `<li><span class="mini-cost">${c.cost}</span> ${c.icon} ${esc(c.displayName)}
        <em>${c.type}</em></li>`;
    }).join("");
  return `${hudHtml(state)}
  <section class="map-screen">
    <div class="panel map-panel">
      <h2>🗺 Choose your next room</h2>
      ${mapSvg(state, 630, 478, true)}
    </div>
    <aside class="panel side-panel">
      <h3>Your deck (${state.deck.length})</h3>
      <ul class="deck-list">${deckList}</ul>
      <h3>How a run works</h3>
      <p>Win a battle, draft <b>1 of 3</b> cards. Elites drop relics.
        Rests heal or upgrade. The <b>🌊 Boss</b> room ends the run —
        reach it with a deck worth the climb.</p>
      <p class="log-line">${esc(state.log)}</p>
    </aside>
  </section>`;
}

export function combatScreen(state) {
  const combat = state.combat;
  const enemies = combat.enemies.map((enemy) => {
    const dead = enemy.hp <= 0;
    const targeted = combat.targetUid === enemy.uid && !dead;
    return `<div class="enemy ${dead ? "enemy-dead" : ""} ${targeted ? "enemy-target" : ""}"
        data-action="target-enemy" data-uid="${enemy.uid}" title="${esc(enemy.blurb)}">
      <div class="intent ${enemy.boss ? "intent-boss" : ""}">${dead ? "✕ SLAIN" : intentLabel(enemy)}</div>
      ${enemyArt(enemy, enemy.boss ? 230 : 196)}
      <div class="enemy-name">${enemy.elite ? "👑 " : ""}${esc(enemy.name)}</div>
      ${hpBar(enemy.hp, enemy.maxHp, "❤")}
      ${statusChips(enemy)}
    </div>`;
  }).join("");
  const hand = combat.hand.map((card, i) => cardHtml(card, {
    index: i, keyHint: i + 1,
    unaffordable: effectiveCard(card).cost > combat.energy,
  })).join("");
  return `${hudHtml(state)}
  <section class="arena ${combat.roomType === "boss" ? "arena-boss" : ""}">
    <div class="fighter hero-fighter">
      <div class="intent intent-hero">🕯 TURN ${combat.turn}</div>
      ${heroArt(196)}
      <div class="enemy-name">Wren, Lantern Keeper</div>
      ${hpBar(state.hero.hp, state.hero.maxHp, "❤")}
      ${statusChips(state.hero)}
    </div>
    <div class="vs-badge">VS</div>
    <div class="enemies">${enemies}</div>
  </section>
  <p class="log-line log-combat">${esc(state.log)}</p>
  <footer class="handbar">
    <div class="pile"><span class="pile-count">${combat.drawPile.length}</span><small>DRAW PILE</small></div>
    <div class="energy-orb"><span>${combat.energy}</span><small>ENERGY</small></div>
    <div class="hand">${hand || `<p class="empty-hand">Hand empty — end the turn.</p>`}</div>
    <div class="pile pile-discard"><span class="pile-count">${combat.discardPile.length}</span><small>DISCARD</small></div>
    <button class="btn btn-endturn" data-action="end-turn">END TURN ⏭<small>key E</small></button>
  </footer>`;
}

export function draftScreen(state) {
  const reward = state.reward;
  const choices = reward.choices.map((instance, i) =>
    cardHtml(instance, { action: "draft-card", index: i, big: true })).join("");
  const relic = reward.relicId
    ? `<p class="reward-relic">${RELIC_LIBRARY[reward.relicId].icon}
       Relic gained: <b>${esc(RELIC_LIBRARY[reward.relicId].name)}</b> —
       ${esc(RELIC_LIBRARY[reward.relicId].text)}</p>` : "";
  return `${hudHtml(state)}
  <section class="draft">
    <h2 class="draft-title">🏆 Victory — draft 1 of 3 cards</h2>
    <p class="draft-sub">+${reward.gold} gold &nbsp;·&nbsp; your deck grows from
      ${state.deck.length} to ${state.deck.length + 1} cards. Choose the card
      your next rooms need, not the shiniest one.</p>
    ${relic}
    <div class="draft-choices">${choices}</div>
    <button class="btn" data-action="draft-skip">Skip — keep the deck lean</button>
  </section>`;
}

export function restScreen(state) {
  const upgradable = state.deck.filter((card) => !card.upgraded);
  const options = upgradable.slice(0, 6).map((card) =>
    cardHtml(card, { action: "rest-upgrade", big: false })).join("");
  const heal = Math.round(state.hero.maxHp * 0.3);
  return `${hudHtml(state)}
  <section class="draft">
    <h2 class="draft-title">🕯 A dry alcove — rest</h2>
    <p class="draft-sub">Heal <b>${heal} HP</b>, or upgrade one card forever.
      The water is patient. You should not be.</p>
    <button class="btn btn-hero" data-action="rest-heal">❤ Heal ${heal} HP
      (${Math.max(0, state.hero.hp)} → ${Math.min(state.hero.maxHp, state.hero.hp + heal)})</button>
    <h3 class="rest-or">— or upgrade a card —</h3>
    <div class="draft-choices rest-choices">${options}</div>
  </section>`;
}

export function shopScreen(state) {
  const stock = state.shop.stock.map((item, i) =>
    cardHtml(item.card, {
      action: "shop-buy", index: i, big: true, price: item.price,
      unaffordable: state.gold < item.price, disabled: item.sold,
    })).join("");
  const relic = state.shop.relicId && !state.shop.relicSold
    ? `<button class="btn btn-relic" data-action="shop-relic"
        ${state.gold < state.shop.relicPrice ? "disabled" : ""}>
        ${RELIC_LIBRARY[state.shop.relicId].icon}
        ${esc(RELIC_LIBRARY[state.shop.relicId].name)} — ${esc(RELIC_LIBRARY[state.shop.relicId].text)}
        <b>🪙 ${state.shop.relicPrice}</b></button>` : "";
  return `${hudHtml(state)}
  <section class="draft">
    <h2 class="draft-title">🪙 The Tollkeeper's shop</h2>
    <p class="draft-sub">You carry <b>🪙 ${state.gold} gold</b>. Cards join your
      deck at once; the road above does not wait.</p>
    <div class="draft-choices">${stock}</div>
    ${relic}
    <button class="btn" data-action="leave-room">Leave the shop →</button>
  </section>`;
}

export function endScreen(state) {
  const won = state.screen === "victory";
  return `${hudHtml(state)}
  <section class="draft end-screen">
    <div class="end-art">${won ? heroArt(210) : enemyArt(state.combat.enemies[0], 210)}</div>
    <h2 class="draft-title">${won
      ? "🌅 The last dry page is yours"
      : "🌊 The lantern goes out"}</h2>
    <p class="draft-sub">${won
      ? "Wren climbs out of the Flooded Vault with the page held high. The archive can drown without it."
      : "The archive keeps another keeper. The deck you built is already a better map for next time."}</p>
    <div class="end-stats">
      <span>🂠 Deck <b>${state.deck.length}</b> cards</span>
      <span>🏮 Relics <b>${state.relics.length}</b></span>
      <span>⚔ Battles won <b>${state.stats.battlesWon}</b></span>
      <span>🪙 Gold <b>${state.gold}</b></span>
      <span>❤ HP left <b>${Math.max(0, state.hero.hp)}</b></span>
    </div>
    <button class="btn btn-hero" data-action="new-run">↻ &nbsp;New run (key R)</button>
  </section>`;
}
