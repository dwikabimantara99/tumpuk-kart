// Minimap: track outline and kart dots on a small 2D canvas, drawn from
// the same control points that build the 3D spline. Shortcut branches show
// as dashed gold once discovered, so the map teaches the track layout.

export const MINIMAP_SIZE = 190;

export function projectControlPoints(points, size = MINIMAP_SIZE, padding = 16) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const point of points) {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minZ = Math.min(minZ, point.z);
    maxZ = Math.max(maxZ, point.z);
  }
  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const scale = (size - padding * 2) / Math.max(spanX, spanZ);
  const offsetX = (size - spanX * scale) / 2;
  const offsetY = (size - spanZ * scale) / 2;
  return points.map((point) => ({
    x: offsetX + (point.x - minX) * scale,
    y: offsetY + (point.z - minZ) * scale,
  }));
}

export function createMinimap(controlPoints, size = MINIMAP_SIZE) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvas.style.cssText =
    'position:fixed;right:18px;bottom:96px;pointer-events:none;' +
    'background:rgba(8,16,30,.45);border-radius:16px';
  return {
    canvas,
    ctx: canvas.getContext('2d'),
    size,
    outline: projectControlPoints(controlPoints, size),
    controlPoints,
  };
}

function tracePath(ctx, outline) {
  ctx.beginPath();
  outline.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.closePath();
}

// karts: [{ x, z, colorCss, isPlayer }]; shortcuts: [{ from, to, found }]
// with from/to as world points projected through the same transform.
export function drawMinimap(minimap, karts, shortcuts = []) {
  const { ctx, size, outline } = minimap;
  ctx.clearRect(0, 0, size, size);
  ctx.lineJoin = 'round';
  tracePath(ctx, outline);
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineWidth = 9;
  ctx.stroke();
  tracePath(ctx, outline);
  ctx.strokeStyle = '#2b3448';
  ctx.lineWidth = 5;
  ctx.stroke();

  const projectedShortcuts = shortcuts.map((cut) => ({
    found: cut.found,
    points: projectControlPoints(
      [...minimap.controlPoints, cut.from, cut.to],
      size,
    ).slice(-2),
  }));
  for (const cut of projectedShortcuts) {
    if (!cut.found) continue;
    ctx.beginPath();
    ctx.setLineDash([5, 4]);
    ctx.moveTo(cut.points[0].x, cut.points[0].y);
    ctx.lineTo(cut.points[1].x, cut.points[1].y);
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const projectedKarts = projectControlPoints(
    [...minimap.controlPoints, ...karts.map((kart) => ({ x: kart.x, z: kart.z }))],
    size,
  ).slice(minimap.controlPoints.length);
  karts.forEach((kart, index) => {
    const point = projectedKarts[index];
    ctx.beginPath();
    ctx.arc(point.x, point.y, kart.isPlayer ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fillStyle = kart.colorCss;
    ctx.fill();
    ctx.lineWidth = kart.isPlayer ? 2.5 : 1.5;
    ctx.strokeStyle = kart.isPlayer ? '#ffffff' : 'rgba(0,0,0,.6)';
    ctx.stroke();
  });
  return minimap;
}

export function destroyMinimap(minimap) {
  minimap.canvas.remove();
}
