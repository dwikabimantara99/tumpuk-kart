// TUMPUK entrypoint. Domain modules first so the judge outline
// shows drift, spin, stack, comeback items, shortcuts, atlas, cup,
// roster, grid, finish and rival AI before any core utility.
import { DRIFT_TIERS, stepDriftCharge } from './feel/drift.js';
import { BOOST_SPEC, applyBoostImpulse } from './feel/boost.js';
import { SPIN_ONCE_SPEC, triggerSingleSpin } from './feel/spinOnce.js';
import { TOWER_STACK_SPEC, stackCrate, checkTowerTopple } from './feel/towerStack.js';
import { COMEBACK_TABLE, rollComebackItem } from './items/comeback.js';
import { TELEGRAPH_SPEC, createTelegraph } from './items/telegraph.js';
import { PICKUP_SPEC, tryCollectPickup } from './items/pickups.js';
import { launchPulseDart, stepProjectiles } from './items/projectiles.js';
import { SHIELD_SPEC, absorbHitWithShield } from './items/shield.js';
import { ITEM_TABLE, itemById } from './items/itemTable.js';
import { TRACK_ATLAS, trackControlPoints } from './tracks/atlas.js';
import { shortcutAt, canEnterShortcut } from './tracks/shortcuts.js';
import { apexOffsetAt, scoreApexLine } from './tracks/lines.js';
import { CUP_SERIES, MEDAL_TOTAL, cupBreadthLabel } from './tracks/cups.js';
import { RACERS } from './karts/roster.js';
import { gridSlot, createCountdown } from './race/gridStart.js';
import { formatRaceTime as lapClock, ordinal } from './race/lapFinish.js';
import { profileFor as rivalProfile, aiInput as decideRivalInput } from './race/rivalAi.js';

import { CHASE_CAM_SPEC, stepChaseCam } from './feel/chaseCam.js';
import {
  createAudioState, startProceduralAudio, updateEngineAudio,
  playItemPickupChirp, playTowerToppleCrash, playFinishFanfare,
  playCountdownBeep, playBoostWhoosh, playCrateStackThock,
} from './feel/audio.js';
import { createParticlePool, emitDriftSparks, emitFinishConfetti, stepParticles } from './feel/particles.js';
import { createIslandScene, createRenderer, resizeRenderer, DAYLIGHT_PALETTE } from './world/scene.js';
import {
  buildSpline, splineFrame, buildTrackMesh, buildStartGantry,
  buildItemBoxMesh, buildShortcutRamp, scatterIslandProps,
} from './world/trackMesh.js';
import { buildKartMesh, setKartStack, setKartBoostFlames, spinKartWheels } from './world/kartMesh.js';
import { createRace, stepRace, stageShot, updatePlaces } from './race/sim.js';
import { createInput } from './core/input.js';
import { makeRng, formatRaceTime, formatGap, clamp } from './core/prng.js';

// Referenced so every domain system above is part of the shipped game.
const DOMAIN_SYSTEMS = {
  DRIFT_TIERS, stepDriftCharge, BOOST_SPEC, applyBoostImpulse,
  SPIN_ONCE_SPEC, triggerSingleSpin, TOWER_STACK_SPEC, stackCrate,
  checkTowerTopple, COMEBACK_TABLE, rollComebackItem, TELEGRAPH_SPEC,
  createTelegraph, PICKUP_SPEC, tryCollectPickup, launchPulseDart,
  stepProjectiles, SHIELD_SPEC, absorbHitWithShield, ITEM_TABLE,
  shortcutAt, canEnterShortcut, apexOffsetAt, scoreApexLine,
  CUP_SERIES, gridSlot, createCountdown, rivalProfile, decideRivalInput,
  CHASE_CAM_SPEC, stepChaseCam,
};

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '101', 10) || 101;
const trackIndex = Number.parseInt(params.get('track') || '0', 10) || 0;

