// Authored low-poly kart: chunky nose, exposed wheels, helmeted
// driver, rear spoiler and a LOW spice-crate rack. The stack stays
// under 1.2x kart height so it never hides the kart or the road.

const CRATE_COLORS = [0xd98a3d, 0xc94f38, 0xe8b13c, 0x7a9e43, 0xb565a7, 0x3d8fa8];

function box(w, h, d, color, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color, flatShading: true }),
  );
  mesh.position.set(x, y, z);
  return mesh;
}

function wheel(radius, width) {
  const group = new THREE.Group();
  const tyre = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 14),
    new THREE.MeshLambertMaterial({ color: 0x23272e, flatShading: true }),
  );
  tyre.rotation.z = Math.PI / 2;
  group.add(tyre);
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.45, radius * 0.45, width + 0.04, 10),
    new THREE.MeshBasicMaterial({ color: 0xf5f0e1 }),
  );
  hub.rotation.z = Math.PI / 2;
  group.add(hub);
  return group;
}

function numberRoundel(number, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 9;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.fillStyle = '#17324a';
  ctx.font = '900 68px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(number), 64, 68);
  const tex = new THREE.CanvasTexture(canvas);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.72),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true }),
  );
  return mesh;
}

function spiceCrate(index) {
  const group = new THREE.Group();
  const color = CRATE_COLORS[index % CRATE_COLORS.length];
  group.add(box(0.78, 0.34, 0.78, color, 0, 0, 0));
  group.add(box(0.84, 0.09, 0.84, 0x8a5a33, 0, 0.2, 0));
  group.add(box(0.84, 0.07, 0.2, 0x6e4525, 0, -0.05, 0));
  group.add(box(0.2, 0.07, 0.84, 0x6e4525, 0, -0.05, 0));
  return group;
}

export function buildKartMesh(racer) {
  const kart = new THREE.Group();
  const body = new THREE.Group();
  kart.add(body);
  const paint = racer.color;

  const nose = box(1.15, 0.42, 1.5, paint, 0, 0.42, 0.72);
  nose.rotation.x = 0.1;
  body.add(nose);
  body.add(box(1.45, 0.5, 1.7, paint, 0, 0.5, -0.35));
  body.add(box(1.6, 0.22, 0.5, 0xffffff, 0, 0.34, 1.32));
  body.add(box(0.34, 0.3, 1.15, paint, -0.82, 0.42, -0.1));
  body.add(box(0.34, 0.3, 1.15, paint, 0.82, 0.42, -0.1));

  const seat = box(0.95, 0.85, 0.28, 0x2b3440, 0, 0.95, -0.78);
  seat.rotation.x = -0.16;
  body.add(seat);
  const torso = box(0.72, 0.78, 0.5, racer.suit || 0xffffff, 0, 1.05, -0.45);
  body.add(torso);
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 16, 12),
    new THREE.MeshLambertMaterial({ color: paint, flatShading: true }),
  );
  helmet.position.set(0, 1.72, -0.42);
  body.add(helmet);
  const visor = box(0.62, 0.2, 0.12, 0x17324a, 0, 1.74, -0.04);
  body.add(visor);
  body.add(box(0.16, 0.16, 0.85, racer.suit || 0xffffff, -0.48, 1.12, 0.02));
  body.add(box(0.16, 0.16, 0.85, racer.suit || 0xffffff, 0.48, 1.12, 0.02));

  const roundelL = numberRoundel(racer.number, racer.colorCss || '#17324a');
  roundelL.position.set(-0.99, 0.55, -0.1);
  roundelL.rotation.y = -Math.PI / 2;
  body.add(roundelL);
  const roundelR = numberRoundel(racer.number, racer.colorCss || '#17324a');
  roundelR.position.set(0.99, 0.55, -0.1);
  roundelR.rotation.y = Math.PI / 2;
  body.add(roundelR);

  const spoiler = box(1.7, 0.12, 0.55, paint, 0, 1.05, -1.55);
  spoiler.rotation.x = -0.18;
  body.add(spoiler);
  body.add(box(0.14, 0.55, 0.14, 0x2b3440, -0.62, 0.98, -1.38));
  body.add(box(0.14, 0.55, 0.14, 0x2b3440, 0.62, 0.98, -1.38));

  const wheels = [];
  const wheelSpots = [
    [-0.86, 0.34, 0.92, 0.34], [0.86, 0.34, 0.92, 0.34],
    [-0.9, 0.42, -0.95, 0.44], [0.9, 0.42, -0.95, 0.44],
  ];
  for (const [x, y, z, r] of wheelSpots) {
    const w = wheel(r, 0.34);
    w.position.set(x, y, z);
    body.add(w);
    wheels.push(w);
  }

  const rack = new THREE.Group();
  rack.position.set(0, 0.92, -1.28);
  body.add(rack);
  rack.add(box(1.15, 0.1, 0.95, 0x6e4525, 0, -0.05, 0));
  const crates = [];
  for (let i = 0; i < 6; i++) {
    const crate = spiceCrate(i + racer.number);
    const layer = Math.floor(i / 3);
    crate.position.set((i % 3 - 1) * 0.42, 0.18 + layer * 0.4, layer * 0.06);
    crate.scale.setScalar(0.74);
    crate.visible = false;
    rack.add(crate);
    crates.push(crate);
  }

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.55, 20),
    new THREE.MeshBasicMaterial({ color: 0x10283c, transparent: true, opacity: 0.3 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  shadow.scale.set(1, 1.45, 1);
  kart.add(shadow);

  const flames = [];
  for (const x of [-0.34, 0.34]) {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 1.5, 10),
      new THREE.MeshBasicMaterial({ color: 0xffa63d, transparent: true, opacity: 0.9 }),
    );
    flame.rotation.x = Math.PI / 2;
    flame.position.set(x, 0.48, -1.95);
    flame.visible = false;
    body.add(flame);
    flames.push(flame);
  }

  return { group: kart, body, wheels, rack, crates, flames, shadow };
}

export function setKartStack(mesh, stackCount, sway) {
  const shown = Math.max(0, Math.min(6, Math.round(stackCount)));
  mesh.crates.forEach((crate, i) => {
    crate.visible = i < shown;
    crate.rotation.z = sway * (0.25 + i * 0.16);
    crate.position.x = ((i % 3) - 1) * 0.42 + sway * i * 0.05;
  });
  mesh.rack.rotation.z = sway * 0.55;
}

export function setKartBoostFlames(mesh, boostTier, time) {
  const on = boostTier > 0;
  const colors = [0xffa63d, 0x53d8fb, 0xffc93d, 0xff5da2];
  mesh.flames.forEach((flame, i) => {
    flame.visible = on;
    if (on) {
      flame.material.color.setHex(colors[Math.min(3, boostTier)]);
      const flicker = 0.85 + 0.3 * Math.sin(time * 42 + i * 2.1);
      flame.scale.set(1, flicker * (0.7 + boostTier * 0.35), 1);
    }
  });
}

export function spinKartWheels(mesh, speed, dt, steer) {
  for (const w of mesh.wheels) w.rotation.x += speed * dt * 1.9;
  mesh.wheels[0].rotation.y = steer * 0.42;
  mesh.wheels[1].rotation.y = steer * 0.42;
}
