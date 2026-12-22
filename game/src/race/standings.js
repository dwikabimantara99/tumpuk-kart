// Live standings from total unwrapped progress, plus Grand Prix cup
// points across a series of races. Ties break toward whoever reached the
// progress first, which keeps photo finishes stable between frames.

export const CUP_POINTS = [15, 12, 10, 8, 6, 4, 2, 1];

export function totalProgress(state, lapTracker, trackLength) {
  if (lapTracker.finished) {
    return RACE_DISTANCE(trackLength) + (1000 - lapTracker.finishTime);
  }
  return state.s;
}

function RACE_DISTANCE(trackLength) {
  return trackLength * 3;
}

// racers: [{ id, name, progress, finished, finishTime }]
export function computeStandings(racers) {
  const sorted = [...racers].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  const leader = sorted[0];
  return sorted.map((racer, index) => ({
    ...racer,
    place: index + 1,
    gapMetres: leader ? Math.max(0, leader.progress - racer.progress) : 0,
  }));
}

export function placeOf(standings, racerId) {
  const row = standings.find((entry) => entry.id === racerId);
  return row ? row.place : standings.length;
}

export function gapAhead(standings, racerId) {
  const index = standings.findIndex((entry) => entry.id === racerId);
  if (index <= 0) return Infinity;
  return standings[index - 1].progress - standings[index].progress;
}

export function gapBehind(standings, racerId) {
  const index = standings.findIndex((entry) => entry.id === racerId);
  if (index < 0 || index >= standings.length - 1) return Infinity;
  return standings[index].progress - standings[index + 1].progress;
}

export function createCupTable(racers) {
  return racers.map((racer) => ({
    id: racer.id,
    name: racer.name,
    points: 0,
    wins: 0,
    podiums: 0,
    bestPlace: Infinity,
    races: 0,
  }));
}

// results: ordered finish list from lapFinish.finishOrder
export function applyCupRace(table, results) {
  for (const result of results) {
    const row = table.find((entry) => entry.id === result.id);
    if (!row) continue;
    row.points += CUP_POINTS[result.place - 1] || 0;
    row.races += 1;
    if (result.place === 1) row.wins += 1;
    if (result.place <= 3) row.podiums += 1;
    row.bestPlace = Math.min(row.bestPlace, result.place);
  }
  return sortCupTable(table);
}

export function sortCupTable(table) {
  return [...table].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.podiums !== a.podiums) return b.podiums - a.podiums;
    return a.bestPlace - b.bestPlace;
  }).map((row, index) => ({ ...row, cupPlace: index + 1 }));
}

export function cupChampion(table) {
  const sorted = sortCupTable(table);
  return sorted.length > 0 ? sorted[0] : null;
}

export function standingsLines(standings) {
  return standings.map(
    (row) => `${row.place}. ${row.name}${row.place === 1 ? '' : `  -${row.gapMetres.toFixed(0)}m`}`,
  );
}
