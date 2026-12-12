// main.js — run state and input. One run: cover → map of rooms → battles
// with telegraphed intents → draft 1 of 3 → elites, rests and shops →
// the Flooded Vault boss, which ends the run either way. Keyboard and
// mouse both play: click cards and enemies, or use 1-5 / E / arrows / R.

import {
  STARTER_DECK, makeCardInstance, effectiveCard, rollDraftChoices,
  rollRelic, RELIC_LIBRARY,
} from "./cards.js";
import { pickEncounter, spawnEnemy } from "./enemies.js";
import { generateRunMap, mulberry32 } from "./map.js";
import { startCombat, playCard, endPlayerTurn, livingEnemies } from "./combat.js";
import {
  coverScreen, mapScreen, combatScreen, draftScreen, restScreen,
  shopScreen, endScreen,
} from "./render.js";
import { sfx, toggleMute } from "./audio.js";

const screenEl = document.getElementById("screen");
let state = null;

function newRun(seed) {
  const rng = mulberry32(seed);
  state = {
    seed, rng, screen: "cover",
    hero: { hp: 84, maxHp: 84, block: 0, strength: 0, weak: 0, vulnerable: 0, poison: 0 },
    gold: 99,
    deck: STARTER_DECK.map((id) => makeCardInstance(id)),
    relics: [], map: generateRunMap(rng),
    currentRoomId: null, floor: 0, combat: null, reward: null, shop: null,
    stats: { battlesWon: 0 }, log: "Choose a lit room to begin the climb.",
    lastPlayedType: null,
  };
  return state;
}

function render() {
  const screens = {
    cover: coverScreen, map: mapScreen, combat: combatScreen,
    draft: draftScreen, rest: restScreen, shop: shopScreen,
    victory: endScreen, defeat: endScreen,
  };
  screenEl.innerHTML = screens[state.screen](state);
  fitStageToWindow();
}

function fitStageToWindow() {
  const stage = document.getElementById("stage");
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720, 1.6);
  stage.style.transform = `scale(${scale})`;
}
window.addEventListener("resize", fitStageToWindow);

function gainRelic(relicId) {
  if (!relicId || state.relics.includes(relicId)) return null;
  state.relics.push(relicId);
  if (relicId === "tallowHeart") {
    state.hero.maxHp += 12;
    state.hero.hp = Math.min(state.hero.maxHp, state.hero.hp + 12);
  }
  return relicId;
}

function enterRoom(roomId) {
  const node = state.map.byId[roomId];
  if (!node) return;
  node.visited = true;
  state.currentRoomId = roomId;
  state.floor = node.row;
  if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
    startCombat(state, pickEncounter(state.rng, node.type, node.row), node.type);
    state.screen = "combat";
  } else if (node.type === "rest") {
    state.screen = "rest";
  } else if (node.type === "shop") {
    const stock = rollDraftChoices(state.rng, 3).map((defId) => ({
      card: makeCardInstance(defId),
      price: { common: 45, uncommon: 75, rare: 150 }[
        effectiveCard(makeCardInstance(defId)).rarity] || 60,
      sold: false,
    }));
    state.shop = {
      stock, relicId: rollRelic(state.rng, state.relics),
      relicPrice: 140, relicSold: false,
    };
    state.screen = "shop";
  }
  render();
}

function afterCombatVictory() {
  const roomType = state.combat.roomType;
  state.stats.battlesWon += 1;
  if (roomType === "boss") {
    state.screen = "victory";
    sfx.victory();
    render();
    return;
  }
  // Lantern warmth: a small heal keeps a run alive between rooms.
  state.hero.hp = Math.min(state.hero.maxHp, state.hero.hp + 8);
  let gold = roomType === "elite" ? 55 : 22 + Math.floor(state.rng() * 16);
  if (state.relics.includes("gildedIndex")) gold = Math.round(gold * 1.25);
  state.gold += gold;
  const relicId = roomType === "elite"
    ? gainRelic(rollRelic(state.rng, state.relics)) : null;
  state.reward = {
    gold, relicId,
    choices: rollDraftChoices(state.rng, 3)
      .map((defId) => makeCardInstance(defId)),
  };
  state.screen = "draft";
  sfx.gold();
  render();
}

