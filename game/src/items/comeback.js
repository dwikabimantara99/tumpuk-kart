// Comeback distribution: what the item box hands you depends on your race
// position, so the pack stays bunched and last place always has a way back.
// Front runners defend, midfield fights, the tail gets true comeback tools.

export const COMEBACK_TABLE = Object.freeze({
  1: Object.freeze([
    ['prism-shield', 34], ['anchor-mine', 30], ['spark-cell', 24],
    ['pulse-dart', 12],
  ]),
  2: Object.freeze([
    ['prism-shield', 28], ['anchor-mine', 24], ['spark-cell', 22],
    ['pulse-dart', 16], ['ricochet-disc', 10],
  ]),
  3: Object.freeze([
    ['pulse-dart', 24], ['ricochet-disc', 20], ['twin-surge', 20],
    ['prism-shield', 16], ['spark-cell', 12], ['anchor-mine', 8],
  ]),
  4: Object.freeze([
    ['ricochet-disc', 22], ['pulse-dart', 20], ['twin-surge', 20],
    ['slipstream-tether', 14], ['prism-shield', 12], ['spark-cell', 12],
  ]),
  5: Object.freeze([
    ['twin-surge', 22], ['ricochet-disc', 20], ['slipstream-tether', 20],
    ['pulse-dart', 16], ['storm-ring', 10], ['spark-cell', 12],
  ]),
  6: Object.freeze([
    ['slipstream-tether', 26], ['twin-surge', 22], ['storm-ring', 18],
    ['apex-overdrive', 14], ['ricochet-disc', 12], ['pulse-dart', 8],
  ]),
  7: Object.freeze([
    ['apex-overdrive', 26], ['slipstream-tether', 24], ['storm-ring', 20],
    ['twin-surge', 18], ['ricochet-disc', 12],
  ]),
  8: Object.freeze([
    ['apex-overdrive', 34], ['storm-ring', 24], ['slipstream-tether', 22],
    ['twin-surge', 20],
  ]),
});

export function clampRaceRank(rank, fieldSize = 8) {
  const size = Math.max(1, Math.floor(fieldSize) || 8);
  const value = Math.floor(Number(rank)) || size;
  return Math.min(size, Math.max(1, value));
}

export function comebackRowForRank(rank, fieldSize = 8) {
  const clamped = clampRaceRank(rank, fieldSize);
  const scaled = fieldSize === 8
    ? clamped
    : 1 + Math.round(((clamped - 1) / Math.max(1, fieldSize - 1)) * 7);
  return COMEBACK_TABLE[scaled];
}

export function rollComebackItem(rank, rng, fieldSize = 8) {
  const row = comebackRowForRank(rank, fieldSize);
  const total = row.reduce((sum, entry) => sum + entry[1], 0);
  const roll = (typeof rng === 'function' ? rng() : Math.random()) * total;
  let cursor = 0;
  for (const [itemId, weight] of row) {
    cursor += weight;
    if (roll < cursor) return itemId;
  }
  return row[row.length - 1][0];
}

export function comebackShareForRank(rank, fieldSize = 8) {
  const row = comebackRowForRank(rank, fieldSize);
  const total = row.reduce((sum, entry) => sum + entry[1], 0);
  const comebackIds = new Set(['slipstream-tether', 'storm-ring', 'apex-overdrive']);
  const share = row
    .filter((entry) => comebackIds.has(entry[0]))
    .reduce((sum, entry) => sum + entry[1], 0);
  return total > 0 ? share / total : 0;
}

export function defensiveShareForRank(rank, fieldSize = 8) {
  const row = comebackRowForRank(rank, fieldSize);
  const total = row.reduce((sum, entry) => sum + entry[1], 0);
  const defensiveIds = new Set(['prism-shield', 'anchor-mine']);
  const share = row
    .filter((entry) => defensiveIds.has(entry[0]))
    .reduce((sum, entry) => sum + entry[1], 0);
  return total > 0 ? share / total : 0;
}

export function describeComebackRow(rank, fieldSize = 8) {
  return comebackRowForRank(rank, fieldSize)
    .map(([itemId, weight]) => `${itemId} ${weight}%`)
    .join(' · ');
}
