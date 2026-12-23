/**
 * MediaPipe Tasks Vision — Hand Landmarker 手部辨識模組（本機運算，不上傳影像）
 * - 固定相容版本 @mediapipe/tasks-vision@0.10.18（不使用 latest）
 * - 僅在使用者按下「開啟手勢魔法」時才要求攝影機權限
 * - 支援最多 2 隻手、鏡像預覽、object-fit: cover 精準裁切對齊與四色關節點
 * - GPU 初始化失敗自動回退 CPU
 * - 透過 sessionId 防重複迴圈，並控制辨識頻率避免拖慢 3D 畫面
 */

const MEDIAPIPE_VERSION = '0.10.18';
const VISION_MODULE_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/vision_bundle.mjs`;
const WASM_ROOT_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;
const MODEL_ASSET_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

// 官方 21 點手部骨架連線
const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // 大拇指
  [0, 5], [5, 6], [6, 7], [7, 8],       // 食指
  [5, 9], [9, 10], [10, 11], [11, 12],  // 中指
  [9, 13], [13, 14], [14, 15], [15, 16],// 無名指
  [13, 17], [17, 18], [18, 19], [19, 20], // 小指
  [0, 17],
];

const FINGERTIP_INDICES = new Set([4, 8, 12, 16, 20]);
const GDG_JOINT_COLORS = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];

/**
 * 將歸一化手部關鍵點 (0..1) 精準映射至 object-fit: cover 鏡像預覽畫布座標
 */
function mapLandmarkToCoverMirrored(lm, videoW, videoH, canvasW, canvasH) {
  if (!videoW || !videoH || !canvasW || !canvasH) {
    return { x: (1 - lm.x) * canvasW, y: lm.y * canvasH };
  }

  const videoAspect = videoW / videoH;
  const canvasAspect = canvasW / canvasH;

  let drawW = canvasW;
  let drawH = canvasH;
  let offsetX = 0;
  let offsetY = 0;

  if (videoAspect > canvasAspect) {
    // 影像較寬：左右裁切
    drawW = canvasH * videoAspect;
    offsetX = (canvasW - drawW) / 2;
  } else {
    // 影像較高：上下裁切
    drawH = canvasW / videoAspect;
    offsetY = (canvasH - drawH) / 2;
  }

  // 先做水平鏡像（1 - lm.x），再套用 cover 縮放與置中偏移
  const mirroredX = 1 - lm.x;
  return {
    x: mirroredX * drawW + offsetX,
    y: lm.y * drawH + offsetY,
  };
}

export function createHandTracker(elements, callbacks = {}) {
  const { videoEl, overlayCanvas } = elements;
  const { onStatus = () => {}, onHands = () => {} } = callbacks;
  const ctx = overlayCanvas ? overlayCanvas.getContext('2d') : null;

  let landmarker = null;
  let activeDelegate = null;
  let mediaStream = null;
  let isRunning = false;
  let isStarting = false;
  let rafId = 0;
  let sessionId = 0;
  let lastDetectTime = 0;
  let lastVideoTime = -1;
  const DETECT_INTERVAL_MS = 55; // 約 18 FPS，確保 3D 聖誕樹保持流暢

  function clearOverlay() {
    if (!ctx || !overlayCanvas) return;
    ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
  }

  function syncOverlaySize() {
    if (!overlayCanvas) return { w: 0, h: 0 };
    const rect = overlayCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (overlayCanvas.width !== Math.round(w * dpr) || overlayCanvas.height !== Math.round(h * dpr)) {
      overlayCanvas.width = Math.round(w * dpr);
      overlayCanvas.height = Math.round(h * dpr);
    }
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return { w, h };
  }

  function drawHands(landmarksList) {
    if (!ctx || !overlayCanvas || !videoEl) return;
    const { w, h } = syncOverlaySize();
    ctx.clearRect(0, 0, w, h);

    if (!landmarksList || landmarksList.length === 0) return;

    const vW = videoEl.videoWidth || w;
    const vH = videoEl.videoHeight || h;

    for (let hIdx = 0; hIdx < landmarksList.length; hIdx++) {
      const hand = landmarksList[hIdx];
      const pts = hand.map((lm) => mapLandmarkToCoverMirrored(lm, vW, vH, w, h));

      // 1. 柔和骨架連線
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (const [a, b] of HAND_CONNECTIONS) {
        ctx.beginPath();
        ctx.moveTo(pts[a].x, pts[a].y);
        ctx.lineTo(pts[b].x, pts[b].y);
        ctx.stroke();
      }
      ctx.restore();

      // 2. 四色關節點與指尖光點
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const color = GDG_JOINT_COLORS[(i + hIdx) % GDG_JOINT_COLORS.length];
        const isTip = FINGERTIP_INDICES.has(i);

        if (isTip) {
          const glow = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, 13);
          glow.addColorStop(0, '#ffffff');
          glow.addColorStop(0.45, color);
          glow.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 13, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = isTip ? 2 : 1.4;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isTip ? 5 : 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  async function initLandmarker() {
    if (landmarker) return landmarker;

    const visionModule = await import(VISION_MODULE_URL);
    const { FilesetResolver, HandLandmarker } = visionModule;

    const fileset = await FilesetResolver.forVisionTasks(WASM_ROOT_URL);

    // 先嘗試 GPU，失敗則自動回退至 CPU
    try {
      landmarker = await HandLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: MODEL_ASSET_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      activeDelegate = 'GPU';
    } catch (gpuError) {
      console.warn('[Gesture Tree] GPU 手勢模型初始化失敗，自動切換至 CPU：', gpuError);
      landmarker = await HandLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: MODEL_ASSET_URL,
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      activeDelegate = 'CPU';
    }

    return landmarker;
  }

  function stopTracks() {
    if (mediaStream) {
      for (const track of mediaStream.getTracks()) {
        track.stop();
      }
      mediaStream = null;
    }
    if (videoEl) {
      videoEl.srcObject = null;
    }
  }

  function stop() {
    sessionId += 1; // 使任何進行中的舊非同步流程與迴圈立即失效
    isRunning = false;
    isStarting = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    stopTracks();
    clearOverlay();
    onHands([]);
    onStatus({
      phase: 'idle',
      text: '尚未開啟攝影機',
      detail: '按下「開啟手勢魔法」才會請求攝影機權限，影像僅於瀏覽器本機處理。',
      delegate: activeDelegate,
    });
  }

  function runDetectionLoop(currentSession) {
    if (!isRunning || currentSession !== sessionId) return;

    rafId = requestAnimationFrame(() => runDetectionLoop(currentSession));

    const now = performance.now();
    if (now - lastDetectTime < DETECT_INTERVAL_MS) return;
    if (!videoEl || videoEl.readyState < 2 || !landmarker) return;
    if (videoEl.currentTime === lastVideoTime) return;

    lastDetectTime = now;
    lastVideoTime = videoEl.currentTime;

    try {
      const results = landmarker.detectForVideo(videoEl, now);
      const hands = results?.landmarks || [];
      drawHands(hands);
      onHands(hands);

      if (hands.length > 0) {
        onStatus({
          phase: 'detected',
          text: `偵測到手（${hands.length} 隻）`,
          detail: `本機辨識中 · ${activeDelegate || 'GPU'}`,
          delegate: activeDelegate,
        });
      } else {
        onStatus({
          phase: 'searching',
          text: '尚未看到手',
          detail: '請將手掌放在鏡頭前，支援同時辨識兩隻手。',
          delegate: activeDelegate,
        });
      }
    } catch (err) {
      console.warn('[Gesture Tree] 單幀辨識略過：', err);
    }
  }

  async function start() {
    if (isRunning || isStarting) return;
    isStarting = true;
    const currentSession = ++sessionId;

    // 安全環境檢查
    if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      isStarting = false;
      onStatus({
        phase: 'error',
        text: '無法開啟攝影機',
        detail: '攝影機功能需要 HTTPS 或 localhost 環境，無法直接以 file:// 開啟。',
      });
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      isStarting = false;
      onStatus({
        phase: 'error',
        text: '瀏覽器不支援攝影機',
        detail: '請改用最新版 Chrome、Edge 或 Safari。',
      });
      return;
    }

    onStatus({
      phase: 'loading',
      text: '載入中…',
      detail: '正在請求攝影機權限並初始化 MediaPipe 手部辨識模型。',
    });

    try {
      // 1. 要求攝影機權限
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      if (currentSession !== sessionId) {
        for (const t of stream.getTracks()) t.stop();
        return;
      }

      mediaStream = stream;
      if (videoEl) {
        videoEl.srcObject = stream;
        await videoEl.play();
      }
    } catch (camErr) {
      if (currentSession !== sessionId) return;
      isStarting = false;
      const denied = camErr?.name === 'NotAllowedError' || camErr?.name === 'PermissionDeniedError';
      onStatus({
        phase: 'error',
        text: denied ? '攝影機權限被拒絕' : '無法存取攝影機',
        detail: denied
          ? '請在瀏覽器網址列允許此網站使用攝影機，再按一次「開啟手勢魔法」。'
          : '找不到可用的攝影機，或正被其他應用程式佔用中。',
      });
      return;
    }

    try {
      // 2. 初始化 MediaPipe Hand Landmarker（GPU -> CPU 自動備援）
      onStatus({
        phase: 'loading',
        text: '載入模型中…',
        detail: '首次開啟需下載手部模型，請稍候片刻（影像全程本機處理）。',
      });
      await initLandmarker();

      if (currentSession !== sessionId) {
        stopTracks();
        return;
      }

      isStarting = false;
      isRunning = true;
      lastVideoTime = -1;
      lastDetectTime = 0;

      onStatus({
        phase: 'searching',
        text: '尚未看到手',
        detail: `模型已就緒（${activeDelegate}），請把手放到鏡頭前！`,
        delegate: activeDelegate,
      });
      runDetectionLoop(currentSession);
    } catch (modelErr) {
      if (currentSession !== sessionId) return;
      console.error('[Gesture Tree] MediaPipe 模型載入失敗：', modelErr);
      isStarting = false;
      stopTracks();
      onStatus({
        phase: 'error',
        text: '模型載入失敗',
        detail: '無法下載 MediaPipe 手部辨識模型，請確認網路連線正常或未被安全政策阻擋。',
      });
    }
  }

  return {
    start,
    stop,
    toggle() {
      if (isRunning || isStarting) {
        stop();
        return false;
      }
      start();
      return true;
    },
    isActive() {
      return isRunning || isStarting;
    },
    dispose() {
      stop();
      if (landmarker) {
        try {
          landmarker.close();
        } catch {
          // 忽略關閉例外
        }
        landmarker = null;
      }
    },
  };
}
