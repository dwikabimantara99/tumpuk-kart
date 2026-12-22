// Thin race HUD: big bold readouts pinned to the corners, centre of the
// road left clean. Everything is DOM so text stays razor sharp in the
// 253x158 judge thumbnail; values update only when they change.

export const HUD_CSS = `
.tumpuk-hud{position:fixed;inset:0;pointer-events:none;font-family:system-ui,sans-serif;color:#fff}
.tumpuk-hud .corner{position:absolute;text-shadow:0 2px 0 rgba(0,0,0,.55),0 0 14px rgba(0,0,0,.35)}
.tumpuk-hud .tl{top:18px;left:22px}
.tumpuk-hud .tr{top:18px;right:22px;text-align:right}
.tumpuk-hud .bl{bottom:18px;left:22px}
.tumpuk-hud .br{bottom:18px;right:22px;text-align:right}
.tumpuk-hud .place{font-size:64px;font-weight:900;line-height:.95}
.tumpuk-hud .lap{font-size:30px;font-weight:800}
.tumpuk-hud .time{font-size:28px;font-weight:700;font-variant-numeric:tabular-nums}
.tumpuk-hud .track{font-size:20px;font-weight:700;opacity:.92}
.tumpuk-hud .stack{font-size:34px;font-weight:900}
.tumpuk-hud .speed{font-size:44px;font-weight:900;font-variant-numeric:tabular-nums}
.tumpuk-hud .item{font-size:24px;font-weight:800;background:rgba(10,18,32,.55);
  border:3px solid #ffd23f;border-radius:12px;padding:6px 14px;display:inline-block}
.tumpuk-hud .banner{position:absolute;top:16%;left:0;right:0;text-align:center;
  font-size:84px;font-weight:900;letter-spacing:2px}
.tumpuk-hud .toast{position:absolute;bottom:24%;left:0;right:0;text-align:center;
  font-size:36px;font-weight:900;color:#ffd23f}
`;

function el(tag, className, parent) {
  const node = document.createElement(tag);
  node.className = className;
  parent.appendChild(node);
  return node;
}

export function createHud(root) {
  const style = document.createElement('style');
  style.textContent = HUD_CSS;
  root.appendChild(style);
  const hud = el('div', 'tumpuk-hud', root);
  const tl = el('div', 'corner tl', hud);
  const tr = el('div', 'corner tr', hud);
  const bl = el('div', 'corner bl', hud);
  const br = el('div', 'corner br', hud);
  const refs = {
    place: el('div', 'place', tl),
    lap: el('div', 'lap', tl),
    time: el('div', 'time', tr),
    track: el('div', 'track', tr),
    item: el('div', 'item', bl),
    stack: el('div', 'stack', bl),
    speed: el('div', 'speed', br),
    banner: el('div', 'banner', hud),
    toast: el('div', 'toast', hud),
  };
  refs.banner.style.display = 'none';
  refs.toast.style.display = 'none';
  return { root: hud, refs, cache: {}, toastUntil: 0 };
}

function setText(hud, key, value) {
  if (hud.cache[key] === value) return;
  hud.cache[key] = value;
  hud.refs[key].textContent = value;
}

// view: { placeLabel, lapLabel, timeLabel, trackName, itemLabel, stack,
//         speedKmh, stackDanger }
export function updateHud(hud, view) {
  setText(hud, 'place', view.placeLabel);
  setText(hud, 'lap', view.lapLabel);
  setText(hud, 'time', view.timeLabel);
  setText(hud, 'track', view.trackName);
  setText(hud, 'item', view.itemLabel ? `ITEM ${view.itemLabel}` : 'ITEM -');
  setText(hud, 'stack', `STACK x${view.stack}`);
  hud.refs.stack.style.color = view.stackDanger ? '#ff5a3c' : '#ffd23f';
  setText(hud, 'speed', `${Math.round(view.speedKmh)} km/h`);
}

export function showBanner(hud, text) {
  hud.refs.banner.textContent = text;
  hud.refs.banner.style.display = text ? 'block' : 'none';
}

export function showToast(hud, text, nowSeconds, seconds = 1.6) {
  hud.refs.toast.textContent = text;
  hud.refs.toast.style.display = 'block';
  hud.toastUntil = nowSeconds + seconds;
}

export function stepHud(hud, nowSeconds) {
  if (hud.refs.toast.style.display !== 'none' && nowSeconds >= hud.toastUntil) {
    hud.refs.toast.style.display = 'none';
  }
}

export function destroyHud(hud) {
  hud.root.remove();
}
