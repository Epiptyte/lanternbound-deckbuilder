// cards.js — the card library: every card a run can draft, buy or upgrade.
// A card instance in a deck is { uid, defId, upgraded }; the numbers a card
// actually plays with come from effectiveCard(), which folds the upgrade in.

export const CARD_LIBRARY = {
  // --- starter deck -------------------------------------------------------
  sparkStrike: {
    name: "Spark Strike", cost: 1, type: "attack", rarity: "starter",
    icon: "✦", damage: 7, text: "Deal 7 damage.",
    upgrade: { damage: 10, text: "Deal 10 damage." },
  },
  waxGuard: {
    name: "Wax Guard", cost: 1, type: "skill", rarity: "starter",
    icon: "🛡", block: 6, text: "Gain 6 Block.",
    upgrade: { block: 9, text: "Gain 9 Block." },
  },
  kindle: {
    name: "Kindle", cost: 0, type: "skill", rarity: "starter",
    icon: "🔥", draw: 1, text: "Draw 1 card.",
    upgrade: { draw: 2, text: "Draw 2 cards." },
  },
  // --- commons ------------------------------------------------------------
  emberArc: {
    name: "Ember Arc", cost: 1, type: "attack", rarity: "common",
    icon: "☄", damage: 4, hits: 2, text: "Deal 4 damage twice.",
    upgrade: { damage: 6, text: "Deal 6 damage twice." },
  },
  lanternSwing: {
    name: "Lantern Swing", cost: 2, type: "attack", rarity: "common",
    icon: "🏮", damage: 13, text: "Deal 13 damage.",
    upgrade: { damage: 17, text: "Deal 17 damage." },
  },
  sootVeil: {
    name: "Soot Veil", cost: 1, type: "skill", rarity: "common",
    icon: "🌫", block: 4, weak: 2, text: "Gain 4 Block. Apply 2 Weak.",
    upgrade: { block: 7, weak: 3, text: "Gain 7 Block. Apply 3 Weak." },
  },
  exposedPage: {
    name: "Exposed Page", cost: 1, type: "skill", rarity: "common",
    icon: "📖", vulnerable: 2, text: "Apply 2 Vulnerable.",
    upgrade: { vulnerable: 3, cost: 0, text: "Apply 3 Vulnerable." },
  },
  inkSplash: {
    name: "Ink Splash", cost: 1, type: "attack", rarity: "common",
    icon: "🖋", damage: 3, poison: 3,
    text: "Deal 3 damage. Apply 3 Poison.",
    upgrade: { damage: 5, poison: 5, text: "Deal 5 damage. Apply 5 Poison." },
  },
  steadyFlame: {
    name: "Steady Flame", cost: 1, type: "skill", rarity: "common",
    icon: "🕯", block: 7, draw: 1, text: "Gain 7 Block. Draw 1 card.",
    upgrade: { block: 10, text: "Gain 10 Block. Draw 1 card." },
  },
  secondWick: {
    name: "Second Wick", cost: 0, type: "skill", rarity: "common",
    icon: "⚡", energy: 1, exhaust: true,
    text: "Gain 1 Energy. Exhaust.",
    upgrade: { energy: 2, text: "Gain 2 Energy. Exhaust." },
  },
  // --- uncommons ----------------------------------------------------------
  wildfire: {
    name: "Wildfire", cost: 2, type: "attack", rarity: "uncommon",
    icon: "🔥", damage: 9, area: true,
    text: "Deal 9 damage to ALL enemies.",
    upgrade: { damage: 13, text: "Deal 13 damage to ALL enemies." },
  },
  mirrorShield: {
    name: "Mirror Shield", cost: 2, type: "skill", rarity: "uncommon",
    icon: "🪞", block: 12, text: "Gain 12 Block.",
    upgrade: { block: 16, text: "Gain 16 Block." },
  },
  deepReading: {
    name: "Deep Reading", cost: 1, type: "skill", rarity: "uncommon",
    icon: "🔍", draw: 3, text: "Draw 3 cards.",
    upgrade: { draw: 4, text: "Draw 4 cards." },
  },
  venomMarginalia: {
    name: "Venom Marginalia", cost: 1, type: "skill", rarity: "uncommon",
    icon: "☠", poison: 6, text: "Apply 6 Poison.",
    upgrade: { poison: 9, text: "Apply 9 Poison." },
  },
  stokeTheFurnace: {
    name: "Stoke the Furnace", cost: 1, type: "power", rarity: "uncommon",
    icon: "♨", strength: 2, text: "Gain 2 Strength.",
    upgrade: { strength: 3, text: "Gain 3 Strength." },
  },
  paperStorm: {
    name: "Paper Storm", cost: 1, type: "attack", rarity: "uncommon",
    icon: "🗞", damage: 3, hits: 3, text: "Deal 3 damage 3 times.",
    upgrade: { damage: 4, text: "Deal 4 damage 3 times." },
  },
  // --- rares --------------------------------------------------------------
  dawnBreaker: {
    name: "Dawnbreaker", cost: 3, type: "attack", rarity: "rare",
    icon: "🌅", damage: 24, text: "Deal 24 damage.",
    upgrade: { damage: 32, text: "Deal 32 damage." },
  },
  phoenixBookmark: {
    name: "Phoenix Bookmark", cost: 2, type: "power", rarity: "rare",
    icon: "🪶", strength: 1, drawPerTurn: 1,
    text: "Gain 1 Strength. Draw 1 extra card each turn.",
    upgrade: { strength: 2, text: "Gain 2 Strength. Draw 1 extra card each turn." },
  },
  cathedralBell: {
    name: "Cathedral Bell", cost: 2, type: "attack", rarity: "rare",
    icon: "🔔", damage: 10, area: true, weak: 1,
    text: "Deal 10 damage to ALL enemies. Apply 1 Weak to all.",
    upgrade: { damage: 14, text: "Deal 14 damage to ALL enemies. Apply 1 Weak to all." },
  },
  lastCandle: {
    name: "The Last Candle", cost: 1, type: "skill", rarity: "rare",
    icon: "🕯", heal: 8, exhaust: true, text: "Heal 8 HP. Exhaust.",
    upgrade: { heal: 12, text: "Heal 12 HP. Exhaust." },
  },
};

