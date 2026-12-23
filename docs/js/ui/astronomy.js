/**
 * 12 星座（黃道十二宮）× 地球科學互動星象館
 * 零外部依賴，提供：
 * 1. 12 星座真實星圖相對座標、主星、元素、季節與地科冷知識
 * 2. 一鍵連動 3D 場景切換為「星河 + 極光雪夜」觀星模式
 * 3. 地球科學趣味快問快答（適合聚會與學習）
 */

export const CONSTELLATIONS = Object.freeze([
  {
    id: 'aries',
    symbol: '♈',
    name: '牡羊座',
    en: 'Aries',
    dates: '3/21 – 4/19',
    season: '春分起點',
    element: '火',
    color: '#EA4335',
    mainStar: '婁宿三 (Hamal)',
    distance: '約 66 光年',
    earthFact: '古希臘時期「春分點」位於牡羊座，但因地球自轉軸「歲差」緩慢擺動，現代春分點已移至雙魚座附近。',
    stars: [[0.18, 0.42], [0.42, 0.34], [0.68, 0.44], [0.8, 0.62]],
    lines: [[0, 1], [1, 2], [2, 3]],
    brightIdx: 1,
  },
  {
    id: 'taurus',
    symbol: '♉',
    name: '金牛座',
    en: 'Taurus',
    dates: '4/20 – 5/20',
    season: '暮春／冬季星空',
    element: '土',
    color: '#34A853',
    mainStar: '畢宿五 (Aldebaran)',
    distance: '約 65 光年',
    earthFact: '畢宿五是顆橙紅色的紅巨星，表面溫度比太陽低（約 3,900K），旁邊還有著名的「昴宿星團（七姊妹星團）」。',
    stars: [[0.16, 0.25], [0.36, 0.48], [0.5, 0.56], [0.62, 0.44], [0.82, 0.22], [0.34, 0.72]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5]],
    brightIdx: 2,
  },
  {
    id: 'gemini',
    symbol: '♊',
    name: '雙子座',
    en: 'Gemini',
    dates: '5/21 – 6/21',
    season: '初夏／冬季亮星',
    element: '風',
    color: '#4285F4',
    mainStar: '北河三 (Pollux)',
    distance: '約 34 光年',
    earthFact: '每年 12 月中旬的「雙子座流星雨」母體並非彗星，而是小行星 3200 Phaethon 留下的碎屑塵埃帶。',
    stars: [[0.3, 0.18], [0.68, 0.22], [0.35, 0.46], [0.62, 0.48], [0.24, 0.78], [0.74, 0.78]],
    lines: [[0, 1], [0, 2], [2, 4], [1, 3], [3, 5], [2, 3]],
    brightIdx: 1,
  },
  {
    id: 'cancer',
    symbol: '♋',
    name: '巨蟹座',
    en: 'Cancer',
    dates: '6/22 – 7/22',
    season: '夏至／春季星空',
    element: '水',
    color: '#FBBC05',
    mainStar: '柳宿增十 (Altarf)',
    distance: '約 290 光年',
    earthFact: '地球的「北回歸線（23.5°N）」英文叫做 Tropic of Cancer，紀念古時夏至太陽直射巨蟹座方向的時刻。',
    stars: [[0.48, 0.22], [0.48, 0.48], [0.28, 0.72], [0.72, 0.74], [0.32, 0.44]],
    lines: [[0, 1], [1, 2], [1, 3], [1, 4]],
    brightIdx: 1,
  },
  {
    id: 'leo',
    symbol: '♌',
    name: '獅子座',
    en: 'Leo',
    dates: '7/23 – 8/22',
    season: '盛夏／春季代表',
    element: '火',
    color: '#EA4335',
    mainStar: '軒轅十四 (Regulus)',
    distance: '約 79 光年',
    earthFact: '軒轅十四幾乎精準落在「黃道」上，並以約 15.9 小時高速自轉，讓這顆藍白色恆星呈現明顯扁球形！',
    stars: [[0.26, 0.24], [0.18, 0.4], [0.28, 0.56], [0.46, 0.48], [0.68, 0.46], [0.84, 0.64], [0.64, 0.68]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
    brightIdx: 2,
  },
  {
    id: 'virgo',
    symbol: '♍',
    name: '處女座',
    en: 'Virgo',
    dates: '8/23 – 9/22',
    season: '初秋／春季星空',
    element: '土',
    color: '#34A853',
    mainStar: '角宿一 (Spica)',
    distance: '約 250 光年',
    earthFact: '角宿一其實是一對距離非常近的高溫藍白色雙星，兩星彼此高速公轉，每 4 天就互繞一圈。',
    stars: [[0.2, 0.3], [0.42, 0.38], [0.64, 0.3], [0.46, 0.58], [0.76, 0.72], [0.24, 0.66]],
    lines: [[0, 1], [1, 2], [1, 3], [3, 4], [3, 5]],
    brightIdx: 4,
  },
  {
    id: 'libra',
    symbol: '♎',
    name: '天秤座',
    en: 'Libra',
    dates: '9/23 – 10/23',
    season: '秋分／夏季星空',
    element: '風',
    color: '#4285F4',
    mainStar: '氐宿四 (Zubeneschamali)',
    distance: '約 185 光年',
    earthFact: '天秤座是黃道十二星座中唯一「不是生物」的星座，象徵秋分時白天與黑夜長度幾乎相等（晝夜平分）。',
    stars: [[0.5, 0.2], [0.24, 0.48], [0.76, 0.48], [0.34, 0.78], [0.66, 0.78]],
    lines: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4]],
    brightIdx: 0,
  },
  {
    id: 'scorpius',
    symbol: '♏',
    name: '天蠍座',
    en: 'Scorpius',
    dates: '10/24 – 11/22',
    season: '深秋／夏季主角',
    element: '水',
    color: '#FBBC05',
    mainStar: '心宿二 (Antares)',
    distance: '約 550 光年',
    earthFact: '心宿二是顆極為龐大的紅超巨星，如果把它放到太陽系中心，它的體積大到可以吞沒火星軌道！',
    stars: [[0.2, 0.24], [0.34, 0.3], [0.44, 0.42], [0.54, 0.56], [0.58, 0.74], [0.72, 0.78], [0.8, 0.66]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]],
    brightIdx: 2,
  },
  {
    id: 'sagittarius',
    symbol: '♐',
    name: '射手座',
    en: 'Sagittarius',
    dates: '11/23 – 12/21',
    season: '初冬／銀河中心',
    element: '火',
    color: '#EA4335',
    mainStar: '箕宿三 (Kaus Australis)',
    distance: '約 143 光年',
    earthFact: '地球望向射手座方向時，正是「銀河系中心（超大質量黑洞人馬座 A*）」所在，因此這裡星雲特別密集！',
    stars: [[0.22, 0.56], [0.42, 0.34], [0.62, 0.28], [0.78, 0.44], [0.68, 0.72], [0.4, 0.72]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [1, 5]],
    brightIdx: 5,
  },
  {
    id: 'capricornus',
    symbol: '♑',
    name: '摩羯座',
    en: 'Capricornus',
    dates: '12/22 – 1/19',
    season: '冬至／聖誕期間',
    element: '土',
    color: '#34A853',
    mainStar: '壘壁陣四 (Deneb Algedi)',
    distance: '約 39 光年',
    earthFact: '南回歸線英文是 Tropic of Capricorn！聖誕節剛過完「冬至」，太陽正直射南半球，台灣則迎接一年中最長的夜晚。',
    stars: [[0.18, 0.36], [0.42, 0.68], [0.68, 0.62], [0.84, 0.32], [0.54, 0.38]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]],
    brightIdx: 3,
  },
  {
    id: 'aquarius',
    symbol: '♒',
    name: '水瓶座',
    en: 'Aquarius',
    dates: '1/20 – 2/18',
    season: '隆冬／秋季星空',
    element: '風',
    color: '#4285F4',
    mainStar: '虛宿一 (Sadalsuud)',
    distance: '約 540 光年',
    earthFact: '水瓶座所在的區域包含著名的「螺旋星雲（上帝之眼）」，是類太陽恆星演化末期拋出氣體形成的行星狀星雲。',
    stars: [[0.2, 0.32], [0.38, 0.24], [0.52, 0.44], [0.68, 0.36], [0.76, 0.64], [0.5, 0.72]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5]],
    brightIdx: 1,
  },
  {
    id: 'pisces',
    symbol: '♓',
    name: '雙魚座',
    en: 'Pisces',
    dates: '2/19 – 3/20',
    season: '早春／現代春分點',
    element: '水',
    color: '#FBBC05',
    mainStar: '外屏七 (Alpherg)',
    distance: '約 294 光年',
    earthFact: '由於地軸歲差（週期約 25,800 年），現代的「春分點」就在雙魚座，也是天文座標「赤經 0 時」的起點！',
    stars: [[0.22, 0.24], [0.34, 0.48], [0.5, 0.72], [0.66, 0.5], [0.8, 0.3]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
    brightIdx: 2,
  },
]);

