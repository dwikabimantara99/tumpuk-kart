// Pooled particle data for drift sparks, boost flames, crate splinters
// and finish confetti. Pure numbers only; the renderer reads positions,
// sizes and colours from the pool each frame. No allocation in the loop.

export const PARTICLE_SPEC = {
  poolSize: 720,
  gravity: -9.8,
  driftSparkLifeSeconds: 0.42,
  confettiLifeSeconds: 2.4,
  splinterLifeSeconds: 0.9,
  flameLifeSeconds: 0.3,
};

export function createParticlePool() {
  const pool = [];
  for (let i = 0; i < PARTICLE_SPEC.poolSize; i += 1) {
    pool.push({
      alive: false, kind: 'spark',
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
      life: 0, maxLife: 1, size: 0.1, color: 0xffffff, spin: 0,
    });
  }
  return { pool, cursor: 0, aliveCount: 0 };
}

function nextParticle(state) {
  for (let step = 0; step < PARTICLE_SPEC.poolSize; step += 1) {
    const index = (state.cursor + step) % PARTICLE_SPEC.poolSize;
    if (!state.pool[index].alive) {
      state.cursor = index + 1;
      return state.pool[index];
    }
  }
  const recycled = state.pool[state.cursor % PARTICLE_SPEC.poolSize];
  state.cursor += 1;
  return recycled;
}

export function emitParticle(state, kind, x, y, z, vx, vy, vz, life, size, color) {
  const particle = nextParticle(state);
  particle.alive = true;
  particle.kind = kind;
  particle.x = x; particle.y = y; particle.z = z;
  particle.vx = vx; particle.vy = vy; particle.vz = vz;
  particle.life = life;
  particle.maxLife = life;
  particle.size = size;
  particle.color = color;
  particle.spin = (x * 12.9898 + z * 78.233) % 6.283;
  return particle;
}

export function emitDriftSparks(state, x, y, z, dirX, dirZ, tierColor, count, seed) {
  for (let i = 0; i < count; i += 1) {
    const jitter = Math.sin(seed * 91.7 + i * 37.3) * 1.6;
    emitParticle(state, 'spark', x, y + 0.12, z,
      dirX * (2.2 + jitter) + jitter * 0.7,
      1.4 + Math.abs(jitter) * 0.9,
      dirZ * (2.2 - jitter) - jitter * 0.7,
      PARTICLE_SPEC.driftSparkLifeSeconds, 0.09, tierColor);
  }
}

export function emitBoostFlames(state, x, y, z, dirX, dirZ, count, seed) {
  for (let i = 0; i < count; i += 1) {
    const jitter = Math.cos(seed * 57.1 + i * 23.9) * 0.5;
    emitParticle(state, 'flame', x, y, z,
      dirX * 7 + jitter, 0.4 + jitter * 0.3, dirZ * 7 - jitter,
      PARTICLE_SPEC.flameLifeSeconds, 0.22, i % 2 ? 0xff8a2e : 0xffd23e);
  }
}

export function emitCrateSplinters(state, x, y, z, count, seed) {
  const colors = [0xd94f30, 0xe8a13a, 0x3f9e57, 0x2e7fc2];
  for (let i = 0; i < count; i += 1) {
    const angle = seed + i * 2.39996;
    emitParticle(state, 'splinter', x, y, z,
      Math.sin(angle) * 3.4, 3.2 + (i % 4), Math.cos(angle) * 3.4,
      PARTICLE_SPEC.splinterLifeSeconds, 0.16, colors[i % colors.length]);
  }
}

export function emitFinishConfetti(state, x, y, z, count, seed) {
  const colors = [0xff3fd4, 0x35e0ff, 0xffd23e, 0x3f9e57, 0xff8a2e];
  for (let i = 0; i < count; i += 1) {
    const angle = seed * 3.1 + i * 2.39996;
    emitParticle(state, 'confetti',
      x + Math.sin(angle) * 2.4, y + 2.6 + (i % 5) * 0.3,
      z + Math.cos(angle) * 2.4,
      Math.sin(angle) * 1.2, 1.1, Math.cos(angle) * 1.2,
      PARTICLE_SPEC.confettiLifeSeconds, 0.14, colors[i % colors.length]);
  }
}

export function stepParticles(state, dt) {
  let alive = 0;
  for (const particle of state.pool) {
    if (!particle.alive) continue;
    particle.life -= dt;
    if (particle.life <= 0) {
      particle.alive = false;
      continue;
    }
    const gravityScale = particle.kind === 'confetti' ? 0.32
      : particle.kind === 'flame' ? 0.05 : 1;
    particle.vy += PARTICLE_SPEC.gravity * gravityScale * dt;
    if (particle.kind === 'confetti') {
      particle.vx += Math.sin(particle.spin + particle.life * 6) * dt * 1.6;
    }
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.z += particle.vz * dt;
    if (particle.y < 0.05 && particle.kind !== 'flame') {
      particle.y = 0.05;
      particle.vy = Math.abs(particle.vy) * 0.35;
    }
    alive += 1;
  }
  state.aliveCount = alive;
  return state;
}

export function particleFade(particle) {
  if (!particle.alive) return 0;
  return Math.max(0, Math.min(1, particle.life / particle.maxLife));
}
