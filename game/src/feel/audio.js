// Procedural WebAudio: engine hum follows speed, drift tyres sing by
// tier, boost whooshes, items chirp and the finish plays a short
// fanfare. Everything is synthesised, no audio files, and the context
// only starts after a user gesture.

export const AUDIO_SPEC = {
  masterGain: 0.32,
  engineBaseHz: 72,
  engineTopHz: 238,
  driftTierHz: [0, 880, 1174, 1568],
  fanfareNotesHz: [523.25, 659.25, 783.99, 1046.5],
  fanfareNoteSeconds: 0.16,
};

export function createAudioState() {
  return {
    context: null,
    master: null,
    engineOsc: null,
    engineGain: null,
    driftOsc: null,
    driftGain: null,
    started: false,
    muted: false,
  };
}

export function startProceduralAudio(state) {
  if (state.started) return true;
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    state.context = new AudioCtor();
    state.master = state.context.createGain();
    state.master.gain.value = AUDIO_SPEC.masterGain;
    state.master.connect(state.context.destination);

    state.engineOsc = state.context.createOscillator();
    state.engineOsc.type = 'sawtooth';
    state.engineGain = state.context.createGain();
    state.engineGain.gain.value = 0;
    const engineFilter = state.context.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 640;
    state.engineOsc.connect(engineFilter);
    engineFilter.connect(state.engineGain);
    state.engineGain.connect(state.master);
    state.engineOsc.start();

    state.driftOsc = state.context.createOscillator();
    state.driftOsc.type = 'triangle';
    state.driftGain = state.context.createGain();
    state.driftGain.gain.value = 0;
    state.driftOsc.connect(state.driftGain);
    state.driftGain.connect(state.master);
    state.driftOsc.start();

    state.started = true;
    return true;
  } catch (err) {
    state.started = false;
    return false;
  }
}

export function updateEngineAudio(state, speedFraction, boosting) {
  if (!state.started || state.muted) return;
  try {
    const hz = AUDIO_SPEC.engineBaseHz
      + speedFraction * (AUDIO_SPEC.engineTopHz - AUDIO_SPEC.engineBaseHz)
      + (boosting ? 34 : 0);
    state.engineOsc.frequency.setTargetAtTime(
      hz, state.context.currentTime, 0.05);
    state.engineGain.gain.setTargetAtTime(
      0.05 + speedFraction * 0.06, state.context.currentTime, 0.08);
  } catch (err) {
    state.muted = true;
  }
}

export function updateDriftAudio(state, driftTier) {
  if (!state.started || state.muted) return;
  try {
    const hz = AUDIO_SPEC.driftTierHz[driftTier] || 0;
    state.driftOsc.frequency.setTargetAtTime(
      Math.max(40, hz), state.context.currentTime, 0.03);
    state.driftGain.gain.setTargetAtTime(
      driftTier > 0 ? 0.028 + driftTier * 0.012 : 0,
      state.context.currentTime, 0.04);
  } catch (err) {
    state.muted = true;
  }
}

function playTone(state, hz, seconds, type, gainValue, delaySeconds) {
  if (!state.started || state.muted) return;
  try {
    const startAt = state.context.currentTime + (delaySeconds || 0);
    const osc = state.context.createOscillator();
    const gain = state.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, startAt);
    gain.gain.setValueAtTime(gainValue, startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + seconds);
    osc.connect(gain);
    gain.connect(state.master);
    osc.start(startAt);
    osc.stop(startAt + seconds + 0.02);
  } catch (err) {
    state.muted = true;
  }
}

export function playBoostWhoosh(state) {
  playTone(state, 392, 0.34, 'sawtooth', 0.06, 0);
  playTone(state, 784, 0.3, 'triangle', 0.05, 0.05);
}

export function playItemPickupChirp(state) {
  playTone(state, 987.77, 0.12, 'square', 0.035, 0);
  playTone(state, 1318.5, 0.16, 'square', 0.035, 0.09);
}

export function playCrateStackThock(state, crateCount) {
  playTone(state, 196 + crateCount * 24, 0.14, 'triangle', 0.07, 0);
}

export function playTowerToppleCrash(state) {
  playTone(state, 130.81, 0.42, 'sawtooth', 0.08, 0);
  playTone(state, 98, 0.5, 'triangle', 0.07, 0.08);
}

export function playFinishFanfare(state) {
  AUDIO_SPEC.fanfareNotesHz.forEach((hz, index) => {
    playTone(state, hz, 0.34, 'triangle', 0.07,
      index * AUDIO_SPEC.fanfareNoteSeconds);
  });
}

export function playCountdownBeep(state, isGo) {
  playTone(state, isGo ? 1046.5 : 523.25, isGo ? 0.42 : 0.18,
    'square', 0.045, 0);
}