export const STARTER_DECK = [
  "sparkStrike", "sparkStrike", "sparkStrike", "sparkStrike",
  "waxGuard", "waxGuard", "waxGuard", "waxGuard",
  "kindle", "lanternSwing",
];

export const DRAFT_POOL = Object.keys(CARD_LIBRARY)
  .filter((id) => CARD_LIBRARY[id].rarity !== "starter");

let nextCardUid = 1;
export function makeCardInstance(defId, upgraded = false) {
  return { uid: nextCardUid++, defId, upgraded };
}

export function effectiveCard(instance) {
  const base = CARD_LIBRARY[instance.defId];
  const merged = { ...base, defId: instance.defId, upgraded: instance.upgraded };
  if (instance.upgraded && base.upgrade) Object.assign(merged, base.upgrade);
  merged.displayName = base.name + (instance.upgraded ? "+" : "");
  return merged;
}

// Draft rarity odds: rares are a treat, not a promise.
export function rollDraftChoices(rng, count = 3) {
  const picks = [];
  const seen = new Set();
  while (picks.length < count) {
    const roll = rng();
    const wanted = roll < 0.08 ? "rare" : roll < 0.38 ? "uncommon" : "common";
    const options = DRAFT_POOL.filter(
      (id) => CARD_LIBRARY[id].rarity === wanted && !seen.has(id));
    if (!options.length) continue;
    const id = options[Math.floor(rng() * options.length)];
    seen.add(id);
    picks.push(id);
  }
  return picks;
}

export const RELIC_LIBRARY = {
  brassKey: { name: "Brass Key", icon: "🗝", text: "Start each combat with 6 Block." },
  tallowHeart: { name: "Tallow Heart", icon: "🫀", text: "Raise max HP by 12 and heal 12." },
  spareWick: { name: "Spare Wick", icon: "🧵", text: "Gain 1 extra Energy on turn 1." },
  ironBookmark: { name: "Iron Bookmark", icon: "🔖", text: "Start each combat with 1 Strength." },
  gildedIndex: { name: "Gilded Index", icon: "📇", text: "Gain 25% more gold from battles." },
  mothLantern: { name: "Moth Lantern", icon: "🦋", text: "Draw 1 extra card on turn 1." },
};

export function rollRelic(rng, ownedRelics) {
  const options = Object.keys(RELIC_LIBRARY)
    .filter((id) => !ownedRelics.includes(id));
  if (!options.length) return null;
  return options[Math.floor(rng() * options.length)];
}