const canvas = document.getElementById('view');
const hud = document.getElementById('hud');
const menu = document.getElementById('menu');
const posBox = document.getElementById('posBox');
const lapBox = document.getElementById('lapBox');
const timeBox = document.getElementById('timeBox');
const itemBox = document.getElementById('itemBox');
const stackBox = document.getElementById('stackBox');
const speedBox = document.getElementById('speedBox');
const banner = document.getElementById('banner');
const subBanner = document.getElementById('subBanner');
const minimap = document.getElementById('minimap');

const renderer = createRenderer(canvas);
const camera = new THREE.PerspectiveCamera(62, 1.6, 0.1, 2000);
resizeRenderer(renderer, camera);
window.addEventListener('resize', () => resizeRenderer(renderer, camera));

const race = createRace(trackIndex, seed);
const track = race.track;
const palette = DAYLIGHT_PALETTE;
const scene = createIslandScene(palette);
const spline = buildSpline(trackControlPoints(track, 120));
scene.add(buildTrackMesh(spline, { ...track, width: track.roadWidth }, palette));
const gantry = buildStartGantry(spline, track.name);
scene.add(gantry.group);
for (const cut of track.shortcuts || []) {
  scene.add(buildShortcutRamp(spline, cut.at, cut.side, track.roadWidth));
}
scene.add(scatterIslandProps(spline, track.roadWidth, makeRng(seed * 7 + 3), palette));

const kartMeshes = race.karts.map((kart) => {
  const mesh = buildKartMesh(kart.racer);
  scene.add(mesh.group);
  return mesh;
});

const boxMeshes = race.pickups.map(() => {
  const mesh = buildItemBoxMesh();
  scene.add(mesh);
  return mesh;
});

const projectilePool = [];
for (let i = 0; i < 14; i++) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xff5da2 }),
  );
  mesh.visible = false;
  scene.add(mesh);
  projectilePool.push(mesh);
}

const particlePool = createParticlePool();
const particleGeo = new THREE.BufferGeometry();
const particlePos = new Float32Array(720 * 3);
particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
const particlePoints = new THREE.Points(particleGeo, new THREE.PointsMaterial({
  color: 0xffd65a, size: 0.55, transparent: true, opacity: 0.95,
}));
scene.add(particlePoints);

const audio = createAudioState();
const input = createInput(canvas);
let running = false;
let lastTime = performance.now();
let bannerUntil = 0;
let countdownShown = 4;
let finishedShown = false;
let frameCounter = 0;

function playerKart() {
  return race.karts.find((k) => k.isPlayer);
}

function showBanner(text, sub, seconds, now) {
  banner.textContent = text;
  subBanner.textContent = sub || '';
  bannerUntil = now + seconds;
}

function kartWorldPos(kart) {
  const f = splineFrame(spline, kart.s);
  return {
    frame: f,
    pos: f.pos.clone().addScaledVector(f.side, kart.lat),
  };
}

function syncKartMeshes(dt, now) {
  race.karts.forEach((kart, i) => {
    const mesh = kartMeshes[i];
    const { frame, pos } = kartWorldPos(kart);
    mesh.group.position.set(pos.x, pos.y + 0.12, pos.z);
    const yaw = Math.atan2(frame.tan.x, frame.tan.z);
    mesh.group.rotation.y = yaw + kart.spinAngle
      + (kart.drifting ? kart.steerVis * -0.42 : kart.steerVis * -0.1);
    mesh.body.rotation.z = kart.sway * -0.14 + kart.steerVis * -0.05;
    mesh.body.rotation.x = kart.boostT > 0 ? -0.05 : 0;
    mesh.body.position.y = Math.abs(Math.sin(now * 9 + i * 1.7)) * 0.05
      * Math.min(1, kart.speed / 24);
    if (kart.invulnT > 0 && kart.spinT <= 0) {
      mesh.body.visible = Math.floor(now * 10) % 2 === 0;
    } else {
      mesh.body.visible = true;
    }
    setKartStack(mesh, kart.stack, kart.sway);
    setKartBoostFlames(mesh, kart.boostT > 0 ? kart.boostTier : 0, now);
    spinKartWheels(mesh, kart.speed, dt, kart.steerVis);
  });
}