function checkCombatEnd() {
  if (state.hero.hp <= 0) {
    state.screen = "defeat";
    sfx.defeat();
    render();
    return true;
  }
  if (state.combat && !livingEnemies(state).length) {
    afterCombatVictory();
    return true;
  }
  return false;
}

function leaveRoomToMap(message) {
  state.screen = "map";
  state.log = message;
  render();
}

const actions = {
  "begin-run": () => leaveRoomToMap("Pick a lit Battle room on the first floor."),
  "new-run": () => { newRun(Math.floor(Math.random() * 900000) + 100000); render(); },
  "noop": () => {},
  "enter-room": (el) => enterRoom(el.dataset.room),
  "target-enemy": (el) => {
    const uid = Number(el.dataset.uid);
    const enemy = state.combat.enemies.find((e) => e.uid === uid);
    if (enemy && enemy.hp > 0) { state.combat.targetUid = uid; render(); }
  },
  "play-card": (el) => {
    const index = Number(el.dataset.index);
    if (playCard(state, index, state.combat.targetUid)) {
      if (state.lastPlayedType === "attack") sfx.attack();
      else if (state.lastPlayedType === "skill") sfx.block();
      else sfx.playCard();
      if (!checkCombatEnd()) {
        const alive = livingEnemies(state);
        if (alive.length && !alive.some((e) => e.uid === state.combat.targetUid)) {
          state.combat.targetUid = alive[0].uid;
        }
        render();
      }
    } else {
      render();
    }
  },
  "end-turn": () => {
    endPlayerTurn(state);
    if (state.hero.hp > 0) sfx.hurt();
    if (!checkCombatEnd()) render();
  },
  "draft-card": (el) => {
    const picked = state.reward.choices[Number(el.dataset.index)];
    state.deck.push(picked);
    sfx.draft();
    leaveRoomToMap(`${effectiveCard(picked).displayName} joined your deck (${state.deck.length} cards). Choose the next room.`);
  },
  "draft-skip": () => leaveRoomToMap("You keep the deck lean. Choose the next room."),
  "rest-heal": () => {
    const heal = Math.round(state.hero.maxHp * 0.3);
    state.hero.hp = Math.min(state.hero.maxHp, state.hero.hp + heal);
    leaveRoomToMap(`Rested: healed ${heal} HP. Choose the next room.`);
  },
  "rest-upgrade": (el) => {
    const card = state.deck.find((c) => c.uid === Number(el.dataset.uid));
    if (card) card.upgraded = true;
    sfx.draft();
    leaveRoomToMap(`${effectiveCard(card).displayName} upgraded forever. Choose the next room.`);
  },
  "shop-buy": (el) => {
    const item = state.shop.stock[Number(el.dataset.index)];
    if (item.sold || state.gold < item.price) return;
    state.gold -= item.price;
    item.sold = true;
    state.deck.push(item.card);
    sfx.gold();
    render();
  },
  "shop-relic": () => {
    if (state.shop.relicSold || state.gold < state.shop.relicPrice) return;
    state.gold -= state.shop.relicPrice;
    state.shop.relicSold = true;
    gainRelic(state.shop.relicId);
    sfx.draft();
    render();
  },
  "leave-room": () => leaveRoomToMap("The Tollkeeper tips his hat. Choose the next room."),
};

