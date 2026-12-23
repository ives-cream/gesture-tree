/**
 * 聖誕派對遊戲盒（零後端、純前端即時互動）
 * - 🎲 自訂任務轉盤（可自由編輯題目，自動保存於 localStorage，安全純文字渲染）
 * - 🎁 交換禮物抽籤機（安全純文字名單，一鍵洗牌抽下一位幸運兒）
 * （依需求已移除 20 秒點燈挑戰遊戲）
 */

const WHEEL_TASKS_KEY = 'gesture-tree-custom-wheel-tasks-v1';
const NAMES_KEY = 'gesture-tree-party-names-v1';
const GDG_WHEEL_COLORS = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];

const DEFAULT_WHEEL_TASKS = Object.freeze([
  '唱一句聖誕歌 🎶',
  '和左邊擊掌說 Merry Xmas! ✋',
  '說出一個新年小願望 ✨',
  '學聖誕老公公笑三聲 🎅',
  '點名感謝一位小夥伴 ❤️',
  '找朋友一起合照留念 📸',
  '用三個詞形容今天 💬',
  '幫聖誕樹掛 1 件裝飾 🎄',
]);

function isolatePointerEvents(el) {
  if (!el) return;
  const stop = (e) => e.stopPropagation();
  el.addEventListener('pointerdown', stop);
  el.addEventListener('touchstart', stop, { passive: true });
}

function parseList(raw, maxItems = 24) {
  const list = String(raw || '')
    .split(/[\n,，]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .slice(0, maxItems);
  return list;
}

function parseParticipantNames(raw) {
  return Array.from(new Set(parseList(raw, 60)));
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
    drawWheel();
  }

  function closeModal() {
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
  // Game 1: 🎲 可自訂內容的 GDG 四色派對任務轉盤
  // =========================================================================
  const wheelCanvas = document.getElementById('party-wheel-canvas');
  const wheelSpinBtn = document.getElementById('btn-wheel-spin');
  const wheelResultTitle = document.getElementById('wheel-result-title');
  const wheelResultDetail = document.getElementById('wheel-result-detail');
  const wheelTasksInput = document.getElementById('wheel-tasks-input');
  const wheelResetBtn = document.getElementById('btn-wheel-reset-tasks');
  const wheelCountEl = document.getElementById('wheel-task-count');

  let wheelAngle = 0;
  let isSpinning = false;
  let customTasks = [...DEFAULT_WHEEL_TASKS];

  try {
    const saved = window.localStorage.getItem(WHEEL_TASKS_KEY);
    if (saved) {
      const parsed = parseList(saved, 24);
      if (parsed.length > 0) customTasks = parsed;
    }
  } catch {
    // 忽略儲存例外
  }

  if (wheelTasksInput) {
    wheelTasksInput.value = customTasks.join('\n');
  }

  function syncWheelTasksFromInput() {
    const parsed = parseList(wheelTasksInput?.value || '', 24);
    customTasks = parsed.length > 0 ? parsed : ['請輸入至少一項任務'];
    if (wheelCountEl) {
      wheelCountEl.textContent = `${parsed.length} 項任務`;
    }
    try {
      if (parsed.length > 0) {
        window.localStorage.setItem(WHEEL_TASKS_KEY, wheelTasksInput.value);
      } else {
        window.localStorage.removeItem(WHEEL_TASKS_KEY);
      }
    } catch {
      // 忽略
    }
    drawWheel();
  }

  wheelTasksInput?.addEventListener('input', syncWheelTasksFromInput);

  wheelResetBtn?.addEventListener('click', () => {
    customTasks = [...DEFAULT_WHEEL_TASKS];
    if (wheelTasksInput) {
      wheelTasksInput.value = customTasks.join('\n');
    }
    try {
      window.localStorage.removeItem(WHEEL_TASKS_KEY);
    } catch {
      // 忽略
    }
    if (wheelCountEl) {
      wheelCountEl.textContent = `${customTasks.length} 項任務`;
    }
    drawWheel();
  });

  function truncateForWheel(text, maxLen = 9) {
    const chars = Array.from(text);
    if (chars.length <= maxLen) return text;
    return `${chars.slice(0, maxLen - 1).join('')}…`;
  }

  function drawWheel() {
    if (!wheelCanvas) return;
    const ctx = wheelCanvas.getContext('2d');
    const size = wheelCanvas.width;
    const r = size / 2 - 6;
    const cx = size / 2;
    const cy = size / 2;
    const count = Math.max(1, customTasks.length);
    const arc = (Math.PI * 2) / count;

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(wheelAngle);

    for (let i = 0; i < count; i++) {
      const start = i * arc;
      const color = GDG_WHEEL_COLORS[i % GDG_WHEEL_COLORS.length];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, start, start + arc);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.save();
      ctx.rotate(start + arc / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = color === '#FBBC05' ? '#0f2747' : '#ffffff';
      ctx.font = count > 10
        ? '700 11px -apple-system, "PingFang TC", "Noto Sans TC", sans-serif'
        : '700 12.5px -apple-system, "PingFang TC", "Noto Sans TC", sans-serif';
      ctx.fillText(truncateForWheel(customTasks[i], count > 10 ? 7 : 9), r - 12, 4);
      ctx.restore();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f2747';
    ctx.font = '700 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 0, 1);
    ctx.restore();
  }

  if (wheelCountEl) wheelCountEl.textContent = `${customTasks.length} 項任務`;
  drawWheel();

  wheelSpinBtn?.addEventListener('click', () => {
    if (isSpinning || customTasks.length === 0) return;
    isSpinning = true;
    wheelSpinBtn.disabled = true;
    if (wheelResultTitle) wheelResultTitle.textContent = '轉動中…';
    if (wheelResultDetail) wheelResultDetail.textContent = '看看下一個抽中哪個自訂任務！';

    const startAngle = wheelAngle;
    const extraSpins = (4 + Math.random() * 2.5) * Math.PI * 2;
    const targetAngle = startAngle + extraSpins;
    const duration = 2200;
    const startTime = performance.now();

    function step(now) {
      const t = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      wheelAngle = startAngle + (targetAngle - startAngle) * ease;
      drawWheel();

      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        isSpinning = false;
        wheelSpinBtn.disabled = false;
        const arc = (Math.PI * 2) / customTasks.length;
        const normalized = ((-Math.PI / 2 - wheelAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const winningIdx = Math.floor(normalized / arc) % customTasks.length;
        const winText = customTasks[winningIdx];

        if (wheelResultTitle) wheelResultTitle.textContent = `🎉 ${winText}`;
        if (wheelResultDetail) wheelResultDetail.textContent = '完成後可以換下一位朋友轉轉看！';
        audio?.playWishStar?.();
        sceneController?.triggerWishStar?.();
      }
    }

    requestAnimationFrame(step);
  });

  // =========================================================================
  // Game 2: 🎁 交換禮物抽籤機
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
