/**
 * 🎁「你的聖誕樹，藏了一份給我的禮物」互動模組
 * 完整 5 步小儀式：
 * 1. 你準備驚喜（朋友名字、你的名字、祝福、趣味禮物券）
 * 2. 把禮物藏起來（選一顆樹上的球，編碼產生免後端專屬連結）
 * 3. 朋友來找禮物（旋轉樹身越靠近目標，燈光越亮，點選掛飾尋找）
 * 4. 親手拆開（長按或手勢捏合拉開緞帶，揭曉禮物與祝福）
 * 5. 留下紀念（整棵樹亮起、下起彩色雪，產生可下載紀念卡並可回送一份）
 */

import {
  SECRET_GIFT_HASH_PREFIX,
  VOUCHER_PRESETS,
  encodeSecretGift,
  decodeSecretGift,
  sanitizeText,
  computeAngularProximity,
  getProximityFeedback,
} from '../utils/secretGiftCodec.js';

const ORNAMENT_LABEL = {
  bauble: '聖誕球',
  star: '星星',
  bell: '鈴鐺',
  candy: '糖果拐杖',
  gingerbread: '薑餅人',
  stocking: '小襪子',
};

const ORNAMENT_ICON = {
  bauble: '🔴',
  star: '⭐',
  bell: '🔔',
  candy: '🍬',
  gingerbread: '🍪',
  stocking: '🧦',
};

