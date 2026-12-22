// Track ribbon with sharp kerbs, edge walls, start gantry, item
// boxes, shortcut ramps and island props. Built from the same spline
// the simulation drives on, so what you see is what you race.

export function buildSpline(points) {
  const vectors = points.map((p) => new THREE.Vector3(p[0], p[2] || 0, p[1]));
  const curve = new THREE.CatmullRomCurve3(vectors, true, 'catmullrom', 0.6);
  const length = curve.getLength();
  const samples = [];
  const count = 720;
  for (let i = 0; i < count; i++) {
    const u = i / count;
    const pos = curve.getPointAt(u);
    const tan = curve.getTangentAt(u);
    tan.y = 0;
    tan.normalize();
    samples.push({ pos, tan, side: new THREE.Vector3(-tan.z, 0, tan.x) });
  }
  return { curve, length, samples };
}

export function splineFrame(spline, s) {
  const wrapped = ((s % spline.length) + spline.length) % spline.length;
  const u = wrapped / spline.length;
  const idx = Math.floor(u * spline.samples.length) % spline.samples.length;
  const sample = spline.samples[idx];
  return { pos: sample.pos, tan: sample.tan, side: sample.side, u };
}

function ribbonGeometry(spline, width, yOffset, segments, lateralCenter = 0) {
  const positions = [];
  const colors = [];
  const indices = [];
  const color = new THREE.Color(0xffffff);
  for (let i = 0; i <= segments; i++) {
    const s = (i / segments) * spline.length;
    const f = splineFrame(spline, s);
    const left = f.pos.clone().addScaledVector(f.side, lateralCenter - width / 2);
    const right = f.pos.clone().addScaledVector(f.side, lateralCenter + width / 2);
    positions.push(left.x, left.y + yOffset, left.z, right.x, right.y + yOffset, right.z);
    colors.push(color.r, color.g, color.b, color.r, color.g, color.b);
    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function kerbGeometry(spline, halfWidth, segments, sideSign, colorA, colorB) {
  const positions = [];
  const colors = [];
  const indices = [];
  const a = new THREE.Color(colorA);
  const b = new THREE.Color(colorB);
  for (let i = 0; i <= segments; i++) {
    const s = (i / segments) * spline.length;
    const f = splineFrame(spline, s);
    const inner = f.pos.clone().addScaledVector(f.side, sideSign * halfWidth);
    const outer = f.pos.clone().addScaledVector(f.side, sideSign * (halfWidth + 1.1));
    positions.push(inner.x, inner.y + 0.06, inner.z, outer.x, outer.y + 0.16, outer.z);
    const c = Math.floor(i / 3) % 2 === 0 ? a : b;
    colors.push(c.r, c.g, c.b, c.r, c.g, c.b);
    if (i < segments) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildTrackMesh(spline, track, palette) {
  const group = new THREE.Group();
  const width = track.width || 15;
  const segments = 260;

  const apron = new THREE.Mesh(
    ribbonGeometry(spline, width + 7, -0.12, segments),
    new THREE.MeshLambertMaterial({ color: palette.sand }),
  );
  group.add(apron);

  const asphalt = new THREE.Mesh(
    ribbonGeometry(spline, width, 0, segments),
    new THREE.MeshLambertMaterial({ color: track.asphalt || 0x3c4654 }),
  );
  group.add(asphalt);

  const racingLine = new THREE.Mesh(
    ribbonGeometry(spline, 2.6, 0.03, segments),
    new THREE.MeshBasicMaterial({ color: 0x2c333e, transparent: true, opacity: 0.55 }),
  );
  group.add(racingLine);

  for (const sign of [-1, 1]) {
    const kerb = new THREE.Mesh(
      kerbGeometry(spline, width / 2, segments, sign, track.kerbA || 0xe8452c, track.kerbB || 0xffffff),
      new THREE.MeshLambertMaterial({ vertexColors: true }),
    );
    group.add(kerb);
  }

  const dashGeo = new THREE.BoxGeometry(0.42, 0.06, 2.4);
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const dashes = new THREE.InstancedMesh(dashGeo, dashMat, 90);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 90; i++) {
    const f = splineFrame(spline, (i / 90) * spline.length);
    q.setFromAxisAngle(up, Math.atan2(f.tan.x, f.tan.z));
    m.compose(
      new THREE.Vector3(f.pos.x, f.pos.y + 0.05, f.pos.z),
      q,
      new THREE.Vector3(1, 1, 1),
    );
    dashes.setMatrixAt(i, m);
  }
  group.add(dashes);

  const wallGeo = new THREE.BoxGeometry(0.7, 1.05, 4.6);
  const wallMat = new THREE.MeshLambertMaterial({ color: 0xf4f1e6, flatShading: true });
  const walls = new THREE.InstancedMesh(wallGeo, wallMat, 150);
  let wi = 0;
  for (let i = 0; i < 75; i++) {
    for (const sign of [-1, 1]) {
      const f = splineFrame(spline, (i / 75) * spline.length);
      const p = f.pos.clone().addScaledVector(f.side, sign * (width / 2 + 2.1));
      q.setFromAxisAngle(up, Math.atan2(f.tan.x, f.tan.z));
      m.compose(new THREE.Vector3(p.x, p.y + 0.5, p.z), q, new THREE.Vector3(1, 1, 1));
      walls.setMatrixAt(wi++, m);
    }
  }
  group.add(walls);
  return group;
}

export function buildStartGantry(spline, trackName) {
  const group = new THREE.Group();
  const f = splineFrame(spline, 0);
  const yaw = Math.atan2(f.tan.x, f.tan.z);
  group.position.copy(f.pos);
  group.rotation.y = yaw;
  const postMat = new THREE.MeshLambertMaterial({ color: 0x17324a, flatShading: true });
  for (const x of [-8.6, 8.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8.6, 0.9), postMat);
    post.position.set(x, 4.3, 0);
    group.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(18.4, 1.7, 1.1),
    new THREE.MeshLambertMaterial({ color: 0xe8452c, flatShading: true }));
  beam.position.y = 8.4;
  group.add(beam);

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e8452c';
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 72px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`START · ${trackName.toUpperCase()}`, 512, 68);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(17.6, 2.2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas) }),
  );
  sign.position.set(0, 8.4, 0.58);
  group.add(sign);

  const checker = document.createElement('canvas');
  checker.width = 256;
  checker.height = 64;
  const c2 = checker.getContext('2d');
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 16; x++) {
      c2.fillStyle = (x + y) % 2 ? '#14181f' : '#ffffff';
      c2.fillRect(x * 16, y * 16, 16, 16);
    }
  }
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(15, 3.2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(checker) }),
  );
  line.rotation.x = -Math.PI / 2;
  line.position.y = 0.07;
  group.add(line);

  const lights = [];
  for (let i = 0; i < 3; i++) {
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.52, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0x3a3f47 }),
    );
    lamp.position.set((i - 1) * 1.7, 6.7, 0.7);
    group.add(lamp);
    lights.push(lamp);
  }
  return { group, lights };
}

