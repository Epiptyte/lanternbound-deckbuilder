// combat.js — the turn engine. Energy, hand, block and statuses resolve
// here; rendering only reads the result. Damage order: strength adds,
// Weak shaves a quarter off the attacker, Vulnerable adds half again to
// the defender, Block absorbs what is left.

import { effectiveCard } from "./cards.js";
import { currentIntent } from "./enemies.js";

export function shufflePile(rng, pile) {
  for (let i = pile.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
  return pile;
}

export function drawCards(state, count) {
  const combat = state.combat;
  for (let n = 0; n < count; n++) {
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) return;
      combat.drawPile = shufflePile(state.rng, combat.discardPile);
      combat.discardPile = [];
      state.log = "Discard shuffled back into the deck.";
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function applyDamageToEnemy(state, enemy, raw) {
  let amount = raw + state.hero.strength;
  if (state.hero.weak > 0) amount = Math.floor(amount * 0.75);
  if (enemy.vulnerable > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  enemy.hp -= amount - blocked;
  return amount - blocked;
}

function applyDamageToHero(state, raw, attacker) {
  let amount = raw + (attacker ? attacker.strength : 0);
  if (attacker && attacker.weak > 0) amount = Math.floor(amount * 0.75);
  if (state.hero.vulnerable > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(state.hero.block, amount);
  state.hero.block -= blocked;
  state.hero.hp -= amount - blocked;
  return amount - blocked;
}

export function livingEnemies(state) {
  return state.combat.enemies.filter((enemy) => enemy.hp > 0);
}

// Returns true when the card was played (energy paid, effects resolved).
export function playCard(state, handIndex, targetUid) {
  const combat = state.combat;
  const instance = combat.hand[handIndex];
  if (!instance) return false;
  const card = effectiveCard(instance);
  if (card.cost > combat.energy) {
    state.log = `Not enough Energy for ${card.displayName} (needs ${card.cost}).`;
    return false;
  }
  const targets = card.area
    ? livingEnemies(state)
    : livingEnemies(state).filter((e) => e.uid === targetUid);
  const needsTarget = card.damage || card.vulnerable || card.weak || card.poison;
  if (needsTarget && !card.area && !targets.length) {
    state.log = "Choose an enemy to target first.";
    return false;
  }
  combat.energy -= card.cost;
  combat.hand.splice(handIndex, 1);
  const notes = [];
  if (card.damage) {
    for (const enemy of targets) {
      let total = 0;
      for (let hit = 0; hit < (card.hits || 1); hit++) {
        total += applyDamageToEnemy(state, enemy, card.damage);
      }
      notes.push(`${total} to ${enemy.name}`);
    }
  }
  for (const enemy of targets) {
    if (card.vulnerable) enemy.vulnerable += card.vulnerable;
    if (card.weak) enemy.weak += card.weak;
    if (card.poison) enemy.poison += card.poison;
  }
  if (card.block) state.hero.block += card.block;
  if (card.strength) state.hero.strength += card.strength;
  if (card.drawPerTurn) combat.drawPerTurn += card.drawPerTurn;
  if (card.heal) {
    state.hero.hp = Math.min(state.hero.maxHp, state.hero.hp + card.heal);
  }
  if (card.energy) combat.energy += card.energy;
  if (card.draw) drawCards(state, card.draw);
  (card.exhaust ? combat.exhaustPile : combat.discardPile).push(instance);
  state.log = `${card.displayName} played${notes.length ? ": " + notes.join(", ") : ""}.`;
  state.lastPlayedType = card.type;
  return true;
}

function tickStatuses(fighter) {
  if (fighter.vulnerable > 0) fighter.vulnerable -= 1;
  if (fighter.weak > 0) fighter.weak -= 1;
}

// End the player's turn: hand discards, poison ticks, each living enemy
// acts out the intent it telegraphed, then a fresh hand is drawn.
export function endPlayerTurn(state) {
  const combat = state.combat;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  const notes = [];
  for (const enemy of livingEnemies(state)) {
    if (enemy.poison > 0) {
      enemy.hp -= enemy.poison;
      notes.push(`Poison ${enemy.poison} → ${enemy.name}`);
      enemy.poison -= 1;
    }
  }
  for (const enemy of livingEnemies(state)) {
    enemy.block = 0;
    const intent = currentIntent(enemy);
    if (intent.kind === "attack") {
      let total = 0;
      for (let hit = 0; hit < (intent.hits || 1); hit++) {
        total += applyDamageToHero(state, intent.value, enemy);
      }
      notes.push(`${enemy.name} hits for ${total}`);
    } else if (intent.kind === "guard") {
      enemy.block += intent.value;
      notes.push(`${enemy.name} guards`);
    } else if (intent.kind === "buff") {
      enemy.strength += intent.value;
      notes.push(`${enemy.name} grows stronger`);
    } else if (intent.kind === "hex") {
      if (enemy.defId === "drownedLibrarian") state.hero.vulnerable += intent.value;
      else state.hero.weak += intent.value;
      notes.push(`${enemy.name} hexes you`);
    } else if (intent.kind === "poison") {
      state.hero.poison += intent.value;
      notes.push(`${enemy.name} poisons you`);
    }
    enemy.intentIndex += 1;
    tickStatuses(enemy);
  }
  if (state.hero.poison > 0 && state.hero.hp > 0) {
    state.hero.hp -= state.hero.poison;
    notes.push(`Poison ${state.hero.poison} → you`);
    state.hero.poison -= 1;
  }
  tickStatuses(state.hero);
  state.log = notes.length ? notes.join(" · ") + "." : "The archive holds its breath.";
  if (state.hero.hp <= 0 || !livingEnemies(state).length) return;
  combat.turn += 1;
  state.hero.block = 0;
  combat.energy = 3;
  drawCards(state, 5 + combat.drawPerTurn);
}

export function startCombat(state, enemies, roomType) {
  state.hero.block = 0;
  state.hero.strength = state.relics.includes("ironBookmark") ? 1 : 0;
  state.hero.weak = 0;
  state.hero.vulnerable = 0;
  state.hero.poison = 0;
  if (state.relics.includes("brassKey")) state.hero.block += 6;
  state.combat = {
    roomType, enemies, turn: 1,
    energy: 3 + (state.relics.includes("spareWick") ? 1 : 0),
    drawPile: shufflePile(state.rng, [...state.deck]),
    hand: [], discardPile: [], exhaustPile: [], drawPerTurn: 0,
    targetUid: enemies[0] ? enemies[0].uid : null,
  };
  drawCards(state, 5 + (state.relics.includes("mothLantern") ? 1 : 0));
  state.log = roomType === "boss"
    ? "The Keeper rises. Its intent is written above its head — plan around it."
    : "Read the intent above each enemy, then spend your Energy.";
}