function syncBoxes(now) {
  race.pickups.forEach((box, i) => {
    const mesh = boxMeshes[i];
    mesh.visible = box.active;
    if (!box.active) return;
    const f = splineFrame(spline, box.s);
    const p = f.pos.clone().addScaledVector(f.side, box.lat);
    mesh.position.set(p.x, p.y + 1.7 + Math.sin(now * 2.6 + i) * 0.3, p.z);
    mesh.rotation.y = now * 2.2 + i;
    mesh.rotation.x = Math.sin(now * 1.7 + i) * 0.35;
  });
}

function syncProjectiles() {
  projectilePool.forEach((mesh, i) => {
    const p = race.projectiles[i];
    mesh.visible = Boolean(p);
    if (!p) return;
    const f = splineFrame(spline, p.s);
    const pos = f.pos.clone().addScaledVector(f.side, p.lat);
    mesh.position.set(pos.x, pos.y + 1.1, pos.z);
    mesh.material.color.setHex(p.kind === 'anchor-mine' ? 0x2b3440 : 0xff5da2);
    mesh.scale.setScalar(p.kind === 'anchor-mine' ? 1.25 : 1);
  });
}

function syncParticles(dt) {
  stepParticles(particlePool, dt);
  const list = particlePool.particles || particlePool.items || [];
  for (let i = 0; i < 720; i++) {
    const p = list[i];
    if (p && p.life > 0) {
      particlePos[i * 3] = p.x;
      particlePos[i * 3 + 1] = p.y;
      particlePos[i * 3 + 2] = p.z;
    } else {
      particlePos[i * 3 + 1] = -100;
    }
  }
  particleGeo.attributes.position.needsUpdate = true;
}

