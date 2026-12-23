/**
 * Gesture Tree｜掌心聖誕 — 應用程式進入點
 * 整合 3D 場景、可重複呼叫動作 API、音樂盒音效、願望卡與 MediaPipe 手部辨識。
 */

import { createGestureTreeScene } from './scene/createScene.js';
import { initPanels } from './ui/panels.js';
import { initPartyGames } from './ui/partyGames.js';
import { initAstronomyGuide } from './ui/astronomy.js';
import { initBlindBox } from './ui/blindBox.js';
import { initSpecialEffects } from './ui/specialEffects.js';
import { initSecretGift } from './ui/secretGift.js';
import { initAdventCalendar } from './ui/adventCalendar.js';
import { createMusicBoxAudio } from './utils/audio.js';
import { DEVELOPER_WISHES } from './utils/wishes.js';
import { createSceneActions } from './controls/gestureActions.js';
import { createHandTracker } from './vision/handTracker.js';
import { createGestureEngine } from './vision/gestureEngine.js';

function showWebGLFallback(container) {
  const notice = document.createElement('div');
  notice.className = 'webgl-fallback';
  notice.innerHTML = `
    <h2>無法啟動 3D 互動場景</h2>
    <p>您的瀏覽器目前未啟用 WebGL 或硬體加速。請嘗試開啟硬體加速，或改用最新版 Chrome、Edge、Safari 開啟。</p>
  `;
  container.appendChild(notice);
}

function createWishCardPresenter() {
  const card = document.getElementById('wish-card');
  const codeEl = document.getElementById('wish-code');
  const msgEl = document.getElementById('wish-message');
  const accentEl = document.getElementById('wish-accent');
  const closeBtn = document.getElementById('wish-close-btn');
  let hideTimer = null;

  function hide() {
    card?.classList.remove('is-visible');
    if (hideTimer) {
      window.clearTimeout(hideTimer);
      hideTimer = null;
    }
  }

  closeBtn?.addEventListener('click', hide);

  return {
    showRandom(customLabel = null, customMessage = null) {
      if (!card || !codeEl || !msgEl) return;
      const wish = DEVELOPER_WISHES[Math.floor(Math.random() * DEVELOPER_WISHES.length)];
      codeEl.textContent = customLabel ?? wish.code;
      msgEl.textContent =
        customMessage ??
        (customLabel ? '願你今天的小願望，像流星一樣閃閃發光 ✨' : wish.message);
      if (accentEl) accentEl.style.background = customLabel ? '#FBBC05' : wish.color;

      card.classList.add('is-visible');
      if (hideTimer) window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(hide, 5000);
    },
    hide,
  };
}

