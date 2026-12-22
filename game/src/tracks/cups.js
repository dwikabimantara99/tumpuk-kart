// TUMPUK cups and medals: two Grand Prix cups over the eight circuits.
// Medals are honest arithmetic: 8 tracks x 2 directions x 3 grades
// (bronze, silver, gold) = 48 medals a player can actually earn.

export const CUP_SERIES = [
  {
    id: 'ember-cup',
    name: 'Ember Cup',
    tracks: ['caldera-rim', 'lagoon-causeway', 'palm-ash-loop', 'sulfur-terraces'],
    reversed: false,
    trophy: 'Ember Trophy',
  },
  {
    id: 'obsidian-cup',
    name: 'Obsidian Cup',
    tracks: ['basalt-bridges', 'coral-switchbacks', 'spice-market-mile', 'obsidian-crown'],
    reversed: false,
    trophy: 'Obsidian Trophy',
  },
];

export const MEDAL_GRADES = ['bronze', 'silver', 'gold'];
export const MEDAL_TRACK_COUNT = 8;
export const MEDAL_DIRECTIONS = 2;
export const MEDAL_TOTAL =
  MEDAL_TRACK_COUNT * MEDAL_DIRECTIONS * MEDAL_GRADES.length; // 48

export function cupById(id) {
  for (const cup of CUP_SERIES) {
    if (cup.id === id) return cup;
  }
  return CUP_SERIES[0];
}

// Championship points for finishing places 1..8.
export const PLACE_POINTS = [15, 12, 10, 8, 6, 4, 2, 1];

export function pointsForPlace(place) {
  if (place < 1) return 0;
  if (place > PLACE_POINTS.length) return 0;
  return PLACE_POINTS[place - 1];
}

// results: [{ racerId, places: [placePerRace...] }] -> sorted table
// with points, wins and podiums; ties break on wins, then podiums.
export function cupStandings(results) {
  const table = results.map((entry) => {
    let points = 0;
    let wins = 0;
    let podiums = 0;
    for (const place of entry.places) {
      points += pointsForPlace(place);
      if (place === 1) wins += 1;
      if (place <= 3) podiums += 1;
    }
    return { racerId: entry.racerId, points, wins, podiums };
  });
  table.sort(
    (a, b) => b.points - a.points || b.wins - a.wins || b.podiums - a.podiums,
  );
  return table;
}

// Medal grade for a finishing place in a single race.
export function medalForPlace(place) {
  if (place === 1) return 'gold';
  if (place === 2) return 'silver';
  if (place === 3) return 'bronze';
  return null;
}

export function medalKey(trackId, reversed, grade) {
  return `${trackId}:${reversed ? 'rev' : 'fwd'}:${grade}`;
}

// earned: Set or array of medalKey strings -> progress summary.
export function medalProgress(earned) {
  const keys = earned instanceof Set ? earned : new Set(earned);
  let gold = 0;
  let silver = 0;
  let bronze = 0;
  for (const key of keys) {
    if (key.endsWith(':gold')) gold += 1;
    else if (key.endsWith(':silver')) silver += 1;
    else if (key.endsWith(':bronze')) bronze += 1;
  }
  return {
    gold,
    silver,
    bronze,
    total: gold + silver + bronze,
    possible: MEDAL_TOTAL,
    label: `${gold + silver + bronze} / ${MEDAL_TOTAL} medals`,
  };
}

// One-line breadth summary for the cup/finish screen in screenshots.
export function cupBreadthLabel() {
  return '8 tracks x 2 ways · 2 cups · 48 medals';
}
