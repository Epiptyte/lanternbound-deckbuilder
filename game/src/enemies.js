// enemies.js — the drowned archive's tenants. Every enemy telegraphs its
// next move as an intent, so the player plans around what is coming:
// attack (damage), guard (block), buff (strength), hex (weak/vulnerable)
// or summon-poison style chip damage. Patterns cycle in order.

export const ENEMY_LIBRARY = {
  inkWraith: {
    name: "Ink Wraith", shape: "wraith", color: "#7c5cbf", hp: 29,
    blurb: "A footnote that refused to drown.",
    intents: [
      { kind: "attack", value: 6 },
      { kind: "hex", value: 1, label: "Hex: 1 Weak" },
      { kind: "attack", value: 9 },
    ],
  },
  mothSwarm: {
    name: "Moth Swarm", shape: "moth", color: "#e0a458", hp: 22,
    blurb: "It eats light first, pages second.",
    intents: [
      { kind: "attack", value: 4, hits: 2 },
      { kind: "buff", value: 2, label: "Buff: +2 Strength" },
      { kind: "attack", value: 5, hits: 2 },
    ],
  },
  waxGolem: {
    name: "Wax Golem", shape: "golem", color: "#d96f4e", hp: 44,
    blurb: "Melted candles, remembered grudges.",
    intents: [
      { kind: "guard", value: 10, label: "Guard: +10 Block" },
      { kind: "attack", value: 12 },
      { kind: "attack", value: 7 },
    ],
  },
  pageEel: {
    name: "Page Eel", shape: "eel", color: "#3fa7a0", hp: 32,
    blurb: "It swims between the lines.",
    intents: [
      { kind: "poison", value: 3, label: "Poison: 3" },
      { kind: "attack", value: 7 },
      { kind: "attack", value: 4, hits: 2 },
    ],
  },
  bellRinger: {
    name: "The Bell-Ringer", shape: "bell", color: "#c94f6d", hp: 37,
    blurb: "Every toll is a deadline.",
    intents: [
      { kind: "attack", value: 8 },
      { kind: "guard", value: 8, label: "Guard: +8 Block" },
      { kind: "attack", value: 14 },
    ],
  },
  // Elites guard the better relics.
  cinderAbbot: {
    name: "Cinder Abbot", shape: "abbot", color: "#b03a2e", hp: 75, elite: true,
    blurb: "He burned the index to keep it safe.",
    intents: [
      { kind: "buff", value: 3, label: "Buff: +3 Strength" },
      { kind: "attack", value: 11 },
      { kind: "attack", value: 6, hits: 2 },
      { kind: "guard", value: 14, label: "Guard: +14 Block" },
    ],
  },
  drownedLibrarian: {
    name: "Drowned Librarian", shape: "wraith", color: "#2e6f8e", hp: 82, elite: true,
    blurb: "Silence, enforced by water.",
    intents: [
      { kind: "hex", value: 2, label: "Hex: 2 Vulnerable" },
      { kind: "attack", value: 13 },
      { kind: "poison", value: 4, label: "Poison: 4" },
      { kind: "attack", value: 9, hits: 2 },
    ],
  },
  // The final room of every run.
  floodedVault: {
    name: "Keeper of the Flooded Vault", shape: "keeper", color: "#8e2e5a",
    hp: 129, boss: true,
    blurb: "It holds the last dry page. It will not share.",
    intents: [
      { kind: "attack", value: 14 },
      { kind: "guard", value: 16, label: "Guard: +16 Block" },
      { kind: "attack", value: 8, hits: 2 },
      { kind: "buff", value: 3, label: "Buff: +3 Strength" },
      { kind: "attack", value: 20 },
    ],
  },
};

const BATTLE_TABLE = [
  ["inkWraith"],
  ["mothSwarm", "inkWraith"],
  ["pageEel"],
  ["waxGolem"],
  ["bellRinger", "mothSwarm"],
  ["pageEel", "inkWraith"],
  ["waxGolem", "mothSwarm"],
  ["bellRinger"],
];
const ELITE_TABLE = [["cinderAbbot"], ["drownedLibrarian"]];

let nextEnemyUid = 1;
export function spawnEnemy(defId, rowScale = 0) {
  const def = ENEMY_LIBRARY[defId];
  const hp = def.hp + rowScale * 2;
  return {
    uid: nextEnemyUid++, defId, name: def.name, shape: def.shape,
    color: def.color, blurb: def.blurb, elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0, strength: 0,
    vulnerable: 0, weak: 0, poison: 0, intentIndex: 0,
    intents: def.intents,
  };
}

export function currentIntent(enemy) {
  return enemy.intents[enemy.intentIndex % enemy.intents.length];
}

export function intentLabel(enemy) {
  const intent = currentIntent(enemy);
  const strength = enemy.strength || 0;
  if (intent.kind === "attack") {
    const perHit = intent.value + strength;
    return intent.hits
      ? `⚔ ATTACK ${perHit} × ${intent.hits}`
      : `⚔ ATTACK ${perHit}`;
  }
  if (intent.kind === "guard") return `🛡 ${intent.label}`;
  if (intent.kind === "buff") return `⬆ ${intent.label}`;
  if (intent.kind === "hex") return `✦ ${intent.label}`;
  if (intent.kind === "poison") return `☠ ${intent.label}`;
  return intent.label || intent.kind;
}

export function pickEncounter(rng, roomType, row) {
  if (roomType === "boss") return [spawnEnemy("floodedVault")];
  if (roomType === "elite") {
    const table = ELITE_TABLE[Math.floor(rng() * ELITE_TABLE.length)];
    return table.map((id) => spawnEnemy(id, row));
  }
  const table = BATTLE_TABLE[Math.floor(rng() * BATTLE_TABLE.length)];
  return table.map((id) => spawnEnemy(id, Math.max(0, row - 1)));
}