function wrapCanvasText(ctx, text, maxWidth) {
  const chars = Array.from(text || '');
  const lines = [];
  let current = '';
  for (const ch of chars) {
    if (ch === '\n') {
      lines.push(current);
      current = '';
      continue;
    }
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = ch;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * 產生 1080 × 1350「你收到了一份來自＿＿的聖誕心意」PNG 紀念卡
 */
function renderMemorialCardDataUrl(gift) {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 溫暖夜藍漸層背景
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0f2747');
  bg.addColorStop(0.55, '#193a66');
  bg.addColorStop(1, '#102138');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 柔和彩色雪點
  const dots = ['#4285F4', '#EA4335', '#FBBC05', '#34A853', '#FFFFFF', '#FF8FAB'];
  for (let i = 0; i < 64; i++) {
    const x = (i * 173 + 57) % W;
    const y = (i * 229 + 41) % H;
    const r = 3 + (i % 5) * 1.6;
    ctx.globalAlpha = 0.25 + (i % 4) * 0.14;
    ctx.fillStyle = dots[i % dots.length];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 卡片主體
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  drawRoundedRect(ctx, 72, 86, W - 144, H - 172, 42);
  ctx.fill();

  // GDG 四色頂條
  const barColors = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];
  const segW = (W - 224) / 4;
  barColors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(112 + i * segW, 132, segW - 6, 12);
  });

  // 標題
  ctx.textAlign = 'center';
  ctx.fillStyle = '#4285F4';
  ctx.font = '700 32px "Noto Sans TC", "PingFang TC", sans-serif';
  ctx.fillText('GESTURE TREE · 專屬聖誕驚喜', W / 2, 224);

  ctx.fillStyle = '#0f2747';
  ctx.font = '800 50px "Noto Sans TC", "PingFang TC", sans-serif';
  const titleLines = wrapCanvasText(ctx, `你收到了一份來自 ${gift.from} 的聖誕心意`, W - 240);
  let y = 310;
  for (const line of titleLines) {
    ctx.fillText(line, W / 2, y);
    y += 68;
  }

  ctx.fillStyle = '#536884';
  ctx.font = '600 34px "Noto Sans TC", "PingFang TC", sans-serif';
  ctx.fillText(`TO：${gift.to}`, W / 2, y + 18);

  // 簡易可愛聖誕樹插畫
  const treeTopY = y + 72;
  ctx.fillStyle = '#34A853';
  for (let tier = 0; tier < 3; tier++) {
    const ty = treeTopY + tier * 56;
    const hw = 54 + tier * 36;
    ctx.beginPath();
    ctx.moveTo(W / 2, ty);
    ctx.lineTo(W / 2 - hw, ty + 84);
    ctx.lineTo(W / 2 + hw, ty + 84);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#FBBC05';
  ctx.beginPath();
  ctx.arc(W / 2, treeTopY - 8, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#EA4335';
  ctx.beginPath(); ctx.arc(W / 2 - 36, treeTopY + 128, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4285F4';
  ctx.beginPath(); ctx.arc(W / 2 + 44, treeTopY + 148, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FBBC05';
  ctx.beginPath(); ctx.arc(W / 2 + 12, treeTopY + 90, 10, 0, Math.PI * 2); ctx.fill();

  // 祝福內容框
  const wishTop = treeTopY + 236;
  ctx.fillStyle = '#f4f8ff';
  drawRoundedRect(ctx, 130, wishTop, W - 260, 210, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(66, 133, 244, 0.25)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#18304e';
  ctx.font = '600 36px "Noto Sans TC", "PingFang TC", sans-serif';
  const wishLines = wrapCanvasText(ctx, `「${gift.wish}」`, W - 340).slice(0, 3);
  let wy = wishTop + 82;
  for (const line of wishLines) {
    ctx.fillText(line, W / 2, wy);
    wy += 54;
  }

  // 趣味禮物券區塊
  const vTop = wishTop + 250;
  ctx.fillStyle = '#fff9e6';
  drawRoundedRect(ctx, 130, vTop, W - 260, 168, 28);
  ctx.fill();
  ctx.setLineDash([12, 10]);
  ctx.strokeStyle = '#fbbc05';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#9c6800';
  ctx.font = '700 28px "Noto Sans TC", "PingFang TC", sans-serif';
  ctx.fillText('🎟️ 專屬趣味禮物券', W / 2, vTop + 56);
  ctx.fillStyle = '#1f2937';
  ctx.font = '800 42px "Noto Sans TC", "PingFang TC", sans-serif';
  const vLines = wrapCanvasText(ctx, gift.voucher, W - 340).slice(0, 2);
  let vy = vTop + 118;
  for (const line of vLines) {
    ctx.fillText(line, W / 2, vy);
    vy += 48;
  }

  // 頁尾日期
  const today = new Date().toLocaleDateString('zh-TW', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  ctx.fillStyle = '#7b8da6';
  ctx.font = '500 26px "Noto Sans TC", "PingFang TC", sans-serif';
  ctx.fillText(`拆開日期：${today} · 親手封存的聖誕心意`, W / 2, H - 140);

  return canvas.toDataURL('image/png');
}

export function initSecretGift(sceneController, { audio, wishCard } = {}) {
  const openBtn = document.getElementById('fun-secret-gift-btn');
  const creatorModal = document.getElementById('secret-creator-modal');
  const creatorClose = document.getElementById('secret-creator-close');
  const toInput = document.getElementById('sg-to-input');
  const fromInput = document.getElementById('sg-from-input');
  const wishInput = document.getElementById('sg-wish-input');
  const voucherInput = document.getElementById('sg-voucher-input');
  const presetWrap = document.getElementById('sg-voucher-presets');
  const ornamentPicker = document.getElementById('sg-ornament-picker');
  const quickDecorBtn = document.getElementById('sg-quick-decor-btn');
  const generateBtn = document.getElementById('sg-generate-btn');
  const linkBox = document.getElementById('sg-link-box');
  const linkInput = document.getElementById('sg-link-input');
  const copyBtn = document.getElementById('sg-copy-btn');
  const previewBtn = document.getElementById('sg-preview-btn');
  const creatorStatus = document.getElementById('sg-creator-status');

  // 尋找模式橫幅
  const finderBanner = document.getElementById('sg-finder-banner');
  const finderTitle = document.getElementById('sg-finder-title');
  const finderHint = document.getElementById('sg-finder-hint');
  const finderMeterFill = document.getElementById('sg-finder-meter-fill');
  const finderExitBtn = document.getElementById('sg-finder-exit-btn');

  // 拆緞帶視窗
  const unwrapModal = document.getElementById('sg-unwrap-modal');
  const unwrapHoldBtn = document.getElementById('sg-unwrap-hold-btn');
  const unwrapBarFill = document.getElementById('sg-unwrap-bar-fill');
  const unwrapProgressText = document.getElementById('sg-unwrap-progress-text');
  const unwrapCloseBtn = document.getElementById('sg-unwrap-close');

  // 揭曉紀念卡視窗
  const revealModal = document.getElementById('sg-reveal-modal');
  const revealTitle = document.getElementById('sg-reveal-title');
  const revealWish = document.getElementById('sg-reveal-wish');
  const revealVoucher = document.getElementById('sg-reveal-voucher');
  const revealImg = document.getElementById('sg-reveal-card-img');
  const revealDownload = document.getElementById('sg-reveal-download');
  const revealReplyBtn = document.getElementById('sg-reveal-reply-btn');
  const revealCloseBtn = document.getElementById('sg-reveal-close');

  let selectedTargetIndex = 0;
  let lastGeneratedGift = null;
  let activeGift = null;
  let proximityRafId = 0;
  let unwrapProgress = 0;
  let isHoldingRibbon = false;
  let unwrapLastTs = 0;
  let unwrapRafId = 0;
  let revealed = false;

  // 建立預設禮物券快選按鈕
  if (presetWrap) {
    presetWrap.innerHTML = '';
    for (const preset of VOUCHER_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sg-preset-chip';
      btn.textContent = preset;
      btn.addEventListener('click', () => {
        if (voucherInput) voucherInput.value = preset;
      });
      presetWrap.appendChild(btn);
    }
  }

  function renderOrnamentChoices() {
    if (!ornamentPicker) return;
    const list = sceneController.getOrnamentSnapshot();
    ornamentPicker.innerHTML = '';

    if (list.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'sg-empty-note';
      empty.textContent = '樹上還沒有掛飾喔！點「幫我掛上 5 顆彩球」就能馬上選一顆藏禮物。';
      ornamentPicker.appendChild(empty);
      return;
    }

    if (selectedTargetIndex >= list.length) selectedTargetIndex = 0;

    list.forEach((o, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sg-ornament-btn${idx === selectedTargetIndex ? ' is-selected' : ''}`;
      btn.textContent = `${ORNAMENT_ICON[o.type] || '🎄'} #${idx + 1} ${ORNAMENT_LABEL[o.type] || '掛飾'}`;
      btn.addEventListener('click', () => {
        selectedTargetIndex = idx;
        renderOrnamentChoices();
      });
      ornamentPicker.appendChild(btn);
    });
  }

  function setModalVisible(modal, visible) {
    if (!modal) return;
    modal.classList.toggle('is-open', visible);
    modal.setAttribute('aria-hidden', String(!visible));
  }

  function openCreator() {
    renderOrnamentChoices();
    if (linkBox) linkBox.hidden = true;
    if (creatorStatus) creatorStatus.textContent = '';
    setModalVisible(creatorModal, true);
  }

  function ensureStarterOrnaments() {
    const types = ['bauble', 'star', 'bell', 'candy', 'stocking'];
    for (const t of types) {
      sceneController.addOrnament(t, null);
    }
    audio?.playOrnamentPop?.();
    renderOrnamentChoices();
  }

  quickDecorBtn?.addEventListener('click', ensureStarterOrnaments);

  openBtn?.addEventListener('click', openCreator);
  creatorClose?.addEventListener('click', () => setModalVisible(creatorModal, false));
  creatorModal?.addEventListener('click', (e) => {
    if (e.target === creatorModal) setModalVisible(creatorModal, false);
  });

  generateBtn?.addEventListener('click', () => {
    let ornaments = sceneController.getOrnamentSnapshot();
    if (ornaments.length === 0) {
      ensureStarterOrnaments();
      ornaments = sceneController.getOrnamentSnapshot();
      selectedTargetIndex = Math.min(2, ornaments.length - 1);
    }

    const state = sceneController.getState();
    const rawGift = {
      to: sanitizeText(toInput?.value || '', 20) || '親愛的朋友',
      from: sanitizeText(fromInput?.value || '', 20) || '一位好朋友',
      wish: sanitizeText(wishInput?.value || '', 80) || '願你的聖誕節溫暖又閃亮！',
      voucher: sanitizeText(voucherInput?.value || '', 40) || '一次火鍋請客券',
      targetIndex: Math.max(0, Math.min(ornaments.length - 1, selectedTargetIndex)),
      theme: state.theme,
      lightMode: state.lightMode,
      ornaments,
    };

    const token = encodeSecretGift(rawGift);
    const shareUrl = `${window.location.origin}${window.location.pathname}${SECRET_GIFT_HASH_PREFIX}${token}`;
    lastGeneratedGift = decodeSecretGift(token);

    if (linkInput) linkInput.value = shareUrl;
    if (linkBox) linkBox.hidden = false;
    if (creatorStatus) {
      creatorStatus.textContent = `✅ 已封存進第 #${rawGift.targetIndex + 1} 顆掛飾！提醒：拿到連結的人都能讀取內容。`;
    }
    audio?.playOrnamentPop?.();
  });

  copyBtn?.addEventListener('click', async () => {
    if (!linkInput?.value) return;
    try {
      await navigator.clipboard.writeText(linkInput.value);
      if (creatorStatus) creatorStatus.textContent = '📋 專屬分享連結已複製，快傳給朋友吧！';
    } catch {
      linkInput.select();
      if (creatorStatus) creatorStatus.textContent = '請按 Ctrl/Cmd + C 複製選取的連結。';
    }
  });

  previewBtn?.addEventListener('click', () => {
    if (!lastGeneratedGift) return;
    setModalVisible(creatorModal, false);
    enterFinderMode(lastGeneratedGift);
  });

  // ===== 尋找模式（朋友視角）=====
  function stopFinderMode() {
    activeGift = null;
    revealed = false;
    if (proximityRafId) {
      cancelAnimationFrame(proximityRafId);
      proximityRafId = 0;
    }
    sceneController.setOrnamentClickHandler(null);
    sceneController.setHiddenGiftHighlight(-1, 0);
    sceneController.setProximityGlow(0);
    sceneController.setRainbowSnow(false);
    finderBanner?.classList.remove('is-visible');
    if (window.location.hash.startsWith(SECRET_GIFT_HASH_PREFIX)) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  function updateFinderProximityLoop() {
    if (!activeGift || revealed) return;
    proximityRafId = requestAnimationFrame(updateFinderProximityLoop);

    const target = activeGift.ornaments[activeGift.targetIndex];
    if (!target) return;

    const closeness = computeAngularProximity(
      target.x,
      target.z,
      sceneController.getTreeRotationY()
    );
    const fb = getProximityFeedback(closeness);

    sceneController.setProximityGlow(fb.lightBoost);
    sceneController.setHiddenGiftHighlight(activeGift.targetIndex, closeness);

    if (finderMeterFill) {
      finderMeterFill.style.width = `${Math.round(closeness * 100)}%`;
    }
    if (finderHint) {
      finderHint.textContent = fb.label;
    }
  }

  function enterFinderMode(gift) {
    if (!gift || !Array.isArray(gift.ornaments) || gift.ornaments.length === 0) return;
    activeGift = gift;
    revealed = false;
    unwrapProgress = 0;
    isHoldingRibbon = false;

    sceneController.setFormation('tree');
    sceneController.setTheme(gift.theme);
    sceneController.setLightMode(gift.lightMode);
    sceneController.setLightsBright(true);
    sceneController.setRainbowSnow(false);
    sceneController.loadOrnamentSnapshot(gift.ornaments);
    sceneController.setAutoRotate(false);

    if (finderTitle) {
      finderTitle.textContent = `🎁 這棵樹，藏了一份給 ${gift.to} 的驚喜`;
    }
    finderBanner?.classList.add('is-visible');

    sceneController.setOrnamentClickHandler((clickedIdx) => {
      if (!activeGift || revealed) return;
      if (clickedIdx === activeGift.targetIndex) {
        audio?.playOrnamentPop?.();
        sceneController.triggerConfettiAtOrnament(clickedIdx);
        openUnwrapModal();
      } else {
        sceneController.nudgeOrnament(clickedIdx);
        if (finderHint) {
          finderHint.textContent = '這顆裡面只有暖暖的松果香～再轉轉看別顆吧！';
        }
        wishCard?.showRandom('hint(); // 再找找看', '不是這顆喔～越靠近目標，聖誕樹的燈光會越亮！');
      }
    });

    if (proximityRafId) cancelAnimationFrame(proximityRafId);
    proximityRafId = requestAnimationFrame(updateFinderProximityLoop);
  }

  finderExitBtn?.addEventListener('click', stopFinderMode);

  // ===== 親手拆開緞帶（長按或手勢捏合）=====
  function renderUnwrapBar() {
    const pct = Math.round(unwrapProgress * 100);
    if (unwrapBarFill) unwrapBarFill.style.width = `${pct}%`;
    if (unwrapProgressText) {
      unwrapProgressText.textContent = pct >= 100 ? '拆開啦！🎉' : `拉開緞帶進度 ${pct}%`;
    }
  }

  function completeUnwrap() {
    if (!activeGift || revealed) return;
    revealed = true;
    isHoldingRibbon = false;
    setModalVisible(unwrapModal, false);

    // 整棵樹亮起 + 下起彩色雪 + 灑彩紙
    sceneController.setLightsBright(true);
    sceneController.setProximityGlow(1.0);
    sceneController.setRainbowSnow(true);
    sceneController.setSnowEnabled(true);
    sceneController.triggerConfettiAtOrnament(activeGift.targetIndex);
    audio?.playGiftOpen?.();

    const cardUrl = renderMemorialCardDataUrl(activeGift);
    if (revealTitle) {
      revealTitle.textContent = `你收到了一份來自 ${activeGift.from} 的聖誕心意`;
    }
    if (revealWish) {
      revealWish.textContent = `「${activeGift.wish}」`;
    }
    if (revealVoucher) {
      revealVoucher.textContent = activeGift.voucher;
    }
    if (revealImg) {
      revealImg.src = cardUrl;
    }
    if (revealDownload) {
      revealDownload.href = cardUrl;
      revealDownload.download = `gesture-tree-gift-${Date.now()}.png`;
    }

    finderBanner?.classList.remove('is-visible');
    setModalVisible(revealModal, true);
  }

  function unwrapTick(now) {
    if (!unwrapModal?.classList.contains('is-open') || revealed) {
      unwrapRafId = 0;
      return;
    }
    const dt = Math.min((now - unwrapLastTs) / 1000, 0.05);
    unwrapLastTs = now;

    if (isHoldingRibbon) {
      unwrapProgress = Math.min(1, unwrapProgress + dt * 0.92);
    } else if (unwrapProgress > 0) {
      unwrapProgress = Math.max(0, unwrapProgress - dt * 0.35);
    }

    renderUnwrapBar();
    if (unwrapProgress >= 1) {
      completeUnwrap();
      return;
    }
    unwrapRafId = requestAnimationFrame(unwrapTick);
  }

  function openUnwrapModal() {
    unwrapProgress = 0;
    isHoldingRibbon = false;
    renderUnwrapBar();
    setModalVisible(unwrapModal, true);
    unwrapLastTs = performance.now();
    if (unwrapRafId) cancelAnimationFrame(unwrapRafId);
    unwrapRafId = requestAnimationFrame(unwrapTick);
  }

  function setHoldRibbon(active) {
    isHoldingRibbon = Boolean(active);
  }

  unwrapHoldBtn?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    setHoldRibbon(true);
  });
  window.addEventListener('pointerup', () => setHoldRibbon(false));
  window.addEventListener('pointercancel', () => setHoldRibbon(false));
  unwrapCloseBtn?.addEventListener('click', () => {
    setHoldRibbon(false);
    setModalVisible(unwrapModal, false);
  });

  revealCloseBtn?.addEventListener('click', () => setModalVisible(revealModal, false));
  revealReplyBtn?.addEventListener('click', () => {
    setModalVisible(revealModal, false);
    const oldSender = activeGift?.from || '';
    stopFinderMode();
    if (toInput && oldSender) toInput.value = oldSender;
    openCreator();
  });

  // 自動偵測網址中的 #gift=... 進入尋找模式
  const initialGift = decodeSecretGift(window.location.hash);
  if (initialGift) {
    window.setTimeout(() => enterFinderMode(initialGift), 260);
  }

  return {
    isFinderActive() {
      return Boolean(activeGift && !revealed);
    },
    isUnwrapOpen() {
      return Boolean(unwrapModal?.classList.contains('is-open') && !revealed);
    },
    /** 供手勢捏合直接拉開緞帶 */
    setPinchUnwrap(active) {
      if (!unwrapModal?.classList.contains('is-open') || revealed) return false;
      isHoldingRibbon = Boolean(active);
      return true;
    },
    openCreator,
    dispose() {
      if (proximityRafId) cancelAnimationFrame(proximityRafId);
      if (unwrapRafId) cancelAnimationFrame(unwrapRafId);
      sceneController.setOrnamentClickHandler(null);
    },
  };
}