const EARTH_QUIZ = Object.freeze([
  {
    q: '地球會有「春夏秋冬」四季變化，主要原因是什麼？',
    options: ['地軸傾斜約 23.5° 加上公轉', '地球有時離太陽近、有時遠', '太陽本身每季亮度不同'],
    answer: 0,
    explain: '正確！四季源自地軸傾斜 23.5° 導致陽光直射角度與晝夜長短改變。',
  },
  {
    q: '聖誕節（12/25）前後最接近哪一個天文節氣？',
    options: ['秋分', '冬至', '春分'],
    answer: 1,
    explain: '正確！冬至約在 12/21–22，北半球此時黑夜最長、太陽直射南回歸線。',
  },
  {
    q: '「極光雪夜」主題裡的極光，是如何產生的？',
    options: ['雲層反射海面藍光', '太陽風帶電粒子撞擊高空大氣', '月亮折射冰雪結晶'],
    answer: 1,
    explain: '正確！太陽風粒子沿地球磁力線進入南北極高空，激發氧與氮原子發光。',
  },
  {
    q: '我們望向哪一個黃道星座時，正是「銀河系中心」的方向？',
    options: ['射手座', '牡羊座', '巨蟹座'],
    answer: 0,
    explain: '正確！銀河系中心（人馬座 A* 黑洞所在）就位於射手座方向。',
  },
  {
    q: '恆星顏色不同（藍白 vs 橙紅）代表什麼物理意義？',
    options: ['距離地球遠近不同', '表面溫度高低不同', '行星反光顏色不同'],
    answer: 1,
    explain: '正確！表面溫度越高的恆星偏藍白（如軒轅十四），越低則偏橙紅（如心宿二）。',
  },
  {
    q: '為什麼「現代春分點」會從牡羊座慢慢移動到雙魚座？',
    options: ['地球自轉軸的「歲差」擺動', '星座恆星瞬間爆炸', '月球的引力遮蔽'],
    answer: 0,
    explain: '正確！地球像陀螺一樣有週期約 25,800 年的歲差擺動，會慢慢改變春分點位置。',
  },
]);