function bootstrap() {
  const canvas = document.getElementById('tree-canvas');
  const stageLayer = document.getElementById('stage-layer');
  const stageHint = document.getElementById('stage-hint');

  if (!canvas || !stageLayer) return;

  const audio = createMusicBoxAudio();
  const wishCard = createWishCardPresenter();

  try {
    const sceneController = createGestureTreeScene(canvas, {
      onFirstInteract() {
        stageHint?.classList.add('is-subtle');
      },
      onOrnamentPlaced(res) {
        if (res?.added) {
          audio.playOrnamentPop();
        } else if (res?.limitReached) {
          wishCard.showRandom('MAX_ORNAMENTS = 28', '樹上已經掛滿 28 件裝飾囉！可以先清除一些再掛。');
        }
      },
      onGiftOpen() {
        audio.playGiftOpen();
        wishCard.showRandom();
      },
      onWishStar() {
        audio.playWishStar();
        wishCard.showRandom('shootStar(); // 許願流星');
      },
    });

    // 建立可重複呼叫的場景動作介面（方便手勢與按鈕共用）
    const actions = createSceneActions(sceneController, { audio });
    const gestureEngine = createGestureEngine({ sensitivity: 'relaxed' });
    const pinchCursor = document.getElementById('pinch-cursor');
    const gestureActionLabel = document.getElementById('gesture-action-label');
    let secretGiftController = null;

    // 初始化 MediaPipe Hand Landmarker（僅在按下「開啟手勢魔法」才要求權限）
    const handTracker = createHandTracker(
      {
        videoEl: document.getElementById('hand-video'),
        overlayCanvas: document.getElementById('hand-overlay'),
      },
      {
        onStatus(status) {
          if (status?.phase === 'idle' || status?.phase === 'error') {
            gestureEngine.reset();
            sceneController.setGestureRotating(false);
            sceneController.setGestureSnowControl(false, 1.0, 0.0);
            secretGiftController?.setPinchUnwrap(false);
            if (pinchCursor) pinchCursor.classList.remove('is-visible');
          }
          window.dispatchEvent(new CustomEvent('gesture-tracker-status', { detail: status }));
        },
        onHands(hands) {
          const result = gestureEngine.update(hands, performance.now());

          if (gestureActionLabel) {
            gestureActionLabel.textContent = result.statusLabel;
          }

          // 若正在拆藏起來的禮物緞帶，捏合手勢直接拉開緞帶
          if (secretGiftController?.setPinchUnwrap(result.pinch.active)) {
            return;
          }

          // 1. 食指旋鈕旋轉（操作時暫停自動旋轉）
          sceneController.setGestureRotating(result.isUserRotating);
          if (Math.abs(result.rotateDelta) > 0.0001) {
            actions.rotate(result.rotateDelta);
          }

          // 2. 捏合掛飾（跟隨指尖、放開吸附樹枝）
          const activeType = window.__selectedOrnamentType || 'bauble';
          if (result.pinch.active && pinchCursor) {
            pinchCursor.style.left = `${result.pinch.x * 100}%`;
            pinchCursor.style.top = `${result.pinch.y * 100}%`;
            pinchCursor.classList.add('is-visible');
          } else if (pinchCursor) {
            pinchCursor.classList.remove('is-visible');
          }

          if (result.pinch.released) {
            const placed = sceneController.hangOrnamentNearNormalized(
              activeType,
              result.pinch.x,
              result.pinch.y
            );
            if (placed?.added) {
              audio.playOrnamentPop();
            } else if (placed?.limitReached) {
              wishCard.showRandom('MAX_ORNAMENTS = 28', '樹上已經掛滿 28 件裝飾囉！可以先清除一些再掛。');
            }
          }

          // 3. 張掌風雪（高度控雪量、左右揮動控風向，離開後平滑恢復）
          sceneController.setGestureSnowControl(
            result.snowControl.active,
            result.snowControl.intensity ?? 1.0,
            result.snowControl.wind ?? 0.0
          );

          // 4. 握拳切燈（短暫握拳切換一次）
          if (result.toggleLights) {
            actions.toggleLights();
            audio.playOrnamentPop();
          }
        },
      }
    );

    initPanels(sceneController, { audio, wishCard, actions, handTracker, gestureEngine });
    initPartyGames(sceneController, { audio });
    initAstronomyGuide(sceneController, { audio });
    initBlindBox(sceneController, { audio });
    secretGiftController = initSecretGift(sceneController, { audio, wishCard });
    initAdventCalendar(sceneController, { audio });
    const disposeSpecials = initSpecialEffects(sceneController, { audio, wishCard });

    // 預留全域參考方便除錯與測試
    window.__gestureTree = sceneController;
    window.__gestureTreeActions = actions;
    window.__gestureEngine = gestureEngine;
    window.__secretGift = secretGiftController;

    window.addEventListener('beforeunload', () => {
      disposeSpecials?.();
      secretGiftController?.dispose?.();
      handTracker.dispose();
      audio.dispose();
      sceneController.dispose();
    });
  } catch (error) {
    console.error('[Gesture Tree] 初始化 3D 場景失敗：', error);
    showWebGLFallback(stageLayer);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
