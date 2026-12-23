/**
 * 聖誕派對遊戲盒（零後端、純前端即時互動）
 * 包含三個適合大家一起玩的群體遊戲：
 * 1. ⚡ 聖誕點燈挑戰（20 秒點擊四色星光目標，替聖誕樹充能慶祝）
 * 2. 🎲 派對任務轉盤（GDG 四色轉盤，抽出趣味聖誕互動任務）
 * 3. 🎁 交換禮物抽籤機（安全純文字名單，一鍵洗牌抽下一位幸運兒）
 */

const HIGH_SCORE_KEY = 'gesture-tree-party-highscore-v1';
const NAMES_KEY = 'gesture-tree-party-names-v1';

const WHEEL_PROMPTS = Object.freeze([
  { label: '唱一句聖誕歌', detail: '用你最開心的語氣唱一句聖誕歌曲吧！🎶', color: '#4285F4' },
  { label: '擊掌送祝福', detail: '和左邊的朋友擊掌並說 Merry Christmas! ✋', color: '#EA4335' },
  { label: '說一個願望', detail: '大聲分享一個你想在明年實現的小目標 ✨', color: '#FBBC05' },
  { label: 'Ho Ho Ho!', detail: '學聖誕老公公笑三聲並擺出最喜感姿勢 🎅', color: '#34A853' },
  { label: '感謝小夥伴', detail: '點名感謝現場或今年最照顧你的一個人 ❤️', color: '#4285F4' },
  { label: '一起合照囉', detail: '找身邊 1～2 位朋友對鏡頭比個耶 📸', color: '#EA4335' },
  { label: '三詞形容今天', detail: '用 3 個詞形容現在的聖誕聚會氛圍 💬', color: '#FBBC05' },
  { label: '掛上你的幸運飾', detail: '輪到你幫這棵 3D 聖誕樹掛上 1 件最愛裝飾 🎄', color: '#34A853' },
]);

const TARGET_ICONS = ['⭐', '🎁', '🔔', '❄️'];
const TARGET_COLORS = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];

function isolatePointerEvents(el) {
  if (!el) return;
  const stop = (e) => e.stopPropagation();
  el.addEventListener('pointerdown', stop);
  el.addEventListener('touchstart', stop, { passive: true });
}

