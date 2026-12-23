/**
 * Gesture Tree｜掌心聖誕 — 手勢狀態機與動作辨識引擎（純邏輯，可獨立單元測試）
 *
 * 支援四種互不衝突的手勢：
 * 1. 食指旋鈕（index_knob）：豎起食指、其餘三指收起，輕轉手腕連續旋轉聖誕樹
 * 2. 捏合掛飾（pinch）：拇指與食指捏合拿起目前裝飾，放開時掛到樹上（握拳不誤判）
 * 3. 張掌風雪（open_palm）：張開手掌，高度控雪量、左右揮動控風向
 * 4. 握拳切燈（fist）：短暫握拳切換燈光，需冷卻＋張手才能再次觸發，剛入鏡不誤觸
 *
 * 所有門檻皆相對於「手掌大小（wrist → middle_mcp）」歸一化，不依賴固定像素。
 */

export const SENSITIVITY_PRESETS = Object.freeze({
  relaxed: Object.freeze({
    id: 'relaxed',
    label: '輕鬆',
    rotateGain: 3.2,
    tipSwipeGain: 4.5,
    angleDeadzone: 0.016, // ~0.9° 小幅轉動即有感
    tipDeadzone: 0.006,
    smoothAlpha: 0.45,
  }),
  standard: Object.freeze({
    id: 'standard',
    label: '標準',
    rotateGain: 2.25,
    tipSwipeGain: 3.2,
    angleDeadzone: 0.024, // ~1.4°
    tipDeadzone: 0.008,
    smoothAlpha: 0.35,
  }),
  precise: Object.freeze({
    id: 'precise',
    label: '精準',
    rotateGain: 1.45,
    tipSwipeGain: 2.1,
    angleDeadzone: 0.036, // ~2.1°
    tipDeadzone: 0.011,
    smoothAlpha: 0.25,
  }),
});

export function dist2D(a, b) {
  return Math.hypot((a.x ?? 0) - (b.x ?? 0), (a.y ?? 0) - (b.y ?? 0));
}

/**
 * 將相鄰影格的角度差正規化至 (-π, π]，正確處理跨過 ±π 的情況
 */
