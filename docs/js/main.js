/**
 * Gesture Tree｜掌心聖誕 — 應用程式進入點
 * 整合 3D 場景、可重複呼叫動作 API、音樂盒音效、願望卡與 MediaPipe 手部辨識。
 */

import { createGestureTreeScene } from './scene/createScene.js';
import { initPanels } from './ui/panels.js';
import { initPartyGames } from './ui/partyGames.js';
import { initAstronomyGuide } from './ui/astronomy.js';
import { createMusicBoxAudio } from './utils/audio.js';
import { DEVELOPER_WISHES } from './utils/wishes.js';
import { createSceneActions } from './controls/gestureActions.js';
import { createHandTracker } from './vision/handTracker.js';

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

    // 建立可重複呼叫的場景動作介面（方便下一階段直接接上手勢控制）
    const actions = createSceneActions(sceneController, { audio });

    // 初始化 MediaPipe Hand Landmarker（僅在按下「開啟手勢魔法」才要求權限）
    const handTracker = createHandTracker(
      {
        videoEl: document.getElementById('hand-video'),
        overlayCanvas: document.getElementById('hand-overlay'),
      },
      {
        onStatus(status) {
          window.dispatchEvent(new CustomEvent('gesture-tracker-status', { detail: status }));
        },
        onHands() {
          // 此階段僅完成手部辨識與骨架顯示，尚未綁定旋轉或掛飾手勢
        },
      }
    );

    initPanels(sceneController, { audio, wishCard, actions, handTracker });
    initPartyGames(sceneController, { audio });
    initAstronomyGuide(sceneController, { audio });

    // 預留全域參考方便未來除錯與下一階段手勢模組對接
    window.__gestureTree = sceneController;
    window.__gestureTreeActions = actions;

    window.addEventListener('beforeunload', () => {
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
