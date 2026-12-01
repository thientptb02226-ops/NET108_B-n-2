import assert from 'node:assert/strict';
import test from 'node:test';
import { newGestureState, readGesture } from '../src/components/catalog/cameraGestures.ts';

function hand(pose, tip = { x: 0.5, y: 0.2 }) {
  const points = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.6 }));
  points[0] = { x: 0.5, y: 0.9 };
  for (const index of [8, 12, 16, 20]) {
    points[index - 2] = { x: 0.5, y: 0.65 };
    points[index] = pose === 'open' || (pose === 'point' && index === 8)
      ? tip : { x: 0.5, y: 0.8 };
  }
  return points;
}

test('nắm rồi mở phóng to, mở rồi nắm thu nhỏ', () => {
  const state = newGestureState();
  readGesture(hand('fist'), state, 1000);
  assert.equal(readGesture(hand('open'), state, 2000), 'zoom-in');
  assert.equal(readGesture(hand('fist'), state, 3000), 'zoom-out');
});

test('ngón trỏ vuốt thẳng từ phải sang trái chuyển mẫu', () => {
  const state = newGestureState();
  let action = null;
  for (let i = 0; i < 9; i++) {
    action = readGesture(hand('point', { x: 0.8 - i * 0.04, y: 0.2 }), state, 1000 + i * 70) || action;
  }
  assert.equal(action, 'next');
});

test('ngón trỏ đi một vòng xoay mẫu', () => {
  const state = newGestureState();
  let action = null;
  for (let i = 0; i <= 18; i++) {
    const angle = (Math.PI * 2 * i) / 18;
    action = readGesture(hand('point', { x: 0.5 + Math.cos(angle) * 0.1, y: 0.3 + Math.sin(angle) * 0.1 }), state, 1000 + i * 50) || action;
  }
  assert.equal(action, 'rotate');
});
