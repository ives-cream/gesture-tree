import assert from 'node:assert/strict';
import {
  wrapAngleDelta,
  classifyHandPose,
  createGestureEngine,
} from '../docs/js/vision/gestureEngine.js';

/**
 * 輔助函式：建立符合測試姿勢的 21 點手部座標
 */
function makeHand({
  indexOpen = false,
  middleOpen = false,
  ringOpen = false,
  pinkyOpen = false,
  pinch = false,
  wristAngle = -Math.PI / 2,
} = {}) {
  const lm = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.6 }));
  // wrist -> middle_mcp (基準手掌大小 = 0.2)
  lm[0] = { x: 0.5, y: 0.7 };
  lm[9] = { x: 0.5, y: 0.5 };

  const setFinger = (mcp, pip, dip, tip, open, offsetX, angleOverride = null) => {
    const baseAngle = angleOverride ?? (-Math.PI / 2 + offsetX);
    lm[mcp] = { x: 0.5 + Math.sin(offsetX) * 0.08, y: 0.52 };
    lm[pip] = {
      x: lm[0].x + Math.cos(baseAngle) * 0.16,
      y: lm[0].y + Math.sin(baseAngle) * 0.16,
    };
    lm[dip] = {
      x: lm[0].x + Math.cos(baseAngle) * (open ? 0.26 : 0.13),
      y: lm[0].y + Math.sin(baseAngle) * (open ? 0.26 : 0.13),
    };
    lm[tip] = {
      x: lm[0].x + Math.cos(baseAngle) * (open ? 0.36 : 0.11),
      y: lm[0].y + Math.sin(baseAngle) * (open ? 0.36 : 0.11),
    };
  };

  setFinger(5, 6, 7, 8, indexOpen, -0.18, wristAngle);
  setFinger(9, 10, 11, 12, middleOpen, -0.04);
  setFinger(13, 14, 15, 16, ringOpen, 0.1);
  setFinger(17, 18, 19, 20, pinkyOpen, 0.24);

  // 拇指位置
  if (pinch) {
    lm[4] = { x: lm[8].x + 0.015, y: lm[8].y + 0.015 };
  } else {
    lm[4] = { x: 0.34, y: 0.54 };
  }

  return lm;
}

// 1. 測試跨過 ±π 的角度差處理
assert.ok(
  Math.abs(wrapAngleDelta((-Math.PI + 0.1) - (Math.PI - 0.1)) - 0.2) < 1e-6,
  'Wrapping from +π-0.1 to -π+0.1 should be +0.2 rad'
);
assert.ok(
  Math.abs(wrapAngleDelta((Math.PI - 0.1) - (-Math.PI + 0.1)) - (-0.2)) < 1e-6,
  'Wrapping from -π+0.1 to +π-0.1 should be -0.2 rad'
);
assert.ok(
  Math.abs(wrapAngleDelta(0.05) - 0.05) < 1e-6,
  'Small angle delta should remain unchanged'
);

// 2. 測試握拳絕不誤判成捏合
const fistHand = makeHand({
  indexOpen: false,
  middleOpen: false,
  ringOpen: false,
  pinkyOpen: false,
  pinch: true, // 即使拇指食指距離極近，四指全捲起仍是拳頭
});
assert.equal(classifyHandPose(fistHand), 'fist', 'Fist must NOT be misclassified as pinch');

const pinchHand = makeHand({
  indexOpen: true,
  middleOpen: true,
  ringOpen: true,
  pinkyOpen: true,
  pinch: true,
});
assert.equal(classifyHandPose(pinchHand), 'pinch', 'Thumb+index pinch with open fingers must classify as pinch');

const knobHand = (angle) =>
  makeHand({
    indexOpen: true,
    middleOpen: false,
    ringOpen: false,
    pinkyOpen: false,
    wristAngle: angle,
  });
assert.equal(classifyHandPose(knobHand(-Math.PI / 2)), 'index_knob', 'Index up + 3 curled must classify as index_knob');

// 3. 測試食指旋鈕連續旋轉、跨 ±π 不跳動、防抖與追蹤中斷重設
{
  const engine = createGestureEngine({ sensitivity: 'relaxed' });
  let res = engine.update([knobHand(Math.PI - 0.08)], 100);
  assert.equal(res.rotateDelta, 0, 'First frame establishes baseline with zero jump');

  // 跨過 +π → -π 的順時針小幅轉動
  res = engine.update([knobHand(-Math.PI + 0.08)], 160);
  assert.ok(Math.abs(res.rotateDelta) < 0.5, 'Cross-pi delta must stay small and smooth');
  assert.ok(Math.abs(res.rotateDelta) > 0.01, 'Valid turn should produce immediate feedback');

  // 靜止噪音小於死區時不應亂轉
  const engineQuiet = createGestureEngine({ sensitivity: 'relaxed' });
  engineQuiet.update([knobHand(-Math.PI / 2)], 100);
  const quietRes = engineQuiet.update([knobHand(-Math.PI / 2 + 0.005)], 160);
  assert.equal(quietRes.rotateDelta, 0, 'Tiny jitter below deadzone must not spin tree');

  // 追蹤中斷後重新入鏡應重新建立基準，不產生大跳動
  engine.update([], 220);
  const rejoin = engine.update([knobHand(0.4)], 300);
  assert.ok(Math.abs(rejoin.rotateDelta) < 0.4, 'Re-entry after tracking loss must re-anchor baseline');
}

// 4. 測試剛入鏡的初始握拳不誤觸，且持續握拳只觸發一次
{
  const engine = createGestureEngine({ fistCooldownMs: 900, fistHoldFrames: 2 });
  // 剛入鏡即為握拳
  assert.equal(engine.update([fistHand], 100).toggleLights, false);
  assert.equal(engine.update([fistHand], 160).toggleLights, false);
  assert.equal(engine.update([fistHand], 220).toggleLights, false, 'Initial fist on entry must NOT trigger');

  // 先張開手 → 進入武裝狀態
  const palmHand = makeHand({ indexOpen: true, middleOpen: true, ringOpen: true, pinkyOpen: true });
  assert.equal(engine.update([palmHand], 300).toggleLights, false);

  // 短暫握拳 → 第 2 幀觸發一次
  assert.equal(engine.update([fistHand], 360).toggleLights, false);
  assert.equal(engine.update([fistHand], 420).toggleLights, true, 'Brief fist after open hand should toggle lights once');

  // 持續握拳超過冷卻時間仍不重複觸發
  assert.equal(engine.update([fistHand], 1500).toggleLights, false, 'Holding fist must NOT trigger repeatedly');
}

// 5. 測試捏合期間暫停旋轉與切燈，且一次捏合放開只觸發一次掛飾
{
  const engine = createGestureEngine();
  const r1 = engine.update([pinchHand], 100);
  assert.equal(r1.pinch.active, true);
  assert.equal(r1.pinch.started, true);
  assert.equal(r1.rotateDelta, 0);
  assert.equal(r1.toggleLights, false);

  const r2 = engine.update([makeHand({ indexOpen: true, middleOpen: true, ringOpen: true, pinkyOpen: true })], 200);
  assert.equal(r2.pinch.released, true, 'Releasing pinch should place ornament once');
}

console.log('✅ All gestureEngine unit tests passed!');
