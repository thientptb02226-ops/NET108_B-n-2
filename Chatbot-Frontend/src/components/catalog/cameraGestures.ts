export interface HandPoint { x: number; y: number }
export type CameraGesture = 'zoom-in' | 'zoom-out' | 'next' | 'rotate';

export interface GestureState {
  pose: 'open' | 'fist' | 'point' | 'other';
  poseSince: number;
  lastAction: number;
  trail: Array<HandPoint & { time: number }>;
}

export function newGestureState(): GestureState {
  return { pose: 'other', poseSince: 0, lastAction: 0, trail: [] };
}

const distance = (a: HandPoint, b: HandPoint) => Math.hypot(a.x - b.x, a.y - b.y);

export function readGesture(points: HandPoint[], state: GestureState, now: number): CameraGesture | null {
  if (points.length < 21) return null;
  const palm = Math.max(distance(points[0], points[9]), 0.001);
  const extended = [8, 12, 16, 20].map((tip) =>
    distance(points[tip], points[0]) > distance(points[tip - 2], points[0]) + palm * 0.25,
  );
  const nextPose = extended.every(Boolean) ? 'open'
    : extended.every((value) => !value) ? 'fist'
    : extended[0] && extended.slice(1).every((value) => !value) ? 'point'
    : 'other';
  const previousPose = state.pose;
  if (nextPose !== previousPose) {
    state.pose = nextPose;
    state.poseSince = now;
    state.trail = [];
    if (now - state.lastAction > 650 &&
      ((previousPose === 'fist' && nextPose === 'open') || (previousPose === 'open' && nextPose === 'fist'))) {
      state.lastAction = now;
      return nextPose === 'open' ? 'zoom-in' : 'zoom-out';
    }
  }

  if (nextPose !== 'point' || now - state.lastAction < 750) return null;
  state.trail.push({ ...points[8], time: now });
  state.trail = state.trail.filter((point) => now - point.time <= 1300);
  const trail = state.trail;
  if (trail.length < 7) return null;

  const xs = trail.map((point) => point.x);
  const ys = trail.map((point) => point.y);
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);
  const first = trail[0];
  const last = trail[trail.length - 1];
  if (width > 0.12 && height > 0.12 && distance(first, last) < 0.09) {
    const center = { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2 };
    let turn = 0;
    for (let i = 1; i < trail.length; i++) {
      const before = Math.atan2(trail[i - 1].y - center.y, trail[i - 1].x - center.x);
      const after = Math.atan2(trail[i].y - center.y, trail[i].x - center.x);
      turn += Math.atan2(Math.sin(after - before), Math.cos(after - before));
    }
    if (Math.abs(turn) > 4.8) {
      state.lastAction = now;
      state.trail = [];
      return 'rotate';
    }
  }
  const straight = trail.filter((point) => now - point.time <= 500);
  if (straight.length >= 4 && straight[0].x - last.x > 0.2 &&
    Math.max(...straight.map((point) => point.y)) - Math.min(...straight.map((point) => point.y)) < 0.09) {
    state.lastAction = now;
    state.trail = [];
    return 'next';
  }
  return null;
}
