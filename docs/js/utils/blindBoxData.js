/**
 * 聖誕驚喜盲盒 — 七款 GDG × 聖誕限定禮物資料、收藏存取與無重複抽籤邏輯
 * - 集滿 7 款前，每次必定優先抽到尚未收藏的款式（絕不重複）
 * - 全部收藏皆安全保存於 localStorage（純文字與 ID，不存 HTML）
 */

export const BLIND_BOX_STORAGE_KEY = 'gesture-tree-blindbox-collection-v1';

export const BLIND_BOX_GIFTS = Object.freeze([
  {
    id: 'git-branch',
    title: '永不衝突的 Git 分支',
    wish: '祝你每一次 merge，都剛剛好。',
    icon: '🌿',
    tag: 'GIT MAGIC',
    accent: '#4285F4',
    accentSoft: '#e8f1ff',
  },
  {
    id: 'auto-bug',
    title: '自動消失的 Bug',
    wish: '今天的錯誤，明天自己請假。',
    icon: '🐞',
    tag: 'ZERO BUG',
    accent: '#EA4335',
    accentSoft: '#fdecea',
  },
  {
    id: 'deploy-bell',
    title: '一次就過的部署鈴鐺',
    wish: '願每次發布，都亮起綠燈。',
    icon: '🔔',
    tag: 'DEPLOY OK',
    accent: '#34A853',
    accentSoft: '#e6f6ec',
  },
  {
    id: 'idea-candy',
    title: '靈感補充糖果',
    wish: '卡住的時候，先補一點甜。',
    icon: '🍬',
    tag: 'SWEET IDEA',
    accent: '#FBBC05',
    accentSoft: '#fff8e1',
  },
  {
    id: 'no-overtime-sock',
    title: '自動拒絕加班襪',
    wish: '所有「方便嗎」，都變成「明年再說」。',
    icon: '🧦',
    tag: 'OFF ON TIME',
    accent: '#EA4335',
    accentSoft: '#fdecea',
  },
  {
    id: 'hot-cocoa',
    title: '無限續杯熱可可',
    wish: '給每一個還在努力的深夜。',
    icon: '☕',
    tag: 'STAY WARM',
    accent: '#4285F4',
    accentSoft: '#e8f1ff',
  },
  {
    id: 'lucky-star',
    title: '聖誕幸運星',
    wish: '願你的下一個點子，比想像中更閃亮。',
    icon: '⭐',
    tag: 'SHINY STAR',
    accent: '#FBBC05',
    accentSoft: '#fff8e1',
  },
]);

/**
 * 依據已收藏 ID 集合抽選下一款禮物：
 * - 集滿前：只從尚未收集的款式中隨機抽出（保證不重複）
 * - 集滿後：從 7 款中隨機抽出
 */
export function pickNextBlindBoxGift(collectedIds, rng = Math.random) {
  const owned = new Set(Array.isArray(collectedIds) ? collectedIds : []);
  const uncollected = BLIND_BOX_GIFTS.filter((g) => !owned.has(g.id));
  const pool = uncollected.length > 0 ? uncollected : BLIND_BOX_GIFTS;
  const idx = Math.min(pool.length - 1, Math.max(0, Math.floor(rng() * pool.length)));
  return pool[idx];
}

export function loadBlindBoxCollection(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(BLIND_BOX_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const validIds = new Set(BLIND_BOX_GIFTS.map((g) => g.id));
    return Array.from(new Set(parsed.filter((id) => validIds.has(id))));
  } catch {
    return [];
  }
}

export function saveBlindBoxCollection(ids, storage = globalThis.localStorage) {
  const validIds = new Set(BLIND_BOX_GIFTS.map((g) => g.id));
  const clean = Array.from(new Set((Array.isArray(ids) ? ids : []).filter((id) => validIds.has(id))));
  try {
    storage?.setItem(BLIND_BOX_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // 隱私模式或空間不足時安全略過
  }
  return clean;
}

/**
 * 產生可下載的 GDG 四色 × 聖誕風格盲盒禮物卡 PNG Data URL（900 × 1200）
 */
export function renderBlindBoxCardDataUrl(gift) {
  const W = 900;
  const H = 1200;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 柔和冬季白與淡冰藍漸層底
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.55, '#eef6ff');
  bg.addColorStop(1, '#d8ecff');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 外框與內層主題色細框
  ctx.strokeStyle = 'rgba(15, 39, 71, 0.1)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(42, 42, W - 84, H - 84, 42);
  ctx.stroke();

  // 頂部 GDG 四色裝飾條
  const gdgColors = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];
  const startX = W / 2 - 96;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = gdgColors[i];
    ctx.beginPath();
    ctx.roundRect(startX + i * 50, 96, 38, 9, 4.5);
    ctx.fill();
  }

  // 頂部標題
  ctx.fillStyle = '#0f2747';
  ctx.font = '800 32px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('< Gesture Tree｜驚喜盲盒 />', W / 2, 166);

  // 柔和雪花點綴
  ctx.fillStyle = 'rgba(105, 168, 232, 0.36)';
  ctx.font = '28px sans-serif';
  const flakes = [[130, 260], [770, 280], [160, 740], [740, 760], [220, 460], [680, 490]];
  for (const [fx, fy] of flakes) ctx.fillText('❄', fx, fy);

  // 中央禮物圓形徽章
  ctx.fillStyle = gift.accentSoft || '#e8f1ff';
  ctx.strokeStyle = gift.accent || '#4285F4';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(W / 2, 440, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.font = '136px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(gift.icon, W / 2, 448);
  ctx.textBaseline = 'alphabetic';

  // TAG 標籤
  ctx.fillStyle = gift.accent || '#4285F4';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 110, 640, 220, 48, 24);
  ctx.fill();
  ctx.fillStyle = gift.accent === '#FBBC05' ? '#0f2747' : '#ffffff';
  ctx.font = '800 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(gift.tag, W / 2, 672);

  // 禮物名稱與祝福語
  ctx.fillStyle = '#0f2747';
  ctx.font = '800 50px -apple-system, BlinkMacSystemFont, "PingFang TC", "Noto Sans TC", sans-serif';
  ctx.fillText(gift.title, W / 2, 788);

  // 下方白底祝福卡片
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.strokeStyle = 'rgba(15, 39, 71, 0.12)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(96, 846, W - 192, 168, 28);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#2b476e';
  ctx.font = '600 32px -apple-system, BlinkMacSystemFont, "PingFang TC", "Noto Sans TC", sans-serif';
  ctx.fillText(gift.wish, W / 2, 942);

  // 底部落款
  ctx.fillStyle = '#5d7698';
  ctx.font = '600 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('Merry Christmas 2026 · GDG Four-Color Collection', W / 2, 1094);

  return canvas.toDataURL('image/png');
}
