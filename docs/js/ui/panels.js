/**
 * 介面面板、下方場景操作列、願望卡、PNG 聖誕卡預覽與手勢攝影機 UI 控制模組
 */

import { generateChristmasCardDataUrl } from '../utils/cardGenerator.js';
import {
  MAX_WISH_LENGTH,
  getWishLength,
  loadSavedWish,
  sanitizeWish,
  saveWish,
} from '../utils/wishStorage.js';

function isolatePointerEvents(element) {
  if (!element) return;
  const stop = (event) => {
    event.stopPropagation();
  };
  element.addEventListener('pointerdown', stop);
  element.addEventListener('touchstart', stop, { passive: true });
}

export function initPanels(sceneController, extras = {}) {
  const {
    audio = null,
    wishCard = null,
    actions = null,
    handTracker = null,
    gestureEngine = null,
  } = extras;

  const appShell = document.getElementById('app-shell');
  const decorationPanel = document.getElementById('decoration-panel');
  const gesturePanel = document.getElementById('gesture-panel');
  const controlBar = document.getElementById('scene-control-bar');
  const mobileTriggers = document.getElementById('mobile-panel-triggers');
  const funActions = document.getElementById('fun-actions');
  const wishCardEl = document.getElementById('wish-card');
  const cardModal = document.getElementById('card-modal');
  const howtoModal = document.getElementById('howto-modal');
  const backdrop = document.getElementById('sheet-backdrop');

  // 防止點擊任何按鈕、輸入框或操作列時誤觸背景拖曳
  [
    controlBar,
    decorationPanel,
    gesturePanel,
    mobileTriggers,
    funActions,
    wishCardEl,
    cardModal,
    howtoModal,
  ].forEach(isolatePointerEvents);

  // 下方操作列按鈕
  const snowBtn = document.getElementById('btn-snow');
  const lightsBtn = document.getElementById('btn-lights');
  const galaxyBtn = document.getElementById('btn-galaxy');
  const gatherBtn = document.getElementById('btn-gather');
  const resetAllBtn = document.getElementById('btn-reset-all');
  const themeButtons = Array.from(document.querySelectorAll('[data-theme-choice]'));

  // 左側面板：燈效、視角、6 款裝飾盤、願望輸入與保存聖誕卡
  const autoRotateBtn = document.getElementById('btn-auto-rotate');
  const resetViewBtn = document.getElementById('btn-reset-view');
  const modeButtons = Array.from(document.querySelectorAll('[data-light-mode]'));

  const ornamentButtons = Array.from(document.querySelectorAll('[data-ornament-type]'));
  const ornamentCountEl = document.getElementById('ornament-count');
  const ornamentHintEl = document.getElementById('ornament-mode-hint');
  const autoHangBtn = document.getElementById('btn-auto-hang');
  const clearOrnamentsBtn = document.getElementById('btn-clear-ornaments');

  const wishInput = document.getElementById('wish-input');
  const wishCounter = document.getElementById('wish-counter');
  const wishSavedBadge = document.getElementById('wish-saved-badge');
  const saveCardBtn = document.getElementById('btn-save-card');

  // 聖誕卡預覽視窗
  const cardPreviewImg = document.getElementById('card-preview-img');
  const cardDownloadLink = document.getElementById('card-download-link');
  const cardModalCloseBtn = document.getElementById('card-modal-close');

  // 右側面板：MediaPipe 手勢預覽
  const handToggleBtn = document.getElementById('btn-hand-toggle');
  const handStatusBadge = document.getElementById('hand-status-badge');
  const handStatusDetail = document.getElementById('hand-status-detail');
  const cameraStage = document.getElementById('camera-stage');

  // 手機抽屜觸發按鈕
  const mobileDecorBtn = document.getElementById('mobile-decor-btn');
  const mobileGestureBtn = document.getElementById('mobile-gesture-btn');
  const closeButtons = Array.from(document.querySelectorAll('[data-close-sheet]'));

  let activeSheet = null;
  let selectedOrnament = 'bauble';
  let currentWish = loadSavedWish();

  function closeAllSheets() {
    activeSheet = null;
    decorationPanel?.classList.remove('is-open');
    gesturePanel?.classList.remove('is-open');
    backdrop?.classList.remove('is-visible');
    mobileDecorBtn?.classList.remove('is-active');
    mobileGestureBtn?.classList.remove('is-active');
    mobileDecorBtn?.setAttribute('aria-expanded', 'false');
    mobileGestureBtn?.setAttribute('aria-expanded', 'false');
  }

  function openSheet(which) {
    if (activeSheet === which) {
      closeAllSheets();
      return;
    }

    closeAllSheets();
    activeSheet = which;

    if (which === 'decor' && decorationPanel) {
      decorationPanel.classList.add('is-open');
      mobileDecorBtn?.classList.add('is-active');
      mobileDecorBtn?.setAttribute('aria-expanded', 'true');
    } else if (which === 'gesture' && gesturePanel) {
      gesturePanel.classList.add('is-open');
      mobileGestureBtn?.classList.add('is-active');
      mobileGestureBtn?.setAttribute('aria-expanded', 'true');
    }

    backdrop?.classList.add('is-visible');
  }

  // ---- 6 款裝飾盤選擇與掛上 ----
  function syncOrnamentSelection() {
    sceneController.setPendingOrnament?.(selectedOrnament);
    for (const btn of ornamentButtons) {
      const isSelected = btn.dataset.ornamentType === selectedOrnament;
      btn.classList.toggle('is-selected', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));
    }
    if (ornamentHintEl) {
      const activeBtn = ornamentButtons.find((b) => b.dataset.ornamentType === selectedOrnament);
      const name = activeBtn?.dataset.ornamentLabel || '聖誕球';
      ornamentHintEl.textContent = `已選「${name}」，點擊樹上即可掛上`;
    }
  }

  function updateOrnamentCount() {
    if (!ornamentCountEl) return;
    const count = sceneController.getOrnamentCount?.() ?? 0;
    const max = sceneController.getMaxOrnamentCount?.() ?? 28;
    ornamentCountEl.textContent = `${count} / ${max}`;
  }

  for (const btn of ornamentButtons) {
    btn.addEventListener('click', () => {
      selectedOrnament = btn.dataset.ornamentType;
      syncOrnamentSelection();
    });
  }

  autoHangBtn?.addEventListener('click', () => {
    const res = actions
      ? actions.hangOrnament(selectedOrnament, null)
      : sceneController.addOrnament(selectedOrnament, null);
    if (res?.limitReached) {
      wishCard?.showRandom('MAX_ORNAMENTS = 28', '樹上已經掛滿 28 件裝飾囉！可以先清除一些再掛。');
    }
    updateOrnamentCount();
  });

  clearOrnamentsBtn?.addEventListener('click', () => {
    if (actions) actions.clearOrnaments();
    else sceneController.clearOrnaments();
    updateOrnamentCount();
  });

  syncOrnamentSelection();
  updateOrnamentCount();

  // ---- 寄一個願望（最多 60 字、安全純文字、localStorage 保存）----
  function syncWishUI(text) {
    const len = getWishLength(text);
    if (wishCounter) {
      wishCounter.textContent = `${len} / ${MAX_WISH_LENGTH}`;
    }
  }

  if (wishInput) {
    wishInput.value = currentWish;
    syncWishUI(currentWish);

    wishInput.addEventListener('input', () => {
      const raw = wishInput.value;
      const sanitizedLen = getWishLength(raw);
      if (sanitizedLen > MAX_WISH_LENGTH) {
        const clipped = sanitizeWish(raw);
        wishInput.value = clipped;
      }
      currentWish = saveWish(wishInput.value);
      syncWishUI(wishInput.value);
      if (wishSavedBadge) {
        wishSavedBadge.textContent = currentWish ? '已自動保存' : '尚未填寫';
      }
    });

    if (wishSavedBadge) {
      wishSavedBadge.textContent = currentWish ? '已自動保存' : '尚未填寫';
    }
  }

  // ---- 保存聖誕卡（1200 × 1500 直式 PNG 預覽與下載）----
  function closeCardModal() {
    cardModal?.classList.remove('is-open');
    cardModal?.setAttribute('aria-hidden', 'true');
  }

  saveCardBtn?.addEventListener('click', (event) => {
    event.stopPropagation();
    closeAllSheets();
    try {
      const state = sceneController.getState();
      const dataUrl = generateChristmasCardDataUrl(sceneController.getCanvas(), {
        theme: state.theme,
        wish: currentWish,
        renderNow: () => sceneController.renderNow(),
      });

      if (cardPreviewImg) cardPreviewImg.src = dataUrl;
      if (cardDownloadLink) {
        cardDownloadLink.href = dataUrl;
        cardDownloadLink.download = `gesture-tree-card-${state.theme}.png`;
      }
      cardModal?.classList.add('is-open');
      cardModal?.setAttribute('aria-hidden', 'false');
    } catch (err) {
      console.error('[Gesture Tree] 產生聖誕卡失敗：', err);
      wishCard?.showRandom('cardError()', '暫時無法產生聖誕卡，請稍後再試。');
    }
  });

  cardModalCloseBtn?.addEventListener('click', closeCardModal);
  cardModal?.addEventListener('click', (e) => {
    if (e.target === cardModal) closeCardModal();
  });

  // ---- MediaPipe 手勢攝影機控制 ----
  function updateTrackerStatusUI(status) {
    if (!status) return;
    const { phase, text, detail } = status;

    if (handStatusBadge) {
      handStatusBadge.textContent = text;
      handStatusBadge.dataset.phase = phase;
    }
    if (handStatusDetail) {
      handStatusDetail.textContent = detail;
    }
    if (cameraStage) {
      cameraStage.classList.toggle('is-streaming', phase === 'searching' || phase === 'detected' || phase === 'loading');
    }
    if (handToggleBtn) {
      const active = phase === 'loading' || phase === 'searching' || phase === 'detected';
      handToggleBtn.classList.toggle('is-active', active);
      handToggleBtn.setAttribute('aria-pressed', String(active));
      handToggleBtn.textContent = active ? '關閉攝影機' : '開啟手勢魔法';
    }
  }

  window.addEventListener('gesture-tracker-status', (e) => {
    updateTrackerStatusUI(e.detail);
  });

  handToggleBtn?.addEventListener('click', () => {
    if (!handTracker) return;
    handTracker.toggle();
  });

  // ---- 統一場景狀態同步 ----
  function syncUI(state) {
    if (appShell) {
      appShell.dataset.theme = state.theme;
      appShell.classList.toggle('is-snow-off', !state.snowEnabled);
      appShell.classList.toggle('is-lights-dimmed', !state.lightsBright);
    }

    if (snowBtn) {
      snowBtn.setAttribute('aria-pressed', String(state.snowEnabled));
      snowBtn.classList.toggle('is-active', state.snowEnabled);
      const tag = snowBtn.querySelector('[data-state-text]');
      if (tag) tag.textContent = state.snowEnabled ? '開' : '關';
    }

    if (lightsBtn) {
      lightsBtn.setAttribute('aria-pressed', String(state.lightsBright));
      lightsBtn.classList.toggle('is-active', state.lightsBright);
      const tag = lightsBtn.querySelector('[data-state-text]');
      if (tag) tag.textContent = state.lightsBright ? '亮' : '柔';
    }

    const isGalaxy = state.formation === 'galaxy';
    if (galaxyBtn) {
      galaxyBtn.setAttribute('aria-pressed', String(isGalaxy));
      galaxyBtn.classList.toggle('is-active', isGalaxy);
    }
    if (gatherBtn) {
      gatherBtn.setAttribute('aria-pressed', String(!isGalaxy));
      gatherBtn.classList.toggle('is-active', !isGalaxy);
    }

    for (const btn of themeButtons) {
      const isCurrent = btn.dataset.themeChoice === state.theme;
      btn.classList.toggle('is-active', isCurrent);
      btn.setAttribute('aria-checked', String(isCurrent));
    }

    for (const btn of modeButtons) {
      const isCurrent = btn.dataset.lightMode === state.lightMode;
      btn.classList.toggle('is-active', isCurrent);
      btn.setAttribute('aria-pressed', String(isCurrent));
    }

    if (autoRotateBtn) {
      autoRotateBtn.setAttribute('aria-pressed', String(state.autoRotate));
      const label = autoRotateBtn.querySelector('[data-label]');
      if (label) {
        label.textContent = state.autoRotate ? '自動旋轉：開' : '自動旋轉：關';
      }
    }

    updateOrnamentCount();
  }

  sceneController.subscribe(syncUI);

  // 下方操作列事件（透過可重複呼叫的 actions API 執行）
  snowBtn?.addEventListener('click', () => {
    if (actions) actions.toggleSnow();
    else sceneController.toggleSnow();
  });

  lightsBtn?.addEventListener('click', () => {
    if (actions) actions.toggleLights();
    else sceneController.toggleLights();
  });

  galaxyBtn?.addEventListener('click', () => sceneController.setFormation('galaxy'));
  gatherBtn?.addEventListener('click', () => sceneController.setFormation('tree'));
  for (const btn of themeButtons) {
    btn.addEventListener('click', () => sceneController.setTheme(btn.dataset.themeChoice));
  }
  resetAllBtn?.addEventListener('click', () => sceneController.resetAll());

  for (const btn of modeButtons) {
    btn.addEventListener('click', () => sceneController.setLightMode(btn.dataset.lightMode));
  }
  autoRotateBtn?.addEventListener('click', () => sceneController.setAutoRotate(!sceneController.isAutoRotate()));
  resetViewBtn?.addEventListener('click', () => sceneController.resetView());

  // 趣味快捷按鈕
  document.getElementById('fun-wish-btn')?.addEventListener('click', () => {
    sceneController.triggerWishStar();
    audio?.playWishStar();
    wishCard?.showRandom('shootStar(); // 許願流星');
  });

  document.getElementById('fun-gift-btn')?.addEventListener('click', () => {
    sceneController.openRandomGift();
    audio?.playGiftOpen();
    wishCard?.showRandom();
  });

  const audioBtn = document.getElementById('fun-audio-btn');
  audioBtn?.addEventListener('click', () => {
    if (!audio) return;
    const isOn = audio.toggle();
    audioBtn.classList.toggle('is-active', isOn);
    audioBtn.setAttribute('aria-pressed', String(isOn));
    audioBtn.textContent = isOn ? '♪ 音效：開' : '♪ 音效：關';
  });

  // 手機抽屜切換
  mobileDecorBtn?.addEventListener('click', () => openSheet('decor'));
  mobileGestureBtn?.addEventListener('click', () => openSheet('gesture'));
  backdrop?.addEventListener('click', closeAllSheets);
  for (const closeBtn of closeButtons) {
    closeBtn.addEventListener('click', closeAllSheets);
  }

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeCardModal();
      if (activeSheet) closeAllSheets();
    }
  });

  window.matchMedia('(min-width: 1024px)').addEventListener('change', (event) => {
    if (event.matches) closeAllSheets();
  });

  // ---- 食指旋鈕靈敏度模式（輕鬆／標準／精準，預設輕鬆）----
  const sensButtons = Array.from(document.querySelectorAll('[data-gesture-sens]'));
  for (const btn of sensButtons) {
    btn.addEventListener('click', () => {
      const key = btn.dataset.gestureSens;
      gestureEngine?.setSensitivity?.(key);
      for (const other of sensButtons) {
        const active = other === btn;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', String(active));
      }
    });
  }

  // ---- 怎麼玩說明視窗 ----
  const howtoOpenBtn = document.getElementById('fun-howto-btn');
  const howtoCloseBtn = document.getElementById('howto-modal-close');
  function closeHowto() {
    howtoModal?.classList.remove('is-open');
    howtoModal?.setAttribute('aria-hidden', 'true');
  }
  howtoOpenBtn?.addEventListener('click', () => {
    howtoModal?.classList.add('is-open');
    howtoModal?.setAttribute('aria-hidden', 'false');
  });
  howtoCloseBtn?.addEventListener('click', closeHowto);
  howtoModal?.addEventListener('click', (e) => {
    if (e.target === howtoModal) closeHowto();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && howtoModal?.classList.contains('is-open')) closeHowto();
  });
}
