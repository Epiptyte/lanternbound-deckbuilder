// map.js — one run's map of rooms: eight floors of branching rooms that
// climb to the Flooded Vault. The boss room ends the run, win or lose.
// Floors mix battles with elites (relics), rests (heal or upgrade) and
// shops (gold for cards), so the road itself is a deckbuilding decision.

export const ROOM_META = {
  battle: { icon: "⚔", label: "Battle", hint: "Fight, then draft 1 of 3 cards" },
  elite: { icon: "👑", label: "Elite", hint: "A hard fight for a relic" },
  rest: { icon: "🕯", label: "Rest", hint: "Heal, or upgrade a card" },
  shop: { icon: "🪙", label: "Shop", hint: "Spend gold on cards & relics" },
  boss: { icon: "🌊", label: "BOSS", hint: "The Flooded Vault ends the run" },
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roomTypeFor(rng, row, col, cols) {
  if (row === 0) return "battle";
  if (row === 6) return col === 1 ? "rest" : "battle"; // breathe before the boss
  const roll = rng();
  if (row >= 3 && roll < 0.13) return "elite";
  if (roll < 0.25) return "shop";
  if (roll < 0.37) return "rest";
  return "battle";
}

export function generateRunMap(rng) {
  const rows = [];
  const rowCount = 7; // floors 0..6, then the boss floor
  for (let row = 0; row < rowCount; row++) {
    const cols = row === 0 ? 3 : 3 + Math.floor(rng() * 2); // 3 or 4 rooms
    const nodes = [];
    for (let col = 0; col < cols; col++) {
      nodes.push({
        id: `r${row}c${col}`, row, col, cols,
        type: roomTypeFor(rng, row, col, cols),
        children: [], visited: false,
      });
    }
    rows.push(nodes);
  }
  const boss = {
    id: "boss", row: rowCount, col: 0, cols: 1, type: "boss",
    children: [], visited: false,
  };
  // Wire each room to the one or two nearest rooms on the floor above,
  // then guarantee every room above has at least one road into it.
  const allRows = [...rows, [boss]];
  for (let row = 0; row < allRows.length - 1; row++) {
    const here = allRows[row];
    const above = allRows[row + 1];
    for (const node of here) {
      const centre = (node.col + 0.5) / node.cols;
      const sorted = [...above].sort((a, b) =>
        Math.abs((a.col + 0.5) / a.cols - centre) -
        Math.abs((b.col + 0.5) / b.cols - centre));
      node.children.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55) node.children.push(sorted[1].id);
    }
    for (const target of above) {
      const hasRoad = here.some((node) => node.children.includes(target.id));
      if (!hasRoad) {
        const centre = (target.col + 0.5) / target.cols;
        const nearest = [...here].sort((a, b) =>
          Math.abs((a.col + 0.5) / a.cols - centre) -
          Math.abs((b.col + 0.5) / b.cols - centre))[0];
        nearest.children.push(target.id);
      }
    }
  }
  const byId = {};
  for (const row of allRows) for (const node of row) byId[node.id] = node;
  return { rows: allRows, byId, bossId: "boss" };
}

export function availableRooms(map, currentRoomId) {
  if (!currentRoomId) return map.rows[0].map((node) => node.id);
  return map.byId[currentRoomId].children;
}