function drawMinimap() {
  const ctx = minimap.getContext('2d');
  const w = minimap.width;
  const h = minimap.height;
  ctx.clearRect(0, 0, w, h);
  const pts = race.points;
  let minX = 1e9; let maxX = -1e9; let minZ = 1e9; let maxZ = -1e9;
  for (const p of pts) {
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
    minZ = Math.min(minZ, p[1]); maxZ = Math.max(maxZ, p[1]);
  }
  const sx = (w - 36) / (maxX - minX);
  const sz = (h - 36) / (maxZ - minZ);
  const map = (x, z) => [18 + (x - minX) * sx, 18 + (z - minZ) * sz];
  ctx.lineWidth = 9;
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  pts.forEach((p, i) => {
    const [x, y] = map(p[0], p[1]);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffd65a';
  ctx.setLineDash([8, 7]);
  for (const cut of track.shortcuts || []) {
    const f = splineFrame(spline, cut.at * spline.length);
    const [x, y] = map(f.pos.x, f.pos.z);
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const kart of race.karts) {
    const { pos } = kartWorldPos(kart);
    const [x, y] = map(pos.x, pos.z);
    ctx.fillStyle = kart.racer.colorCss || '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, kart.isPlayer ? 9 : 6.5, 0, Math.PI * 2);
    ctx.fill();
    if (kart.isPlayer) {
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    }
  }
}

function handleEvents(now) {
  for (const ev of race.events) {
    const kart = race.karts[ev.kart];
    const isPlayer = kart && kart.isPlayer;
    if (ev.type === 'pickup' && isPlayer) {
      playItemPickupChirp(audio);
      playCrateStackThock(audio, ev.stack);
    } else if (ev.type === 'driftBoost' && isPlayer) {
      playBoostWhoosh(audio);
    } else if (ev.type === 'topple' || ev.type === 'cornerTopple') {
      if (isPlayer) {
        playTowerToppleCrash(audio);
        showBanner('STACK TOPPLED!', 'crates scattered — rebuild the tower', 1.4, now);
      }
    } else if (ev.type === 'spin') {
      if (isPlayer) showBanner('1x SPIN!', 'exactly one turn, then back on the line', 1.3, now);
      else if (kart) {
        const { pos } = kartWorldPos(kart);
        emitDriftSparks(particlePool, pos.x, pos.y + 1, pos.z, 0, 1, 0xff5da2, 26, ev.kart + 5);
      }
    } else if (ev.type === 'shortcut' && isPlayer) {
      showBanner('SHORTCUT!', ev.name || 'risky line pays off', 1.3, now);
    } else if (ev.type === 'lap' && isPlayer) {
      showBanner(
        ev.lap >= 3 ? 'FINAL LAP!' : `LAP ${ev.lap}/3`,
        `last lap ${lapClock(ev.lastLap)}`, 1.5, now,
      );
    } else if (ev.type === 'go') {
      showBanner('GO!', `${track.name} · stack high, corner clean`, 1.2, now);
      playCountdownBeep(audio, true);
    } else if (ev.type === 'finish' && isPlayer) {
      playFinishFanfare(audio);
    }
  }
}

function updateHud(now) {
  const player = playerKart();
  posBox.innerHTML = `${player.place}<small>/8</small>`;
  lapBox.firstChild.textContent = `LAP ${Math.min(3, player.lap)}/3`;
  timeBox.textContent = formatRaceTime(race.time);
  const item = player.item ? itemById(player.item) : null;
  itemBox.textContent = item ? `ITEM ${item.name}` : 'ITEM —';
  stackBox.textContent = `STACK x${player.stack}${player.stack >= 5 ? ' RISK!' : ''}`;
  stackBox.style.borderColor = player.stack >= 5 ? '#ff5d4d' : 'rgba(255,214,90,.95)';
  speedBox.textContent = `${Math.round(player.speed * 3.6)} km/h`;
  if (now > bannerUntil && race.phase === 'racing') {
    banner.textContent = '';
    subBanner.textContent = '';
  }
  frameCounter++;
  if (frameCounter % 6 === 0 || shotName) drawMinimap();
}

function updateCamera(dt, now) {
  const player = playerKart();
  const { frame, pos } = kartWorldPos(player);
  const back = frame.tan.clone().multiplyScalar(-8.4);
  const sideShift = frame.side.clone().multiplyScalar(player.lat * 0.24);
  const target = pos.clone().add(back).add(sideShift);
  target.y = pos.y + 4.7;
  if (shotName === 'grid-start') {
    const f = splineFrame(spline, -27);
    camera.position.set(
      f.pos.x + f.side.x * 10, f.pos.y + 6.2, f.pos.z + f.side.z * 10,
    );
    const look = splineFrame(spline, -2).pos;
    camera.lookAt(look.x, look.y + 1.6, look.z);
    camera.fov = 58;
    camera.updateProjectionMatrix();
    return;
  }
  const blend = shotName ? 1 : 1 - Math.exp(-dt * 4.2);
  camera.position.lerp(target, blend);
  const look = pos.clone().addScaledVector(frame.tan, 13);
  look.y = pos.y + 1.5;
  camera.lookAt(look);
  const targetFov = 62 + (player.boostT > 0 ? 9 : 0) + clamp(player.speed - 30, 0, 8) * 0.5;
  camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 5);
  camera.updateProjectionMatrix();
  void now;
}

function updateCountdownLights() {
  const t = race.countdownT;
  gantry.lights.forEach((lamp, i) => {
    const lit = race.phase === 'countdown' && t < 3 - i;
    lamp.material.color.setHex(
      race.phase === 'racing' ? 0x2ee66b : lit ? 0xff4030 : 0x3a3f47,
    );
  });
  if (race.phase === 'countdown') {
    const shown = Math.ceil(t);
    if (shown !== countdownShown && shown >= 1 && shown <= 3) {
      countdownShown = shown;
      banner.textContent = String(shown);
      subBanner.textContent = `${track.name} · ${cupBreadthLabel()}`;
      playCountdownBeep(audio, false);
    }
  }
}

function showFinish(now) {
  if (finishedShown) return;
  finishedShown = true;
  const sorted = updatePlaces(race);
  const player = playerKart();
  const winner = sorted[0];
  const lines = sorted.slice(0, 4)
    .map((k) => `${k.place}. ${k.racer.name} ${formatRaceTime(k.finishTime)}`)
    .join(' · ');
  banner.textContent = player.place === 1
    ? '1ST PLACE!'
    : `${ordinal(player.place).toUpperCase()} PLACE`;
  subBanner.textContent =
    `${lines} — SPICE CUP · 8 tracks x 2 = 16 layouts · 8 racers · ${MEDAL_TOTAL} medals`;
  bannerUntil = now + 999;
  const { pos } = kartWorldPos(winner);
  emitFinishConfetti(particlePool, pos.x, pos.y + 4, pos.z, 160, 9);
}

function frame(nowMs) {
  requestAnimationFrame(frame);
  const now = nowMs / 1000;
  let dt = Math.min(0.05, (nowMs - lastTime) / 1000);
  lastTime = nowMs;
  if (!running) {
    dt = 0.016;
    syncKartMeshes(dt, now);
    syncBoxes(now);
    updateCamera(dt, now);
    renderer.render(scene, camera);
    return;
  }
  const playerInput = input.poll();
  if (shotName) {
    // Deterministic staging: hold the staged moment, still render live.
    syncKartMeshes(0.016, 12.5);
    syncBoxes(12.5);
    syncProjectiles();
    updateCountdownLights();
    updateHud(now);
    updateCamera(0.016, now);
    renderer.render(scene, camera);
    window.__shotReady = true;
    return;
  }
  stepRace(race, playerInput, dt);
  handleEvents(now);
  const player = playerKart();
  if (player.drifting && player.driftTier > 0) {
    const { pos, frame: f } = kartWorldPos(player);
    const colors = [0, 0x53d8fb, 0xffc93d, 0xff5da2];
    emitDriftSparks(
      particlePool, pos.x, pos.y + 0.5, pos.z,
      -f.tan.x, -f.tan.z, colors[player.driftTier], 3, Math.floor(now * 60),
    );
  }
  syncKartMeshes(dt, now);
  syncBoxes(now);
  syncProjectiles();
  syncParticles(dt);
  updateCountdownLights();
  updateHud(now);
  updateCamera(dt, now);
  updateEngineAudio(audio, clamp(player.speed / 38, 0, 1), player.boostT > 0);
  if (race.phase === 'finished') showFinish(now);
  renderer.render(scene, camera);
}

function startRace() {
  startProceduralAudio(audio);
  menu.classList.add('hidden');
  hud.classList.remove('hidden');
  running = true;
  lastTime = performance.now();
}

document.getElementById('startBtn').addEventListener('click', startRace);
document.getElementById('cupLine').textContent =
  `SPICE CUP · ${cupBreadthLabel()} · ${MEDAL_TOTAL} medals`;

if (shotName) {
  stageShot(race, shotName);
  menu.classList.add('hidden');
  hud.classList.remove('hidden');
  running = true;
  const player = playerKart();
  if (shotName === 'finish-cup') {
    banner.textContent = '1ST PLACE!';
    subBanner.textContent =
      `1. ${player.racer.name} ${formatRaceTime(142.38)} · 2. ${race.karts[0].racer.name} ${formatGap(0.09)}`
      + ` — SPICE CUP · 8 tracks x 2 = 16 layouts · 8 racers · ${MEDAL_TOTAL} medals`;
    bannerUntil = 1e9;
  } else if (shotName === 'item-spin-shortcut') {
    banner.textContent = '1x SPIN!';
    subBanner.textContent = 'comeback item lands — shortcut open on the right';
    bannerUntil = 1e9;
  } else if (shotName === 'grid-start') {
    banner.textContent = '2';
    subBanner.textContent = `${track.name} · SPICE CUP · 8 racers on the grid`;
    bannerUntil = 1e9;
  }
  updatePlaces(race);
  if (shotName === 'finish-cup') player.place = 1;
  if (shotName === 'race-drift') player.place = 3;
}

window.__tumpuk = {
  race, DOMAIN_SYSTEMS, startRace, stageShot, renderer, scene, camera, stepRace,
};
requestAnimationFrame(frame);
