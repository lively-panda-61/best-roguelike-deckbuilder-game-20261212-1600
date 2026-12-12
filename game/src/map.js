// The run map: a branching road of rooms that always ends at the boss.
// Row 0 is the first choice, the last row is the Hollow Bell itself.
import { pick } from './random.js';

export const MAP_ROWS = 9;

const NODE_KINDS = {
  fight: { glyph: '⚔️', label: 'Fight' },
  elite: { glyph: '👹', label: 'Elite' },
  rest: { glyph: '🏕️', label: 'Rest' },
  shop: { glyph: '🛒', label: 'Shop' },
  event: { glyph: '❓', label: 'Event' },
  treasure: { glyph: '🧰', label: 'Treasure' },
  boss: { glyph: '🔔', label: 'The Hollow Bell' },
};
export { NODE_KINDS };

function kindForRow(rng, row) {
  if (row === 0) return 'fight';
  if (row === MAP_ROWS - 2) return 'rest'; // breathe before the boss
  const roll = rng();
  if (row >= 2 && roll < 0.16) return 'elite';
  if (roll < 0.30) return 'rest';
  if (roll < 0.44) return 'shop';
  if (roll < 0.58) return 'event';
  if (roll < 0.68) return 'treasure';
  return 'fight';
}

export function generateMap(rng) {
  const nodes = [];
  const rows = [];
  for (let row = 0; row < MAP_ROWS; row++) {
    const count = row === MAP_ROWS - 1 ? 1 : 2 + Math.floor(rng() * 2); // 2-3 choices
    const ids = [];
    for (let col = 0; col < count; col++) {
      const id = `r${row}c${col}`;
      const type = row === MAP_ROWS - 1 ? 'boss' : kindForRow(rng, row);
      nodes.push({ id, row, col, cols: count, type, next: [], done: false });
      ids.push(id);
    }
    rows.push(ids);
  }
  const byId = new Map(nodes.map((n) => [n.id, n]));
  for (let row = 0; row < MAP_ROWS - 1; row++) {
    const here = rows[row].map((id) => byId.get(id));
    const above = rows[row + 1].map((id) => byId.get(id));
    // Each node links to the nearest node(s) above; then guarantee every node
    // above has at least one road into it, so the map reads as one road.
    for (const n of here) {
      const x = (n.col + 0.5) / n.cols;
      const sorted = above.slice().sort((a, b) =>
        Math.abs((a.col + 0.5) / a.cols - x) - Math.abs((b.col + 0.5) / b.cols - x));
      n.next.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55) n.next.push(sorted[1].id);
    }
    for (const up of above) {
      if (!here.some((n) => n.next.includes(up.id))) {
        pick(rng, here).next.push(up.id);
      }
    }
    for (const n of here) n.next = [...new Set(n.next)];
  }
  return { nodes, rows: MAP_ROWS };
}

export function reachableNodes(map, currentId) {
  if (!currentId) return map.nodes.filter((n) => n.row === 0).map((n) => n.id);
  const cur = map.nodes.find((n) => n.id === currentId);
  return cur ? cur.next.slice() : [];
}
