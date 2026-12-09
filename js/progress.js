// Pure scroll → progress mapping shared by the 3D camera and the 2D thread.
// anchors: page Y of each stop's centre (door = 0, estante = 1 … mesa = 4).
// p is continuous: p === i exactly when the viewport centre sits on anchor i.
export function progressFromScroll(centerY, anchors) {
  if (!anchors.length || centerY <= anchors[0]) return 0;
  const last = anchors.length - 1;
  if (centerY >= anchors[last]) return last;
  let i = 0;
  while (centerY > anchors[i + 1]) i++;
  const span = anchors[i + 1] - anchors[i] || 1;
  return i + (centerY - anchors[i]) / span;
}

// Nearest stop: the one whose content is mostly on screen.
export function stationFromProgress(p) {
  return Math.max(0, Math.min(4, Math.round(p)));
}

export const smooth = (t) => t * t * (3 - 2 * t);
export const clamp01 = (t) => Math.max(0, Math.min(1, t));