function parseParticipantNames(raw) {
  const list = String(raw || '')
    .split(/[\n,，、]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .slice(0, 60);
  // 去除重複名稱
  return Array.from(new Set(list));
}

export function initPartyGames(sceneController, extras = {}) {
  const { audio = null } = extras;

  const openBtn = document.getElementById('fun-party-btn');
  const modal = document.getElementById('party-modal');
  const closeBtn = document.getElementById('party-modal-close');
  const tabButtons = Array.from(document.querySelectorAll('[data-party-tab]'));
  const panes = Array.from(document.querySelectorAll('[data-party-pane]'));

  isolatePointerEvents(modal);

  function openModal() {
    modal?.classList.add('is-open');
    modal?.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    stopCatchGame();
    modal?.classList.remove('is-open');
    modal?.setAttribute('aria-hidden', 'true');
  }

  openBtn?.addEventListener('click', openModal);
  closeBtn?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal?.classList.contains('is-open')) {
      closeModal();
    }
  });

  for (const btn of tabButtons) {
    btn.addEventListener('click', () => {
      const target = btn.dataset.partyTab;
      if (target !== 'catch') stopCatchGame();
      for (const b of tabButtons) {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      }
      for (const p of panes) {
        p.classList.toggle('is-active', p.dataset.partyPane === target);
      }
      if (target === 'wheel') drawWheel();
    });
  }

  // =========================================================================
  // Game 1: ⚡ 20 秒聖誕點燈挑戰
  // =========================================================================
  const catchArena = document.getElementById('catch-arena');
  const catchStartBtn = document.getElementById('btn-catch-start');
  const catchScoreEl = document.getElementById('catch-score');
  const catchTimeEl = document.getElementById('catch-time');
  const catchBestEl = document.getElementById('catch-best');
  const catchMsgEl = document.getElementById('catch-msg');

  let bestScore = 0;
  try {
    bestScore = parseInt(window.localStorage.getItem(HIGH_SCORE_KEY) || '0', 10) || 0;
  } catch {
    bestScore = 0;
  }
  if (catchBestEl) catchBestEl.textContent = String(bestScore);

  let catchRunning = false;
  let catchScore = 0;
  let catchTimeLeft = 20;
  let catchTimerId = null;
  let catchSpawnId = null;

  function clearArenaTargets() {
    if (!catchArena) return;
    const old = catchArena.querySelectorAll('.catch-target');
    old.forEach((node) => node.remove());
  }

  function stopCatchGame() {
    catchRunning = false;
    if (catchTimerId) {
      window.clearInterval(catchTimerId);
      catchTimerId = null;
    }
    if (catchSpawnId) {
      window.clearInterval(catchSpawnId);
      catchSpawnId = null;
    }
    clearArenaTargets();
    if (catchStartBtn) catchStartBtn.textContent = '開始 20 秒挑戰';
  }

  function spawnTarget() {
    if (!catchRunning || !catchArena) return;
    if (catchArena.querySelectorAll('.catch-target').length >= 4) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'catch-target';
    const idx = Math.floor(Math.random() * TARGET_ICONS.length);
    btn.textContent = TARGET_ICONS[idx];
    btn.style.background = TARGET_COLORS[idx];

    const leftPct = 10 + Math.random() * 78;
    const topPct = 14 + Math.random() * 70;
    btn.style.left = `${leftPct}%`;
    btn.style.top = `${topPct}%`;

    const lifeTimer = window.setTimeout(() => {
      btn.remove();
    }, 1500);

    btn.addEventListener('click', () => {
      if (!catchRunning) return;
      window.clearTimeout(lifeTimer);
      catchScore += 1;
      if (catchScoreEl) catchScoreEl.textContent = String(catchScore);
      audio?.playOrnamentPop();
      btn.remove();
      // 同步給背景聖誕樹一點小旋轉互動
      sceneController?.nudgeRotation?.(0.18);
    });

    catchArena.appendChild(btn);
  }

  function finishCatchGame() {
    stopCatchGame();
    if (catchScore > bestScore) {
      bestScore = catchScore;
      try {
        window.localStorage.setItem(HIGH_SCORE_KEY, String(bestScore));
      } catch {
        // 忽略
      }
      if (catchBestEl) catchBestEl.textContent = String(bestScore);
    }

    const rank =
      catchScore >= 22
        ? '聖誕奇蹟大師 🏆'
        : catchScore >= 14
          ? '派對閃耀王 ✨'
          : catchScore >= 8
            ? '溫暖小精靈 🎄'
            : '再來挑戰一次吧！';

    if (catchMsgEl) {
      catchMsgEl.textContent = `時間到！本次點亮 ${catchScore} 顆星光 — ${rank}`;
    }

    // 結束慶祝特效：開禮物彩紙＋許願流星＋閃爍燈效
    sceneController?.openRandomGift?.();
    sceneController?.triggerWishStar?.();
    sceneController?.setLightMode?.('sparkle');
    audio?.playGiftOpen();
  }

  catchStartBtn?.addEventListener('click', () => {
    if (catchRunning) {
      stopCatchGame();
      if (catchMsgEl) catchMsgEl.textContent = '已停止挑戰，隨時可以重新開始！';
      return;
    }

    catchRunning = true;
    catchScore = 0;
    catchTimeLeft = 20;
    clearArenaTargets();
    if (catchScoreEl) catchScoreEl.textContent = '0';
    if (catchTimeEl) catchTimeEl.textContent = '20';
    if (catchMsgEl) catchMsgEl.textContent = '快點亮跳出來的四色星光與禮物！';
    if (catchStartBtn) catchStartBtn.textContent = '停止';

    spawnTarget();
    catchSpawnId = window.setInterval(spawnTarget, 620);
    catchTimerId = window.setInterval(() => {
      catchTimeLeft -= 1;
      if (catchTimeEl) catchTimeEl.textContent = String(Math.max(0, catchTimeLeft));
      if (catchTimeLeft <= 0) finishCatchGame();
    }, 1000);
  });

  // =========================================================================
  // Game 2: 🎲 派對任務轉盤
  // =========================================================================
  const wheelCanvas = document.getElementById('party-wheel-canvas');
  const wheelSpinBtn = document.getElementById('btn-wheel-spin');
  const wheelResultTitle = document.getElementById('wheel-result-title');
  const wheelResultDetail = document.getElementById('wheel-result-detail');
  let wheelAngle = 0;
  let isSpinning = false;

  function drawWheel() {
    if (!wheelCanvas) return;
    const ctx = wheelCanvas.getContext('2d');
    const size = wheelCanvas.width;
    const r = size / 2 - 6;
    const cx = size / 2;
    const cy = size / 2;
    const count = WHEEL_PROMPTS.length;
    const arc = (Math.PI * 2) / count;

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(wheelAngle);

    for (let i = 0; i < count; i++) {
      const start = i * arc;
      const item = WHEEL_PROMPTS[i];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, start, start + arc);
      ctx.closePath();
      ctx.fillStyle = item.color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // 文字標籤
      ctx.save();
      ctx.rotate(start + arc / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = item.color === '#FBBC05' ? '#0f2747' : '#ffffff';
      ctx.font = '700 13px -apple-system, "PingFang TC", "Noto Sans TC", sans-serif';
      ctx.fillText(item.label, r - 12, 5);
      ctx.restore();
    }

    // 中心圓點
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f2747';
    ctx.font = '700 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 0, 1);

    ctx.restore();
  }

  drawWheel();

  wheelSpinBtn?.addEventListener('click', () => {
    if (isSpinning) return;
    isSpinning = true;
    wheelSpinBtn.disabled = true;
    if (wheelResultTitle) wheelResultTitle.textContent = '轉動中…';
    if (wheelResultDetail) wheelResultDetail.textContent = '看看下一個聖誕小任務是什麼！';

    const startAngle = wheelAngle;
    const extraSpins = (4 + Math.random() * 2.5) * Math.PI * 2;
    const targetAngle = startAngle + extraSpins;
    const duration = 2200;
    const startTime = performance.now();

    function step(now) {
      const t = Math.min(1, (now - startTime) / duration);
      // easeOutCubic
      const ease = 1 - Math.pow(1 - t, 3);
      wheelAngle = startAngle + (targetAngle - startAngle) * ease;
      drawWheel();

      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        isSpinning = false;
        wheelSpinBtn.disabled = false;
        // 頂部指針位於 -Math.PI / 2
        const arc = (Math.PI * 2) / WHEEL_PROMPTS.length;
        const normalized = ((-Math.PI / 2 - wheelAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const winningIdx = Math.floor(normalized / arc) % WHEEL_PROMPTS.length;
        const win = WHEEL_PROMPTS[winningIdx];

        if (wheelResultTitle) wheelResultTitle.textContent = `🎉 ${win.label}`;
        if (wheelResultDetail) wheelResultDetail.textContent = win.detail;
        audio?.playWishStar?.();
        sceneController?.triggerWishStar?.();
      }
    }

    requestAnimationFrame(step);
  });

  // =========================================================================
  // Game 3: 🎁 交換禮物抽籤機
  // =========================================================================
  const namesInput = document.getElementById('draw-names-input');
  const drawNextBtn = document.getElementById('btn-draw-next');
  const drawResetBtn = document.getElementById('btn-draw-reset');
  const drawWinnerEl = document.getElementById('draw-winner');
  const drawRemainingEl = document.getElementById('draw-remaining');
  const drawHistoryEl = document.getElementById('draw-history');

  let remainingPool = [];
  let drawnHistory = [];
  let isDrawing = false;

  try {
    const savedNames = window.localStorage.getItem(NAMES_KEY);
    if (namesInput && savedNames) namesInput.value = savedNames;
    else if (namesInput) namesInput.value = '小明, 小美, 阿哲, 小綠, 聖誕老人';
  } catch {
    if (namesInput) namesInput.value = '小明, 小美, 阿哲, 小綠, 聖誕老人';
  }

  function rebuildPool() {
    const all = parseParticipantNames(namesInput?.value || '');
    remainingPool = [...all];
    drawnHistory = [];
    syncDrawUI();
  }

  function syncDrawUI() {
    if (drawRemainingEl) {
      drawRemainingEl.textContent = `剩餘 ${remainingPool.length} 位`;
    }
    if (drawHistoryEl) {
      drawHistoryEl.textContent =
        drawnHistory.length > 0
          ? `已抽出：${drawnHistory.join(' → ')}`
          : '尚未開始抽籤';
    }
  }

  namesInput?.addEventListener('input', () => {
    try {
      window.localStorage.setItem(NAMES_KEY, namesInput.value);
    } catch {
      // 忽略
    }
    rebuildPool();
  });

  rebuildPool();

  drawResetBtn?.addEventListener('click', () => {
    rebuildPool();
    if (drawWinnerEl) drawWinnerEl.textContent = '準備好抽下一位！';
  });

  drawNextBtn?.addEventListener('click', () => {
    if (isDrawing) return;
    if (remainingPool.length === 0) {
      rebuildPool();
      if (remainingPool.length === 0) {
        if (drawWinnerEl) drawWinnerEl.textContent = '請先輸入參加者名字';
        return;
      }
    }

    isDrawing = true;
    drawNextBtn.disabled = true;
    let ticks = 0;
    const totalTicks = 12;

    const shuffleTimer = window.setInterval(() => {
      ticks += 1;
      const previewName = remainingPool[Math.floor(Math.random() * remainingPool.length)];
      if (drawWinnerEl) drawWinnerEl.textContent = previewName;

      if (ticks >= totalTicks) {
        window.clearInterval(shuffleTimer);
        const pickIdx = Math.floor(Math.random() * remainingPool.length);
        const winner = remainingPool.splice(pickIdx, 1)[0];
        drawnHistory.push(winner);
        if (drawWinnerEl) drawWinnerEl.textContent = `🎁 ${winner}`;
        syncDrawUI();
        sceneController?.openRandomGift?.();
        audio?.playGiftOpen?.();
        isDrawing = false;
        drawNextBtn.disabled = false;
      }
    }, 65);
  });
}