export function buildItemBoxMesh() {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.5, 1.5),
    new THREE.MeshBasicMaterial({ color: 0xffb703 }),
  );
  group.add(shell);
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55),
    new THREE.MeshBasicMaterial({ color: 0xe8452c }),
  );
  group.add(core);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.25, 0.09, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  ring.rotation.x = Math.PI / 2.4;
  group.add(ring);
  return group;
}

export function buildShortcutRamp(spline, frac, sideSign, width) {
  const f = splineFrame(spline, frac * spline.length);
  const group = new THREE.Group();
  const p = f.pos.clone().addScaledVector(f.side, sideSign * (width / 2 + 3.4));
  group.position.set(p.x, p.y, p.z);
  group.rotation.y = Math.atan2(f.tan.x, f.tan.z);
  const ramp = new THREE.Mesh(
    new THREE.BoxGeometry(6.5, 0.5, 13),
    new THREE.MeshLambertMaterial({ color: 0xb07a45, flatShading: true }),
  );
  ramp.position.y = 1.1;
  ramp.rotation.x = -0.24;
  group.add(ramp);
  for (let i = 0; i < 3; i++) {
    const chev = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 2.2, 4),
      new THREE.MeshBasicMaterial({ color: 0xffd65a }),
    );
    chev.rotation.x = Math.PI / 2;
    chev.rotation.y = Math.PI / 4;
    chev.position.set(0, 2.6 + i * 0.9, -3.4 + i * 3.2);
    group.add(chev);
  }
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(7.4, 1.1, 0.4),
    new THREE.MeshLambertMaterial({ color: 0x2e9e6b, flatShading: true }),
  );
  banner.position.set(0, 5.4, 4.5);
  group.add(banner);
  return group;
}

