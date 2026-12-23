/**
 * 📅 2026 聖誕降臨曆（Advent Calendar 12/1 – 12/25）
 * - 依台灣時間（UTC+8）判斷今天日期，解鎖至今日的小門（12/24、12/25 顯示即將到來）
 * - 使用 localStorage 保存已開啟紀錄
 * - 每日開啟皆有一則暖心祝福、工程師小彩蛋或冬日小知識
 */

const STORAGE_KEY = 'gesture-tree-advent-2026-v1';

const GDG_COLORS = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];

const ADVENT_DAYS = [
  { day: 1, icon: '❄️', title: '十二月開場', text: '把這個月的第一天留給期待，每一份美好都在路上。' },
  { day: 2, icon: '☕', title: '熱飲充電日', text: '幫自己泡一杯熱可可，大腦跟程式碼都需要一點暖意。' },
  { day: 3, icon: '✨', title: '小小靈感', text: '今天不一定要做出大作品，先寫下一行讓你開心的想法。' },
  { day: 4, icon: '🎄', title: '點亮第一盞燈', text: '像幫聖誕樹掛第一顆球一樣，慢慢把日子裝飾成喜歡的樣子。' },
  { day: 5, icon: '🐛', title: '除錯小祝福', text: '願你今天遇到的問題，都是重整一次就會自己消失的那種。' },
  { day: 6, icon: '🧣', title: '保暖提醒', text: '天冷了，記得多穿一件外套，也別忘了適時站起來伸個懶腰。' },
  { day: 7, icon: '🌟', title: '週末星光', text: '把這週的疲憊先存成草稿，好好去享受一場發呆。' },
  { day: 8, icon: '🎁', title: '隱藏驚喜', text: '試著去點左上方的「💌 藏一份驚喜」，做一棵樹送給朋友吧！' },
  { day: 9, icon: '🔔', title: '叮噹好消息', text: '願你今天收到的通知，全都是讓你忍不住微笑的好消息。' },
  { day: 10, icon: '🍪', title: '薑餅人能量', text: '卡關的時候就補點甜，靈感常常在休息時偷偷跑出來。' },
  { day: 11, icon: '🌌', title: '冬夜抬頭', text: '十二月是賞星的好季節，可以到「12星系・地科」看看冬季星空。' },
  { day: 12, icon: '🕯️', title: '微光時刻', text: '哪怕只有一點點光，也足以把整個房間照得很溫柔。' },
  { day: 13, icon: '🧦', title: '好運襪子', text: '把今天的煩惱塞進舊襪子，明天留給新的驚喜。' },
  { day: 14, icon: '🚀', title: '一次部署', text: '祝你未來的每一次 `git push`，都能亮起漂亮的綠燈。' },
  { day: 15, icon: '🎵', title: '冬日旋律', text: '打開右上角的音效，讓每次掛飾與許願都多一點叮噹聲。' },
  { day: 16, icon: '🌈', title: '四色精神', text: '藍的冷靜、紅的熱情、黃的靈感、綠的成長——缺一不可。' },
  { day: 17, icon: '🏘️', title: '散步時間', text: '去「🏘️ 雪鈴小鎮」走走，看看市集燈串與旋轉木馬吧！' },
  { day: 18, icon: '📝', title: '寫個願望', text: '在左側裝飾盤寄一個 60 字以內的小願望，存成聖誕卡。' },
  { day: 19, icon: '🎨', title: '配色靈感', text: '試試切換「香檳星光」或「極光雪夜」，給心情換個背景。' },
  { day: 20, icon: '🤝', title: '謝謝今年的你', text: '你已經很努力走過很多關卡，記得好好稱讚自己一下。' },
  { day: 21, icon: '☀️', title: '冬至轉折', text: '過了最長的黑夜，陽光每天都會再多停留一點點。' },
  { day: 22, icon: '🌠', title: '流星許願', text: '雙擊聖誕樹畫面，隨時都能為自己叫出一顆許願流星。' },
  { day: 23, icon: '🎉', title: '聖誕前前夜', text: '明天就是平安夜啦！今天記得聯絡一個你想念的人。' },
  { day: 24, icon: '🦌', title: '平安夜', text: '願所有燈火都為你溫柔亮起，今晚好好睡一覺。' },
  { day: 25, icon: '🎄', title: '聖誕快樂！', text: 'Merry Christmas！願你新的一年平安、閃亮、靈感滿滿！' },
];

