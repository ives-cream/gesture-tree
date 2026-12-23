/**
 * 特別驚喜效果模組：
 * 1. 🎄 2026 聖誕節即時倒數（台灣時間 UTC+8）
 * 2. ✨ 滑鼠／觸控移動星塵與四色雪光軌跡（尊重 prefers-reduced-motion）
 * 3. 🪄 一鍵「魔法變裝」隨機組合（12 星座守護樹 + 裝飾 + 流星雨 + 彩紙）
 */

import { CONSTELLATIONS } from './astronomy.js';

const GDG_COLORS = ['#4285F4', '#EA4335', '#FBBC05', '#34A853', '#FFFFFF'];
const ORNAMENT_POOL = ['bauble', 'star', 'bell', 'candy', 'gingerbread', 'stocking'];

/**
 * 初始化聖誕節即時倒數（2026-12-25 00:00:00 台灣時間 UTC+8）
 */
function initCountdown() {
  const el = document.getElementById('xmas-countdown');
  if (!el) return () => {};

  const targetMs = Date.parse('2026-12-25T00:00:00+08:00');

  function tick() {
    const diff = targetMs - Date.now();
    if (diff <= 0) {
      el.textContent = '🎉 聖誕快樂！Merry Christmas!';
      return;
    }
    const totalSec = Math.floor(diff / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    el.textContent = `🎄 距離聖誕節 ${days} 天 ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  }

  tick();
  const id = window.setInterval(tick, 1000);
  return () => window.clearInterval(id);
}

/**
 * 初始化滑鼠／觸控星塵軌跡畫布
 */
function initFairyDustTrail() {
  const canvas = document.getElementById('trail-canvas');
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return () => {};

  let W = 0;
  let H = 0;
  const particles = [];
  const MAX_PARTICLES = 48;
  let rafId = 0;
  let lastSpawn = 0;

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function spawn(x, y) {
    const now = performance.now();
    if (now - lastSpawn < 28) return;
    lastSpawn = now;
    if (particles.length >= MAX_PARTICLES) particles.shift();
    particles.push({
      x: x + (Math.random() - 0.5) * 8,
      y: y + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 28,
      vy: 14 + Math.random() * 24,
      r: 2.2 + Math.random() * 2.8,
      life: 1.0,
      color: GDG_COLORS[Math.floor(Math.random() * GDG_COLORS.length)],
    });
  }

  function onPointerMove(e) {
    spawn(e.clientX, e.clientY);
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  let lastT = performance.now();
  function render(now) {
    rafId = requestAnimationFrame(render);
    const dt = Math.min((now - lastT) / 1000, 0.05);
    lastT = now;

    if (particles.length === 0) return;
    ctx.clearRect(0, 0, W, H);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt * 1.65;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = p.life * 0.85;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  rafId = requestAnimationFrame(render);

  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onPointerMove);
  };
}

export function initSpecialEffects(sceneController, extras = {}) {
  const { audio = null, wishCard = null } = extras;
  const disposeCountdown = initCountdown();
  const disposeTrail = initFairyDustTrail();

  const magicBtn = document.getElementById('fun-magic-btn');
  const meteorBtn = document.getElementById('fun-wish-btn');

  // 將右上角流星按鈕升級為「流星雨」特效！
  meteorBtn?.addEventListener('click', () => {
    sceneController?.triggerMeteorShower?.();
  });

  // 一鍵「魔法變裝秀」
  magicBtn?.addEventListener('click', () => {
    const zodiac = CONSTELLATIONS[Math.floor(Math.random() * CONSTELLATIONS.length)];
    sceneController?.setZodiac?.(zodiac);

    if (zodiac.element === '火') {
      sceneController?.setTheme?.('champagne');
      sceneController?.setLightMode?.('sparkle');
    } else if (zodiac.element === '水') {
      sceneController?.setTheme?.('aurora');
      sceneController?.setLightMode?.('breathe');
    } else if (zodiac.element === '風') {
      sceneController?.setTheme?.('classic');
      sceneController?.setLightMode?.('wave');
      sceneController?.setSnowEnabled?.(true);
    } else {
      sceneController?.setTheme?.('aurora');
      sceneController?.setLightMode?.('sparkle');
    }

    sceneController?.setFormation?.('tree');
    sceneController?.setLightsBright?.(true);
    sceneController?.clearOrnaments?.();
    // 隨機掛上 4 件立體裝飾
    for (let i = 0; i < 4; i++) {
      const type = ORNAMENT_POOL[Math.floor(Math.random() * ORNAMENT_POOL.length)];
      sceneController?.addOrnament?.(type, null);
    }

    sceneController?.triggerMeteorShower?.();
    sceneController?.openRandomGift?.();
    audio?.playWishStar?.();
    wishCard?.showRandom(
      `${zodiac.symbol} ${zodiac.name} · 魔法變裝完成！`,
      `已套用「${zodiac.element}象守護樹」與限定極光流星雨 ✨`
    );
  });

  return () => {
    disposeCountdown();
    disposeTrail();
  };
}