export function scatterIslandProps(spline, width, rng, palette) {
  const group = new THREE.Group();
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.45, 3.6, 7);
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x8a5a33, flatShading: true });
  const leafGeo = new THREE.ConeGeometry(2.5, 4.6, 8);
  const leafMat = new THREE.MeshLambertMaterial({ color: palette.grass, flatShading: true });
  const rockGeo = new THREE.DodecahedronGeometry(1.4);
  const rockMat = new THREE.MeshLambertMaterial({ color: palette.rock, flatShading: true });
  const lampGeo = new THREE.CylinderGeometry(0.14, 0.14, 4.4, 6);
  const lampMat = new THREE.MeshLambertMaterial({ color: 0x17324a });
  const bulbGeo = new THREE.SphereGeometry(0.42, 10, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  const count = 130;
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, count);
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 60);
  const lamps = new THREE.InstancedMesh(lampGeo, lampMat, 44);
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, 44);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (let i = 0; i < count; i++) {
    const f = splineFrame(spline, rng.next() * spline.length);
    const sign = rng.chance(0.5) ? -1 : 1;
    const dist = width / 2 + 6 + rng.next() * 42;
    const p = f.pos.clone().addScaledVector(f.side, sign * dist);
    const scale = 0.8 + rng.next() * 0.9;
    e.set(0, rng.next() * Math.PI * 2, 0);
    q.setFromEuler(e);
    m.compose(new THREE.Vector3(p.x, p.y + 1.8 * scale - 1.5, p.z), q,
      new THREE.Vector3(scale, scale, scale));
    trunks.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(p.x, p.y + (3.6 + 2.1) * scale - 1.5, p.z), q,
      new THREE.Vector3(scale, scale, scale));
    leaves.setMatrixAt(i, m);
  }
  for (let i = 0; i < 60; i++) {
    const f = splineFrame(spline, rng.next() * spline.length);
    const sign = rng.chance(0.5) ? -1 : 1;
    const p = f.pos.clone().addScaledVector(f.side, sign * (width / 2 + 4 + rng.next() * 30));
    const scale = 0.6 + rng.next() * 1.7;
    e.set(rng.next(), rng.next() * 3, rng.next());
    q.setFromEuler(e);
    m.compose(new THREE.Vector3(p.x, p.y + scale * 0.5 - 1.2, p.z), q,
      new THREE.Vector3(scale, scale, scale));
    rocks.setMatrixAt(i, m);
  }
  for (let i = 0; i < 44; i++) {
    const f = splineFrame(spline, (i / 44) * spline.length);
    const sign = i % 2 ? -1 : 1;
    const p = f.pos.clone().addScaledVector(f.side, sign * (width / 2 + 3.1));
    q.identity();
    m.compose(new THREE.Vector3(p.x, p.y + 2.2, p.z), q, new THREE.Vector3(1, 1, 1));
    lamps.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(p.x, p.y + 4.55, p.z), q, new THREE.Vector3(1, 1, 1));
    bulbs.setMatrixAt(i, m);
  }
  group.add(trunks, leaves, rocks, lamps, bulbs);
  return group;
}
