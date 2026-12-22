// Lap counting, race clock and finish order. A lap only counts after the
// kart has passed the ordered checkpoints, so cutting across the infield
// cannot farm laps; shortcuts may skip at most one checkpoint by design.

export const RACE_LAPS = 3;
export const CHECKPOINTS_PER_LAP = 10;

export function formatRaceTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00.00';
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  const whole = Math.floor(rest);
  const hundredths = Math.floor((rest - whole) * 100);
  return `${minutes}:${String(whole).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

export function formatGap(seconds) {
  if (!Number.isFinite(seconds)) return '+--';
  const sign = seconds < 0 ? '-' : '+';
  return `${sign}${Math.abs(seconds).toFixed(2)}s`;
}

export function createLapTracker(trackLength) {
  return {
    trackLength,
    lap: 1,
    lapStartTime: 0,
    lastLapTime: 0,
    bestLapTime: Infinity,
    totalTime: 0,
    checkpointsPassed: 0,
    nextCheckpoint: 1,
    finished: false,
    finishTime: 0,
    lapTimes: [],
  };
}

function checkpointS(tracker, index) {
  return (tracker.trackLength * index) / CHECKPOINTS_PER_LAP;
}

// progressS is unwrapped distance; returns events: checkpoint, lap, finish.
export function stepLapTracker(tracker, progressS, raceTime) {
  const events = [];
  if (tracker.finished) return events;
  tracker.totalTime = raceTime;
  const lapBase = (tracker.lap - 1) * tracker.trackLength;
  const inLap = progressS - lapBase;
  while (
    tracker.nextCheckpoint < CHECKPOINTS_PER_LAP &&
    inLap >= checkpointS(tracker, tracker.nextCheckpoint)
  ) {
    tracker.checkpointsPassed += 1;
    events.push({ type: 'checkpoint', index: tracker.nextCheckpoint });
    tracker.nextCheckpoint += 1;
  }
  const lapComplete = inLap >= tracker.trackLength;
  const checkpointsOk = tracker.checkpointsPassed >= CHECKPOINTS_PER_LAP - 2;
  if (lapComplete && checkpointsOk) {
    const lapTime = raceTime - tracker.lapStartTime;
    tracker.lapTimes.push(lapTime);
    tracker.lastLapTime = lapTime;
    tracker.bestLapTime = Math.min(tracker.bestLapTime, lapTime);
    if (tracker.lap >= RACE_LAPS) {
      tracker.finished = true;
      tracker.finishTime = raceTime;
      events.push({ type: 'finish', time: raceTime, lapTime });
    } else {
      tracker.lap += 1;
      tracker.lapStartTime = raceTime;
      tracker.checkpointsPassed = 0;
      tracker.nextCheckpoint = 1;
      events.push({ type: 'lap', lap: tracker.lap, lapTime });
    }
  }
  return events;
}

export function lapLabel(tracker) {
  return `LAP ${Math.min(tracker.lap, RACE_LAPS)}/${RACE_LAPS}`;
}

// entries: [{ id, name, finishTime, progress }] -> ordered results with
// gaps behind the winner, e.g. +0.09s for a photo finish.
export function finishOrder(entries) {
  const sorted = [...entries].sort((a, b) => {
    const aDone = Number.isFinite(a.finishTime) && a.finishTime > 0;
    const bDone = Number.isFinite(b.finishTime) && b.finishTime > 0;
    if (aDone && bDone) return a.finishTime - b.finishTime;
    if (aDone) return -1;
    if (bDone) return 1;
    return b.progress - a.progress;
  });
  const winnerTime = sorted.length > 0 ? sorted[0].finishTime : 0;
  return sorted.map((entry, index) => ({
    ...entry,
    place: index + 1,
    gapSeconds: index === 0 ? 0 : entry.finishTime - winnerTime,
    gapLabel: index === 0 ? formatRaceTime(entry.finishTime) : formatGap(entry.finishTime - winnerTime),
  }));
}

export function ordinal(place) {
  if (place === 1) return '1ST';
  if (place === 2) return '2ND';
  if (place === 3) return '3RD';
  return `${place}TH`;
}