function getTaipeiDateInfo() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(new Date());
  const map = {};
  for (const p of parts) map[p.type] = Number(p.value);
  return { year: map.year, month: map.month, day: map.day };
}

function getUnlockedMaxDay() {
  const { year, month, day } = getTaipeiDateInfo();
  if (year > 2026 || (year === 2026 && month > 12)) return 25;
  if (year === 2026 && month === 12) return Math.min(25, Math.max(1, day));
  return 23; // 非 12 月預覽時預設開放至 23
}

function loadOpenedSet() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr.filter((n) => Number.isInteger(n)) : []);
  } catch {
    return new Set();
  }
}

function saveOpenedSet(set) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set).sort((a, b) => a - b)));
  } catch {
    // ignore storage quota errors
  }
}

export function initAdventCalendar(sceneController, { audio } = {}) {
  const openBtn = document.getElementById('fun-advent-btn');
  const modal = document.getElementById('advent-modal');
  const closeBtn = document.getElementById('advent-modal-close');
  const grid = document.getElementById('advent-grid');
  const countEl = document.getElementById('advent-count');
  const cardIcon = document.getElementById('advent-card-icon');
  const cardTitle = document.getElementById('advent-card-title');
  const cardText = document.getElementById('advent-card-text');
  const cardDate = document.getElementById('advent-card-date');

  if (!openBtn || !modal || !grid) return;

  const unlockedMax = getUnlockedMaxDay();
  const opened = loadOpenedSet();
  let activeDay = null;

  function showDayMessage(entry) {
    activeDay = entry.day;
    if (cardIcon) cardIcon.textContent = entry.icon;
    if (cardDate) cardDate.textContent = `12 / ${entry.day}`;
    if (cardTitle) cardTitle.textContent = entry.title;
    if (cardText) cardText.textContent = entry.text;
  }

  function renderGrid() {
    grid.innerHTML = '';
    if (countEl) {
      countEl.textContent = `已開啟 ${opened.size} / 25 天`;
    }

    for (const entry of ADVENT_DAYS) {
      const isUnlocked = entry.day <= unlockedMax;
      const isOpened = opened.has(entry.day);
      const isToday = entry.day === unlockedMax && unlockedMax <= 25;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'advent-door';
      if (isOpened) btn.classList.add('is-opened');
      if (isToday) btn.classList.add('is-today');
      if (!isUnlocked) btn.classList.add('is-locked');
      if (activeDay === entry.day) btn.classList.add('is-active');
      btn.style.setProperty('--door-accent', GDG_COLORS[(entry.day - 1) % 4]);

      const numSpan = document.createElement('span');
      numSpan.className = 'advent-num';
      numSpan.textContent = String(entry.day);

      const iconSpan = document.createElement('span');
      iconSpan.className = 'advent-mini-icon';
      iconSpan.textContent = isOpened ? entry.icon : isUnlocked ? '🎁' : '🔒';

      btn.append(numSpan, iconSpan);
      btn.setAttribute(
        'aria-label',
        isUnlocked
          ? `12月${entry.day}日 ${isOpened ? entry.title : '點一下開啟'}`
          : `12月${entry.day}日 尚未解鎖`
      );

      btn.addEventListener('click', () => {
        if (!isUnlocked) {
          if (cardIcon) cardIcon.textContent = '🔒';
          if (cardDate) cardDate.textContent = `12 / ${entry.day}`;
          if (cardTitle) cardTitle.textContent = '再等等喔！';
          if (cardText) cardText.textContent = `這扇小門會在 12 月 ${entry.day} 日準時解鎖 ✨`;
          return;
        }
        const firstTime = !opened.has(entry.day);
        if (firstTime) {
          opened.add(entry.day);
          saveOpenedSet(opened);
          audio?.playOrnamentPop?.();
          if (entry.day === unlockedMax) {
            sceneController?.triggerWishStar?.();
          }
        }
        showDayMessage(entry);
        renderGrid();
      });

      grid.appendChild(btn);
    }
  }

  function setOpen(visible) {
    modal.classList.toggle('is-open', visible);
    modal.setAttribute('aria-hidden', String(!visible));
    if (visible) renderGrid();
  }

  openBtn.addEventListener('click', () => setOpen(true));
  closeBtn?.addEventListener('click', () => setOpen(false));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) setOpen(false);
  });

  // 初始顯示今天的提示文案
  const todayEntry = ADVENT_DAYS.find((d) => d.day === unlockedMax) || ADVENT_DAYS[0];
  if (opened.has(todayEntry.day)) {
    showDayMessage(todayEntry);
  }
}
