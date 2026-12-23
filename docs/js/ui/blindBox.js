/**
 * 聖誕驚喜盲盒互動控制器
 * - 點三下按鈕拆開禮物（含短暫搖動 → 拆包裝 → 揭曉動畫）
 * - 揭曉可收藏、可下載的 GDG 四色禮物卡
 * - 提供「再開一份」與「我的收藏」（localStorage 保存，集滿前不重複）
 */

import {
  BLIND_BOX_GIFTS,
  loadBlindBoxCollection,
  pickNextBlindBoxGift,
  renderBlindBoxCardDataUrl,
  saveBlindBoxCollection,
} from '../utils/blindBoxData.js';

function isolatePointerEvents(el) {
  if (!el) return;
  const stop = (e) => e.stopPropagation();
  el.addEventListener('pointerdown', stop);
  el.addEventListener('touchstart', stop, { passive: true });
}

export function initBlindBox(sceneController, extras = {}) {
  const { audio = null } = extras;

  const openBtn = document.getElementById('fun-blindbox-btn');
  const modal = document.getElementById('blindbox-modal');
  const closeBtn = document.getElementById('blindbox-modal-close');
  const tabButtons = Array.from(document.querySelectorAll('[data-bb-tab]'));
  const panes = Array.from(document.querySelectorAll('[data-bb-pane]'));

  const boxVisual = document.getElementById('bb-box-visual');
  const tapBtn = document.getElementById('bb-tap-btn');
  const progressText = document.getElementById('bb-progress-text');
  const stageUnbox = document.getElementById('bb-stage-unbox');
  const stageReveal = document.getElementById('bb-stage-reveal');

  const revealCardEl = document.getElementById('bb-reveal-card');
  const revealIconEl = document.getElementById('bb-reveal-icon');
  const revealTagEl = document.getElementById('bb-reveal-tag');
  const revealTitleEl = document.getElementById('bb-reveal-title');
  const revealWishEl = document.getElementById('bb-reveal-wish');
  const revealNewBadge = document.getElementById('bb-reveal-new');
  const downloadLink = document.getElementById('bb-download-link');
  const openAgainBtn = document.getElementById('bb-open-again-btn');
  const goCollectionBtn = document.getElementById('bb-go-collection-btn');

  const collectionCountEl = document.getElementById('bb-collection-count');
  const collectionGridEl = document.getElementById('bb-collection-grid');

  isolatePointerEvents(modal);

  let collection = loadBlindBoxCollection();
  let taps = 0;
  let isRevealing = false;
  let revealTimer = null;

  function switchTab(target) {
    for (const b of tabButtons) {
      const active = b.dataset.bbTab === target;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    }
    for (const p of panes) {
      p.classList.toggle('is-active', p.dataset.bbPane === target);
    }
    if (target === 'collection') {
      renderCollection();
    }
  }

  function resetUnboxStage() {
    if (revealTimer) {
      window.clearTimeout(revealTimer);
      revealTimer = null;
    }
    taps = 0;
    isRevealing = false;
    stageUnbox?.classList.remove('is-hidden');
    stageReveal?.classList.add('is-hidden');
    boxVisual?.classList.remove('is-shaking', 'is-unwrapping');
    if (tapBtn) {
      tapBtn.disabled = false;
      tapBtn.textContent = '點一下拆盲盒（0 / 3）';
    }
    if (progressText) {
      progressText.textContent = `已收藏 ${collection.length} / ${BLIND_BOX_GIFTS.length} 款 · 集滿前不重複！`;
    }
  }

  function renderCollection() {
    const owned = new Set(collection);
    if (collectionCountEl) {
      collectionCountEl.textContent = `已收藏 ${collection.length} / ${BLIND_BOX_GIFTS.length} 款`;
    }
    if (!collectionGridEl) return;
    collectionGridEl.innerHTML = '';

    for (const gift of BLIND_BOX_GIFTS) {
      const isOwned = owned.has(gift.id);
      const item = document.createElement('div');
      item.className = isOwned ? 'bb-col-item is-owned' : 'bb-col-item';

      const icon = document.createElement('span');
      icon.className = 'bb-col-icon';
      icon.textContent = isOwned ? gift.icon : '❓';

      const title = document.createElement('strong');
      title.className = 'bb-col-title';
      title.textContent = isOwned ? gift.title : '尚未解鎖';

      const wish = document.createElement('p');
      wish.className = 'bb-col-wish';
      wish.textContent = isOwned ? gift.wish : '再拆一份盲盒試試看！';

      item.append(icon, title, wish);

      if (isOwned) {
        const dl = document.createElement('a');
        dl.className = 'bb-col-dl';
        dl.textContent = '下載卡片';
        dl.download = `gesture-tree-gift-${gift.id}.png`;
        dl.href = '#';
        dl.addEventListener('click', (e) => {
          e.preventDefault();
          const url = renderBlindBoxCardDataUrl(gift);
          const tmp = document.createElement('a');
          tmp.href = url;
          tmp.download = `gesture-tree-gift-${gift.id}.png`;
          tmp.click();
        });
        item.appendChild(dl);
      }

      collectionGridEl.appendChild(item);
    }
  }

  function showReveal(gift, isNew) {
    if (revealIconEl) revealIconEl.textContent = gift.icon;
    if (revealTagEl) {
      revealTagEl.textContent = gift.tag;
      revealTagEl.style.background = gift.accent;
      revealTagEl.style.color = gift.accent === '#FBBC05' ? '#0f2747' : '#ffffff';
    }
    if (revealTitleEl) revealTitleEl.textContent = gift.title;
    if (revealWishEl) revealWishEl.textContent = gift.wish;
    if (revealCardEl) revealCardEl.style.borderColor = gift.accent;
    if (revealNewBadge) {
      revealNewBadge.textContent = isNew ? '✨ 新收藏！' : '已收藏款式';
      revealNewBadge.dataset.isNew = String(isNew);
    }

    const cardUrl = renderBlindBoxCardDataUrl(gift);
    if (downloadLink) {
      downloadLink.href = cardUrl;
      downloadLink.download = `gesture-tree-gift-${gift.id}.png`;
    }

    stageUnbox?.classList.add('is-hidden');
    stageReveal?.classList.remove('is-hidden');
    stageReveal?.classList.remove('is-pop');
    // 強制重繪播放一次俐落揭曉彈出動畫
    void stageReveal?.offsetWidth;
    stageReveal?.classList.add('is-pop');

    sceneController?.openRandomGift?.();
    audio?.playGiftOpen?.();
    renderCollection();
  }

  function handleTap() {
    if (isRevealing) return;
    taps += 1;

    // 輕巧搖動回饋
    boxVisual?.classList.remove('is-shaking');
    void boxVisual?.offsetWidth;
    boxVisual?.classList.add('is-shaking');
    audio?.playOrnamentPop?.();

    if (taps < 3) {
      const left = 3 - taps;
      if (tapBtn) tapBtn.textContent = `再點 ${left} 下拆開！（${taps} / 3）`;
      return;
    }

    // 第 3 下 → 短暫拆包裝動畫後快速揭曉（不讓使用者等太久）
    isRevealing = true;
    if (tapBtn) {
      tapBtn.disabled = true;
      tapBtn.textContent = '拆包裝中… ✨';
    }
    boxVisual?.classList.add('is-unwrapping');

    revealTimer = window.setTimeout(() => {
      const gift = pickNextBlindBoxGift(collection);
      const isNew = !collection.includes(gift.id);
      if (isNew) {
        collection = saveBlindBoxCollection([...collection, gift.id]);
      }
      isRevealing = false;
      showReveal(gift, isNew);
    }, 420);
  }

  function openModal() {
    resetUnboxStage();
    switchTab('unbox');
    renderCollection();
    modal?.classList.add('is-open');
    modal?.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    if (revealTimer) {
      window.clearTimeout(revealTimer);
      revealTimer = null;
    }
    modal?.classList.remove('is-open');
    modal?.setAttribute('aria-hidden', 'true');
  }

  openBtn?.addEventListener('click', openModal);
  closeBtn?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal?.classList.contains('is-open')) closeModal();
  });

  tapBtn?.addEventListener('click', handleTap);
  boxVisual?.addEventListener('click', handleTap);

  openAgainBtn?.addEventListener('click', () => {
    resetUnboxStage();
  });

  goCollectionBtn?.addEventListener('click', () => {
    switchTab('collection');
  });

  for (const btn of tabButtons) {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.bbTab);
    });
  }

  renderCollection();
}