function isolatePointerEvents(el) {
  if (!el) return;
  const stop = (e) => e.stopPropagation();
  el.addEventListener('pointerdown', stop);
  el.addEventListener('touchstart', stop, { passive: true });
}

export function initAstronomyGuide(sceneController, extras = {}) {
  const { audio = null } = extras;

  const openBtn = document.getElementById('fun-astro-btn');
  const modal = document.getElementById('astro-modal');
  const closeBtn = document.getElementById('astro-modal-close');
  const tabButtons = Array.from(document.querySelectorAll('[data-astro-tab]'));
  const panes = Array.from(document.querySelectorAll('[data-astro-pane]'));

  const gridEl = document.getElementById('zodiac-grid');
  const starCanvas = document.getElementById('constellation-canvas');
  const titleEl = document.getElementById('astro-name');
  const metaEl = document.getElementById('astro-meta');
  const starInfoEl = document.getElementById('astro-star-info');
  const factEl = document.getElementById('astro-fact');
  const stargazeBtn = document.getElementById('btn-stargaze-mode');

  isolatePointerEvents(modal);

  let selectedId = 'capricornus'; // 聖誕節當週預設「摩羯座 / 冬至」

  function drawConstellation(item) {
    if (!starCanvas) return;
    const ctx = starCanvas.getContext('2d');
    const w = starCanvas.width;
    const h = starCanvas.height;

    ctx.clearRect(0, 0, w, h);

    // 深邃星空背景漸層
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#071424');
    bg.addColorStop(1, '#102948');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 細碎背景遠星
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 73 + item.name.charCodeAt(0) * 19) % 100) / 100 * w;
      const sy = ((i * 41 + item.en.charCodeAt(0) * 13) % 100) / 100 * h;
      const sr = (i % 3 === 0 ? 1.5 : 0.9);
      ctx.fillStyle = `rgba(210, 235, 255, ${0.25 + (i % 5) * 0.1})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 繪製星座連線
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    for (const [a, b] of item.lines) {
      const pa = item.stars[a];
      const pb = item.stars[b];
      ctx.beginPath();
      ctx.moveTo(pa[0] * w, pa[1] * h);
      ctx.lineTo(pb[0] * w, pb[1] * h);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 繪製星點與主星光暈
    for (let i = 0; i < item.stars.length; i++) {
      const [nx, ny] = item.stars[i];
      const px = nx * w;
      const py = ny * h;
      const isBright = i === item.brightIdx;
      const glowR = isBright ? 18 : 10;

      const glow = ctx.createRadialGradient(px, py, 1, px, py, glowR);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.4, isBright ? item.color : '#7dd3fc');
      glow.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, glowR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, isBright ? 4 : 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function renderSelectedConstellation() {
    const item = CONSTELLATIONS.find((c) => c.id === selectedId) || CONSTELLATIONS[9];
    if (titleEl) titleEl.textContent = `${item.symbol} ${item.name}（${item.en}）`;
    if (metaEl) metaEl.textContent = `${item.dates} · ${item.season} · ${item.element}象星座`;
    if (starInfoEl) starInfoEl.textContent = `主星：${item.mainStar}（距離地球${item.distance}）`;
    if (factEl) factEl.textContent = item.earthFact;
    drawConstellation(item);

    if (gridEl) {
      gridEl.querySelectorAll('.zodiac-chip').forEach((btn) => {
        const active = btn.dataset.zodiacId === selectedId;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }
  }

  // 四象元素對應的聖誕樹氛圍變化
  function applyZodiacToTree(item, closeAfter = false) {
    sceneController?.setZodiac?.(item);

    if (item.element === '火') {
      sceneController?.setTheme?.('champagne');
      sceneController?.setLightMode?.('sparkle');
      sceneController?.setLightsBright?.(true);
    } else if (item.element === '土') {
      sceneController?.setTheme?.('classic');
      sceneController?.setLightMode?.('breathe');
      sceneController?.setLightsBright?.(true);
    } else if (item.element === '風') {
      sceneController?.setTheme?.('classic');
      sceneController?.setLightMode?.('wave');
      sceneController?.setSnowEnabled?.(true);
    } else {
      // 水象：極光雪夜沉浸星光
      sceneController?.setTheme?.('aurora');
      sceneController?.setLightMode?.('breathe');
      sceneController?.setLightsBright?.(true);
    }

    if (closeAfter) {
      sceneController?.triggerWishStar?.();
      audio?.playWishStar?.();
      closeModal();
    }
  }

  if (gridEl) {
    gridEl.innerHTML = '';
    for (const c of CONSTELLATIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'zodiac-chip';
      btn.dataset.zodiacId = c.id;
      btn.textContent = `${c.symbol} ${c.name.slice(0, 2)}`;
      btn.setAttribute('aria-label', `${c.name}（${c.en}）`);
      btn.addEventListener('click', () => {
        selectedId = c.id;
        renderSelectedConstellation();
        applyZodiacToTree(c, false);
        audio?.playOrnamentPop?.();
      });
      gridEl.appendChild(btn);
    }
  }

  renderSelectedConstellation();

  // 一鍵套用該星座的專屬 3D 聖誕樹 + 星河觀星模式
  stargazeBtn?.addEventListener('click', () => {
    const item = CONSTELLATIONS.find((c) => c.id === selectedId) || CONSTELLATIONS[9];
    applyZodiacToTree(item, true);
    sceneController?.setFormation?.('galaxy');
  });

  // ---- 地科快問快答 ----
  const quizQEl = document.getElementById('quiz-question');
  const quizOptsEl = document.getElementById('quiz-options');
  const quizFeedbackEl = document.getElementById('quiz-feedback');
  const quizScoreEl = document.getElementById('quiz-score');
  const quizNextBtn = document.getElementById('btn-quiz-next');

  let quizIdx = 0;
  let quizScore = 0;
  let quizAnswered = false;

  function renderQuiz() {
    const q = EARTH_QUIZ[quizIdx % EARTH_QUIZ.length];
    quizAnswered = false;
    if (quizQEl) quizQEl.textContent = `Q${(quizIdx % EARTH_QUIZ.length) + 1}. ${q.q}`;
    if (quizFeedbackEl) quizFeedbackEl.textContent = '選一個你覺得正確的答案吧！';
    if (quizScoreEl) quizScoreEl.textContent = `答對 ${quizScore} 題`;
    if (quizOptsEl) {
      quizOptsEl.innerHTML = '';
      q.options.forEach((opt, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'quiz-opt-btn';
        b.textContent = opt;
        b.addEventListener('click', () => {
          if (quizAnswered) return;
          quizAnswered = true;
          const isCorrect = idx === q.answer;
          b.classList.add(isCorrect ? 'is-correct' : 'is-wrong');
          if (isCorrect) {
            quizScore += 1;
            if (quizScoreEl) quizScoreEl.textContent = `答對 ${quizScore} 題`;
            if (quizFeedbackEl) quizFeedbackEl.textContent = `✨ ${q.explain}`;
            audio?.playWishStar?.();
            sceneController?.triggerWishStar?.();
          } else {
            if (quizFeedbackEl) {
              quizFeedbackEl.textContent = `差一點！正解是「${q.options[q.answer]}」。${q.explain}`;
            }
          }
        });
        quizOptsEl.appendChild(b);
      });
    }
  }

  quizNextBtn?.addEventListener('click', () => {
    quizIdx += 1;
    renderQuiz();
  });

  renderQuiz();

  function openModal() {
    modal?.classList.add('is-open');
    modal?.setAttribute('aria-hidden', 'false');
    renderSelectedConstellation();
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
    if (e.key === 'Escape' && modal?.classList.contains('is-open')) closeModal();
  });

  for (const btn of tabButtons) {
    btn.addEventListener('click', () => {
      const target = btn.dataset.astroTab;
      for (const b of tabButtons) {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      }
      for (const p of panes) {
        p.classList.toggle('is-active', p.dataset.astroPane === target);
      }
    });
  }
}