export function wrapAngleDelta(delta) {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * 計算相對於手腕 (0) → 中指根部 (9) 的手掌基準大小
 */
export function getPalmSize(landmarks) {
  if (!landmarks || landmarks.length < 21) return 0;
  return Math.max(0.04, dist2D(landmarks[0], landmarks[9]));
}

/**
 * 判斷單隻手的基礎姿勢（全部使用相對手掌大小的歸一化比例）
 */
export function classifyHandPose(landmarks) {
  if (!landmarks || landmarks.length < 21) return 'none';

  const wrist = landmarks[0];
  const palmSize = getPalmSize(landmarks);

  const d = (i) => dist2D(wrist, landmarks[i]) / palmSize;

  // 各指伸直／收起判定（指尖距離手腕 vs 近端指節距離手腕）
  const indexRatio = d(8) / Math.max(0.15, d(6));
  const middleRatio = d(12) / Math.max(0.15, d(10));
  const ringRatio = d(16) / Math.max(0.15, d(14));
  const pinkyRatio = d(20) / Math.max(0.15, d(18));

  const indexOpen = indexRatio > 1.09 && d(8) > 1.1;
  const middleOpen = middleRatio > 1.15 && d(12) > 1.22;
  const ringOpen = ringRatio > 1.14 && d(16) > 1.12;
  const pinkyOpen = pinkyRatio > 1.14 && d(20) > 1.02;

  const indexCurled = indexRatio < 1.05 || d(8) < 1.04;
  const middleCurled = middleRatio < 1.12 || d(12) < 1.18;
  const ringCurled = ringRatio < 1.12 || d(16) < 1.12;
  const pinkyCurled = pinkyRatio < 1.13 || d(20) < 1.04;

  // 拇指尖 (4) 與食指尖 (8) 的歸一化距離
  const pinchDist = dist2D(landmarks[4], landmarks[8]) / palmSize;

  // 1. 優先排除明確握拳：四指皆收起（絕不能誤判成捏合！）
  const isFist = indexCurled && middleCurled && ringCurled && pinkyCurled;
  if (isFist) {
    return 'fist';
  }

  // 2. 捏合：拇指食指靠近，且「不是握拳」
  const notCurledLikeFist = !indexCurled || middleOpen || ringOpen || pinkyOpen;
  if (pinchDist < 0.42 && notCurledLikeFist) {
    return 'pinch';
  }

  // 3. 食指旋鈕：食指明顯伸直，且另外三指至少收起兩指（適應真實鏡頭傾斜角度）
  const curledOtherCount =
    (middleCurled ? 1 : 0) + (ringCurled ? 1 : 0) + (pinkyCurled ? 1 : 0);
  if (indexOpen && curledOtherCount >= 2 && !middleOpen) {
    return 'index_knob';
  }

  // 4. 張開手掌：四指皆伸直
  if (indexOpen && middleOpen && ringOpen && pinkyOpen) {
    return 'open_palm';
  }

  return 'neutral';
}

/**
 * 計算手腕 → 食指指尖在鏡像空間中的方向角（弧度）
 * 水平鏡像：x 使用 (1 - lm.x)，符合使用者在畫面中看到的左右轉向
 */
export function getIndexKnobAngle(landmarks) {
  const wristX = 1 - landmarks[0].x;
  const wristY = landmarks[0].y;
  const tipX = 1 - landmarks[8].x;
  const tipY = landmarks[8].y;
  return Math.atan2(tipY - wristY, tipX - wristX);
}

/**
 * 建立有狀態的手勢控制引擎
 */
export function createGestureEngine(options = {}) {
  let sensitivityKey = options.sensitivity || 'relaxed';
  if (!SENSITIVITY_PRESETS[sensitivityKey]) sensitivityKey = 'relaxed';

  const FIST_COOLDOWN_MS = options.fistCooldownMs ?? 900;
  const FIST_HOLD_FRAMES = options.fistHoldFrames ?? 2;
  const STATUS_HOLD_MS = options.statusHoldMs ?? 280;

  let lastHandCount = 0;
  let activeKnobHandIdx = -1;
  let prevKnobAngle = null;
  let prevKnobTipX = null;
  let knobMissFrames = 0;
  let smoothedDelta = 0;
  let rotateVelocity = 0;

  // 捏合掛飾狀態
  let isPinching = false;
  let pinchHandIdx = -1;
  let lastPinchTip = null;
  let pinchReleaseCooldown = 0;

  // 握拳切燈狀態（避免剛入鏡誤觸＋避免持續握拳重複觸發）
  let sawNonFistSinceEntry = false;
  let fistArmed = false;
  let fistFrames = 0;
  let lastFistTriggerMs = -Infinity;

  // 張掌風雪狀態
  let palmXPrev = null;
  let palmVelSmooth = 0;
  let palmLastMs = null;

  // 顯示文字防閃動
  let displayedStatus = '等待手部入鏡';
  let candidateStatus = '等待手部入鏡';
  let candidateSinceMs = 0;

  function resetKnobBaseline() {
    prevKnobAngle = null;
    prevKnobTipX = null;
    knobMissFrames = 0;
    smoothedDelta = 0;
    activeKnobHandIdx = -1;
  }

  function updateDisplayStatus(nextLabel, nowMs) {
    if (nextLabel === displayedStatus) {
      candidateStatus = nextLabel;
      candidateSinceMs = nowMs;
      return displayedStatus;
    }
    if (nextLabel !== candidateStatus) {
      candidateStatus = nextLabel;
      candidateSinceMs = nowMs;
      return displayedStatus;
    }
    if (nowMs - candidateSinceMs >= STATUS_HOLD_MS) {
      displayedStatus = nextLabel;
    }
    return displayedStatus;
  }

  function getPreset() {
    return SENSITIVITY_PRESETS[sensitivityKey] || SENSITIVITY_PRESETS.relaxed;
  }

  /**
   * 處理單幀辨識結果，回傳當幀的純動作指令（不包含 DOM 副作用）
   * @param {Array} handsLandmarks - 最多 2 隻手的 21 點陣列
   * @param {number} nowMs - 時間戳（毫秒）
   */
  function update(handsLandmarks, nowMs = Date.now()) {
    const hands = Array.isArray(handsLandmarks) ? handsLandmarks : [];
    const preset = getPreset();

    const output = {
      statusLabel: displayedStatus,
      activePose: 'none',
      isUserRotating: false,
      rotateDelta: 0,
      pinch: {
        active: false,
        started: false,
        released: false,
        x: 0.5, // 鏡像歸一化 0..1
        y: 0.5,
      },
      snowControl: {
        active: false,
        intensity: null, // 0.35 ~ 1.85
        wind: 0,         // -1.0 ~ 1.0
      },
      toggleLights: false,
    };

    // ---- 追蹤中斷：所有基準重新建立，避免角度跳動 ----
    if (hands.length === 0) {
      if (isPinching) {
        isPinching = false;
        pinchHandIdx = -1;
        lastPinchTip = null;
      }
      resetKnobBaseline();
      sawNonFistSinceEntry = false;
      fistArmed = false;
      fistFrames = 0;
      palmXPrev = null;
      palmVelSmooth *= 0.8;
      palmLastMs = null;
      lastHandCount = 0;
      rotateVelocity *= 0.86;
      if (Math.abs(rotateVelocity) > 0.0004) {
        output.rotateDelta = rotateVelocity;
      }
      output.statusLabel = updateDisplayStatus('尚未看到手', nowMs);
      return output;
    }

    const poses = hands.map((h) => classifyHandPose(h));

    // ---- 衝突優先序 1：捏合掛飾（期間暫停旋轉與切燈）----
    const pinchingIdx = poses.indexOf('pinch');
    if (isPinching) {
      const trackIdx =
        pinchHandIdx >= 0 && pinchHandIdx < hands.length ? pinchHandIdx : pinchingIdx;
      const trackPose = trackIdx >= 0 ? poses[trackIdx] : 'none';

      if (trackIdx >= 0 && trackPose === 'pinch') {
        const lm = hands[trackIdx];
        const midX = 1 - (lm[4].x + lm[8].x) * 0.5;
        const midY = (lm[4].y + lm[8].y) * 0.5;
        lastPinchTip = { x: midX, y: midY };

        output.activePose = 'pinch';
        output.pinch = { active: true, started: false, released: false, x: midX, y: midY };
        resetKnobBaseline();
        fistFrames = 0;
        palmXPrev = null;
        output.statusLabel = updateDisplayStatus('捏合移動裝飾（放開掛上）', nowMs);
        lastHandCount = hands.length;
        return output;
      }

      isPinching = false;
      const releasePos = lastPinchTip || { x: 0.5, y: 0.5 };
      lastPinchTip = null;
      pinchHandIdx = -1;
      pinchReleaseCooldown = nowMs + 420;

      if (trackPose !== 'fist') {
        output.pinch = {
          active: false,
          started: false,
          released: true,
          x: releasePos.x,
          y: releasePos.y,
        };
      }
      output.activePose = 'pinch_release';
      output.statusLabel = updateDisplayStatus('已掛上裝飾！', nowMs);
      resetKnobBaseline();
      lastHandCount = hands.length;
      return output;
    }

    if (pinchingIdx >= 0 && nowMs >= pinchReleaseCooldown) {
      const lm = hands[pinchingIdx];
      const midX = 1 - (lm[4].x + lm[8].x) * 0.5;
      const midY = (lm[4].y + lm[8].y) * 0.5;
      isPinching = true;
      pinchHandIdx = pinchingIdx;
      lastPinchTip = { x: midX, y: midY };
      sawNonFistSinceEntry = true;
      fistArmed = true;
      fistFrames = 0;
      resetKnobBaseline();

      output.activePose = 'pinch';
      output.pinch = { active: true, started: true, released: false, x: midX, y: midY };
      output.statusLabel = updateDisplayStatus('捏合移動裝飾（放開掛上）', nowMs);
      lastHandCount = hands.length;
      return output;
    }

    // ---- 衝突優先序 2：食指旋鈕（同時支援「輕轉手腕」與「手指畫圈／左右擺動」）----
    const knobIdx = poses.indexOf('index_knob');
    if (knobIdx >= 0) {
      sawNonFistSinceEntry = true;
      fistArmed = true;
      fistFrames = 0;
      palmXPrev = null;
      knobMissFrames = 0;

      const lm = hands[knobIdx];
      const angle = getIndexKnobAngle(lm);
      const tipX = 1 - lm[8].x; // 鏡像水平指尖座標

      // 換手或剛進入食指旋鈕姿勢 → 重新建立基準，避免角度跳動
      if (knobIdx !== activeKnobHandIdx || prevKnobAngle === null || lastHandCount !== hands.length) {
        activeKnobHandIdx = knobIdx;
        prevKnobAngle = angle;
        prevKnobTipX = tipX;
        smoothedDelta = 0;
      } else {
        const rawAngleDelta = wrapAngleDelta(angle - prevKnobAngle);
        const rawTipDelta = tipX - prevKnobTipX;
        prevKnobAngle = angle;
        prevKnobTipX = tipX;

        // 防抖死區：靜止時忽略微小追蹤噪音
        const effAngle = Math.abs(rawAngleDelta) < preset.angleDeadzone ? 0 : rawAngleDelta;
        const effTip = Math.abs(rawTipDelta) < preset.tipDeadzone ? 0 : rawTipDelta;

        const targetDelta =
          effAngle * preset.rotateGain + effTip * preset.tipSwipeGain;
        smoothedDelta += (targetDelta - smoothedDelta) * preset.smoothAlpha;

        rotateVelocity = smoothedDelta;
        output.rotateDelta = smoothedDelta;
      }

      output.activePose = 'index_knob';
      output.isUserRotating = true;
      output.statusLabel = updateDisplayStatus('☝️ 食指旋鈕轉動中！', nowMs);
      lastHandCount = hands.length;
      return output;
    }

    // 離開食指旋鈕時保留 3 幀緩衝，避免單幀噪音重設基準導致卡頓
    if (activeKnobHandIdx >= 0 && knobMissFrames < 3) {
      knobMissFrames += 1;
      rotateVelocity *= 0.88;
      if (Math.abs(rotateVelocity) > 0.0004) {
        output.rotateDelta = rotateVelocity;
      }
      output.isUserRotating = true;
      lastHandCount = hands.length;
      return output;
    }

    resetKnobBaseline();
    rotateVelocity *= 0.84;
    if (Math.abs(rotateVelocity) > 0.0004) {
      output.rotateDelta = rotateVelocity;
    }

    // ---- 衝突優先序 3：張掌風雪 ----
    const palmIdx = poses.indexOf('open_palm');
    if (palmIdx >= 0) {
      sawNonFistSinceEntry = true;
      fistArmed = true;
      fistFrames = 0;

      const lm = hands[palmIdx];
      const cx = 1 - lm[9].x; // 鏡像水平中心
      const cy = lm[9].y;     // 垂直位置（0 = 上方高處, 1 = 下方低處）

      // 手越高，雪量越大
      const clampedY = Math.max(0.1, Math.min(0.9, cy));
      const heightRatio = 1 - (clampedY - 0.1) / 0.8; // 0..1
      const intensity = 0.35 + heightRatio * 1.5;

      // 平滑左右揮動速度 → 風向
      let instWind = 0;
      if (palmXPrev !== null && palmLastMs !== null) {
        const dtSec = Math.max(0.016, Math.min(0.25, (nowMs - palmLastMs) / 1000));
        const vx = (cx - palmXPrev) / dtSec;
        instWind = Math.max(-1.0, Math.min(1.0, vx * 0.85));
      }
      palmXPrev = cx;
      palmLastMs = nowMs;
      palmVelSmooth += (instWind - palmVelSmooth) * 0.22;

      output.activePose = 'open_palm';
      output.snowControl = {
        active: true,
        intensity,
        wind: palmVelSmooth,
      };
      output.statusLabel = updateDisplayStatus('張掌控雪（越高雪越大・揮動吹風）', nowMs);
      lastHandCount = hands.length;
      return output;
    }

    palmXPrev = null;
    palmLastMs = null;
    palmVelSmooth *= 0.85;

    // ---- 衝突優先序 4：握拳切燈（剛入鏡不誤觸、持續握拳僅觸發一次、需冷卻＋重新張手）----
    const fistIdx = poses.indexOf('fist');
    if (fistIdx >= 0) {
      fistFrames += 1;
      if (
        sawNonFistSinceEntry &&
        fistArmed &&
        fistFrames >= FIST_HOLD_FRAMES &&
        nowMs - lastFistTriggerMs >= FIST_COOLDOWN_MS
      ) {
        output.toggleLights = true;
        fistArmed = false; // 必須重新張手／退出握拳才能再觸發
        lastFistTriggerMs = nowMs;
        output.statusLabel = updateDisplayStatus('握拳切換燈光！', nowMs);
      } else {
        output.statusLabel = updateDisplayStatus(
          sawNonFistSinceEntry ? '握拳中（放開後恢復）' : '偵測到手（先張開手再握拳）',
          nowMs
        );
      }
      output.activePose = 'fist';
      lastHandCount = hands.length;
      return output;
    }

    // 中性姿勢：解除握拳鎖定，準備接收下一次手勢
    sawNonFistSinceEntry = true;
    fistArmed = true;
    fistFrames = 0;
    lastHandCount = hands.length;
    output.activePose = 'neutral';
    output.statusLabel = updateDisplayStatus('偵測到手（請比出手勢）', nowMs);
    return output;
  }

  return {
    update,
    setSensitivity(key) {
      if (SENSITIVITY_PRESETS[key]) {
        sensitivityKey = key;
      }
      return sensitivityKey;
    },
    getSensitivity() {
      return sensitivityKey;
    },
    reset() {
      resetKnobBaseline();
      isPinching = false;
      pinchHandIdx = -1;
      lastPinchTip = null;
      sawNonFistSinceEntry = false;
      fistArmed = false;
      fistFrames = 0;
      rotateVelocity = 0;
      palmXPrev = null;
      palmVelSmooth = 0;
      palmLastMs = null;
      lastHandCount = 0;
      displayedStatus = '尚未開啟攝影機';
    },
  };
}
