// Starting grid and countdown: eight karts in a staggered 2x4 formation
// behind the line, three lights, then GO. Holding throttle in the sweet
// spot as the last light falls earns a launch boost; jumping early bogs
// the kart down instead of disqualifying anyone.

export const GRID_COLUMNS = 2;
export const GRID_ROWS = 4;
export const COUNTDOWN_STEP = 0.85; // seconds per light
export const LAUNCH_WINDOW = 0.22; // seconds around GO that count as perfect
export const LAUNCH_BOOST_POWER = 0.32;
export const LAUNCH_BOOST_SECONDS = 1.4;

export function gridSlot(position) {
  const row = Math.floor(position / GRID_COLUMNS);
  const column = position % GRID_COLUMNS;
  return {
    position,
    row,
    column,
    lateral: column === 0 ? -3.1 : 3.1,
    sOffset: -row * 7 - column * 2.2,
    heading: 0,
  };
}

export function fullGrid(count) {
  const slots = [];
  for (let i = 0; i < count; i += 1) slots.push(gridSlot(i));
  return slots;
}

export function createCountdown() {
  return {
    phase: 'lights', // lights -> go -> done
    elapsed: 0,
    lightsLit: 0,
    goAt: COUNTDOWN_STEP * 3,
    throttleHeldSince: null,
    jumpedStart: false,
  };
}

// Returns events that fired this step so audio/HUD can react exactly once.
export function stepCountdown(countdown, throttle, dt) {
  const events = [];
  if (countdown.phase === 'done') return events;
  countdown.elapsed += dt;
  if (throttle > 0.6 && countdown.throttleHeldSince === null) {
    countdown.throttleHeldSince = countdown.elapsed;
  }
  if (throttle <= 0.2) countdown.throttleHeldSince = null;
  const shouldLight = Math.min(3, Math.floor(countdown.elapsed / COUNTDOWN_STEP) + 1);
  while (countdown.lightsLit < shouldLight && countdown.elapsed < countdown.goAt) {
    countdown.lightsLit += 1;
    events.push({ type: 'light', count: countdown.lightsLit });
  }
  if (countdown.phase === 'lights' && countdown.elapsed >= countdown.goAt) {
    countdown.phase = 'go';
    events.push({ type: 'go' });
    const held = countdown.throttleHeldSince;
    if (held !== null && held < countdown.goAt - LAUNCH_WINDOW) {
      countdown.jumpedStart = true;
      events.push({ type: 'jumpedStart' });
    } else if (held !== null && held >= countdown.goAt - LAUNCH_WINDOW) {
      events.push({ type: 'launchBoost', power: LAUNCH_BOOST_POWER, seconds: LAUNCH_BOOST_SECONDS });
    }
  }
  if (countdown.phase === 'go' && countdown.elapsed > countdown.goAt + 1.2) {
    countdown.phase = 'done';
    events.push({ type: 'countdownDone' });
  }
  return events;
}

export function countdownLabel(countdown) {
  if (countdown.phase === 'go' || countdown.phase === 'done') return 'GO!';
  const remaining = Math.max(1, 3 - countdown.lightsLit + 1);
  return String(remaining);
}

export function lightsState(countdown) {
  return [1, 2, 3].map((n) => ({
    index: n,
    lit: countdown.phase !== 'lights' || countdown.lightsLit >= n,
    color: countdown.phase === 'lights' ? '#e23b2e' : '#22c55e',
  }));
}

// AI launch quality: seeded per racer so the grid never leaves as one blob.
export function aiLaunchDelay(seedValue) {
  const frac = Math.abs(Math.sin(seedValue * 127.1) * 43758.5453) % 1;
  return 0.08 + frac * 0.42;
}