document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el || el.disabled) return;
  const action = actions[el.dataset.action];
  if (action) action(el);
});

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "m") { state.log = toggleMute() ? "Sound muted." : "Sound on."; render(); return; }
  if (key === "r" && state.screen !== "combat") { actions["new-run"](); return; }
  if (state.screen === "cover" && (key === "enter" || key === " ")) {
    actions["begin-run"](); return;
  }
  if (state.screen !== "combat") return;
  if (key >= "1" && key <= "9") {
    const index = Number(key) - 1;
    if (state.combat.hand[index]) actions["play-card"]({ dataset: { index } });
  } else if (key === "e" || key === "enter") {
    actions["end-turn"]();
  } else if (key === "arrowleft" || key === "arrowright") {
    const alive = livingEnemies(state);
    if (!alive.length) return;
    const at = alive.findIndex((e) => e.uid === state.combat.targetUid);
    const step = key === "arrowright" ? 1 : -1;
    state.combat.targetUid = alive[(at + step + alive.length) % alive.length].uid;
    render();
  }
});

// Showcase states: real mid-run positions reached through the game's own
// systems, used to take the entry's screenshots (#showcase-combat etc.).
function stageShowcase(name) {
  newRun(481516);
  if (name === "cover") { render(); return; }
  // A deck that has already drafted twice, as a real run's would have.
  state.deck.push(makeCardInstance("wildfire"), makeCardInstance("stokeTheFurnace", true));
  state.relics = ["brassKey"];
  state.gold = 137;
  if (name === "combat") {
    const wraith = spawnEnemy("inkWraith", 1);
    const moth = spawnEnemy("mothSwarm", 1);
    wraith.hp = 21; wraith.vulnerable = 2; moth.intentIndex = 1;
    startCombat(state, [wraith, moth], "battle");
    state.hero.hp = 58; state.hero.block = 9; state.hero.strength = 2;
    state.combat.turn = 2; state.combat.energy = 2;
    state.combat.hand = ["emberArc", "waxGuard", "exposedPage", "lanternSwing", "kindle"]
      .map((id) => makeCardInstance(id));
    state.combat.drawPile = state.deck.slice(0, 7);
    state.combat.discardPile = state.deck.slice(7, 10);
    state.floor = 2;
    state.log = "Ink Wraith is Vulnerable — Ember Arc will hit half again as hard. Moth Swarm buffs next.";
    state.screen = "combat";
  } else if (name === "draft") {
    state.hero.hp = 49; state.floor = 3;
    state.reward = {
      gold: 58, relicId: gainRelic("ironBookmark"),
      choices: ["wildfire", "phoenixBookmark", "venomMarginalia"]
        .map((id) => makeCardInstance(id)),
    };
    state.screen = "draft";
  } else if (name === "map") {
    state.hero.hp = 54; state.floor = 3;
    const path = [state.map.rows[0][1], state.map.rows[1][1], state.map.rows[2][2]];
    for (const node of path) node.visited = true;
    state.currentRoomId = path[path.length - 1].id;
    state.log = "Three rooms cleared. The lit rooms are your road upward — Elite for a relic, or Rest before the Vault.";
    state.screen = "map";
  } else if (name === "boss") {
    const keeper = spawnEnemy("floodedVault");
    keeper.hp = 121; keeper.intentIndex = 2;
    startCombat(state, [keeper], "boss");
    state.hero.hp = 41; state.hero.block = 12; state.floor = 7;
    state.combat.turn = 4; state.combat.energy = 3;
    state.combat.hand = ["dawnBreaker", "mirrorShield", "inkSplash", "secondWick", "steadyFlame"]
      .map((id) => makeCardInstance(id));
    state.log = "The Keeper telegraphs 10 × 2. Block first, then Dawnbreaker.";
    state.screen = "combat";
  }
  render();
}

const showcase = location.hash.match(/showcase-(\w+)/);
if (showcase) stageShowcase(showcase[1]);
else { newRun(Math.floor(Math.random() * 900000) + 100000); render(); }

// Exposed for headless play-tests: drive the same actions a player clicks.
window.__lanternbound = {
  get state() { return state; },
  act(name, dataset = {}) { actions[name]({ dataset }); },
  enterRoom, newRun: (seed) => { newRun(seed); render(); },
  relicNames: RELIC_LIBRARY,
};
