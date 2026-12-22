// TUMPUK checkpoints: twelve gates around every lap stop corner
// cutting. A lap only counts when gates are crossed in order; a
// legal shortcut may skip at most one gate, never two.

export const CHECKPOINT_COUNT = 12;
export const MAX_GATE_SKIP = 1;

export function checkpointFractions() {
  const out = [];
  for (let i = 0; i < CHECKPOINT_COUNT; i += 1) {
    out.push(i / CHECKPOINT_COUNT);
  }
  return out;
}

export function createLapTracker(totalLaps = 3) {
  return {
    lap: 1,
    totalLaps,
    nextGate: 1, // gate 0 is the start line itself
    gatesThisLap: 1,
    finished: false,
    lapTimes: [],
    lapStartTick: 0,
  };
}

function gateIndexAt(sFrac) {
  const wrapped = ((sFrac % 1) + 1) % 1;
  return Math.floor(wrapped * CHECKPOINT_COUNT) % CHECKPOINT_COUNT;
}

// Feed the kart's spline fraction each tick. Returns an event string:
// 'gate', 'shortcut-skip', 'lap', 'finish', 'wrong-way' or 'none'.
export function advanceCheckpoint(tracker, sFrac, tick = 0) {
  if (tracker.finished) return 'none';
  const gate = gateIndexAt(sFrac);
  if (gate === tracker.nextGate) {
    tracker.gatesThisLap += 1;
    tracker.nextGate = (tracker.nextGate + 1) % CHECKPOINT_COUNT;
    if (gate === 0) return completeLap(tracker, tick);
    return 'gate';
  }
  const skipGate = (tracker.nextGate + MAX_GATE_SKIP) % CHECKPOINT_COUNT;
  if (gate === skipGate && tracker.nextGate !== 0) {
    // Legal shortcut: one gate skipped, lap stays valid.
    tracker.gatesThisLap += 1;
    tracker.nextGate = (gate + 1) % CHECKPOINT_COUNT;
    return 'shortcut-skip';
  }
  const behind = (tracker.nextGate + CHECKPOINT_COUNT - 2) % CHECKPOINT_COUNT;
  if (gate === behind) return 'wrong-way';
  return 'none';
}

function completeLap(tracker, tick) {
  const valid = validateLap(tracker);
  tracker.lapTimes.push(tick - tracker.lapStartTick);
  tracker.lapStartTick = tick;
  tracker.gatesThisLap = 1;
  if (!valid) return 'lap-invalid';
  if (tracker.lap >= tracker.totalLaps) {
    tracker.finished = true;
    return 'finish';
  }
  tracker.lap += 1;
  return 'lap';
}

// A lap is valid with at least 11 of 12 gates (one shortcut skip).
export function validateLap(tracker) {
  return tracker.gatesThisLap >= CHECKPOINT_COUNT - MAX_GATE_SKIP;
}

export function lapLabel(tracker) {
  const shown = Math.min(tracker.lap, tracker.totalLaps);
  return `LAP ${shown}/${tracker.totalLaps}`;
}

// Progress 0..1 through the whole race, for standings and rubber-band.
export function raceProgress(tracker, sFrac) {
  const wrapped = ((sFrac % 1) + 1) % 1;
  const done = (tracker.lap - 1 + wrapped) / tracker.totalLaps;
  return tracker.finished ? 1 : Math.min(1, Math.max(0, done));
}

// True when crossing the line now would finish the race in first
// place contention: final lap, last two gates already cleared.
export function isFinalStretch(tracker) {
  return (
    !tracker.finished &&
    tracker.lap === tracker.totalLaps &&
    tracker.nextGate >= CHECKPOINT_COUNT - 2
  );
}
