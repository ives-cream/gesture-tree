/**
 * 直式聖誕卡 PNG 產生器（1200 × 1500）
 * 只擷取純淨 3D 聖誕樹畫面（不含工具列與面板），搭配主題冬季背景、願望與聖誕祝福。
 */

import { SCENE_THEMES } from '../config.js';
import { splitGraphemes } from './wishStorage.js';

const CARD_WIDTH = 1200;
const CARD_HEIGHT = 1500;

const CARD_THEMES = {
  [SCENE_THEMES.CLASSIC]: {
    bgTop: '#ffffff',
    bgMid: '#eef6ff',
    bgBottom: '#d4e9ff',
    ink: '#0f2747',
    inkMuted: '#47658d',
    boxBg: 'rgba(255, 255, 255, 0.86)',
    boxBorder: 'rgba(15, 39, 71, 0.12)',
    flake: 'rgba(110, 168, 232, 0.4)',
    tag: 'CLASSIC XMAS',
  },
  [SCENE_THEMES.CHAMPAGNE]: {
    bgTop: '#fffdf7',
    bgMid: '#fcf2df',
    bgBottom: '#eed8b4',
    ink: '#352517',
    inkMuted: '#785c40',
    boxBg: 'rgba(255, 251, 244, 0.88)',
    boxBorder: 'rgba(120, 82, 38, 0.16)',
    flake: 'rgba(212, 168, 86, 0.45)',
    tag: 'CHAMPAGNE GLOW',
  },
  [SCENE_THEMES.AURORA]: {
    bgTop: '#071424',
    bgMid: '#0d233f',
    bgBottom: '#14385c',
    ink: '#edf7ff',
    inkMuted: '#a8cbe8',
    boxBg: 'rgba(11, 31, 56, 0.78)',
    boxBorder: 'rgba(125, 211, 252, 0.25)',
    flake: 'rgba(165, 243, 252, 0.45)',
    tag: 'AURORA NIGHT',
  },
};

function wrapGraphemeText(ctx, text, maxWidth) {
  const chars = splitGraphemes(text);
  const lines = [];
  let line = '';

  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * 產生 1200×1500 直式聖誕卡 Data URL（PNG）
 * @param {HTMLCanvasElement} sceneCanvas - 純淨 3D WebGL 畫布
 * @param {object} options - { theme, wish, renderNow }
 */
export function generateChristmasCardDataUrl(sceneCanvas, options = {}) {
  const {
    theme = SCENE_THEMES.CLASSIC,
    wish = '',
    renderNow = null,
  } = options;

  // 確保擷取當下最新 3D 渲染緩衝區（即使 preserveDrawingBuffer=false 也能正確繪製）
  if (typeof renderNow === 'function') {
    renderNow();
  }

  const pal = CARD_THEMES[theme] || CARD_THEMES.classic;
  const out = document.createElement('canvas');
  out.width = CARD_WIDTH;
  out.height = CARD_HEIGHT;
  const ctx = out.getContext('2d');

  // 1. 主題冬季漸層背景
  const grad = ctx.createLinearGradient(0, 0, 0, CARD_HEIGHT);
  grad.addColorStop(0, pal.bgTop);
  grad.addColorStop(0.55, pal.bgMid);
  grad.addColorStop(1, pal.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  if (theme === SCENE_THEMES.AURORA) {
    const aurora1 = ctx.createRadialGradient(260, 280, 10, 260, 280, 520);
    aurora1.addColorStop(0, 'rgba(52, 211, 153, 0.25)');
    aurora1.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = aurora1;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

    const aurora2 = ctx.createRadialGradient(940, 340, 10, 940, 340, 540);
    aurora2.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    aurora2.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = aurora2;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  }

  // 2. 精緻內框與角落程式括號裝飾
  ctx.strokeStyle = pal.boxBorder;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(44, 44, CARD_WIDTH - 88, CARD_HEIGHT - 88, 36);
  ctx.stroke();

  // 3. 柔和裝飾雪花
  ctx.fillStyle = pal.flake;
  ctx.font = '32px sans-serif';
  ctx.textAlign = 'center';
  const flakes = [
    [130, 170], [1065, 190], [155, 560], [1045, 510],
    [180, 940], [1020, 960], [280, 250], [920, 260],
  ];
  for (const [fx, fy] of flakes) {
    ctx.fillText('❄', fx, fy);
  }

  // 4. 頂部四色裝飾條與主標題
  const barColors = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];
  const barStartX = CARD_WIDTH / 2 - 90;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = barColors[i];
    ctx.beginPath();
    ctx.roundRect(barStartX + i * 48, 92, 36, 8, 4);
    ctx.fill();
  }

  ctx.fillStyle = pal.ink;
  ctx.font = '800 58px -apple-system, BlinkMacSystemFont, "PingFang TC", "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Merry Christmas', CARD_WIDTH / 2, 176);

  ctx.fillStyle = pal.inkMuted;
  ctx.font = '600 28px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('< Gesture Tree｜掌心聖誕 />', CARD_WIDTH / 2, 224);

  // 5. 等比例置中繪製純淨 3D 聖誕樹畫面（contain 裁切至中央區域，絕不含任何 UI）
  const srcW = sceneCanvas.width;
  const srcH = sceneCanvas.height;
  const targetBoxX = 80;
  const targetBoxY = 250;
  const targetBoxW = CARD_WIDTH - 160;
  const targetBoxH = 820;

  if (srcW > 0 && srcH > 0) {
    const scale = Math.min(targetBoxW / srcW, targetBoxH / srcH) * 1.18;
    const drawW = srcW * scale;
    const drawH = srcH * scale;
    const drawX = targetBoxX + (targetBoxW - drawW) / 2;
    const drawY = targetBoxY + (targetBoxH - drawH) / 2;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(targetBoxX, targetBoxY, targetBoxW, targetBoxH, 28);
    ctx.clip();
    ctx.drawImage(sceneCanvas, drawX, drawY, drawW, drawH);
    ctx.restore();
  }

  // 6. 願望祝福卡片區（純文字安全繪製）
  const cardX = 110;
  const cardY = 1096;
  const cardW = CARD_WIDTH - 220;
  const cardH = 264;

  ctx.fillStyle = pal.boxBg;
  ctx.strokeStyle = pal.boxBorder;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 28);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = pal.inkMuted;
  ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "PingFang TC", "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(wish ? '✦ 我的聖誕願望 ✦' : '✦ 聖誕祝福 ✦', CARD_WIDTH / 2, cardY + 54);

  const displayWish = wish || '願你今年零 Bug、天天開心，\n平安喜樂，閃閃發光 ✨';
  ctx.fillStyle = pal.ink;
  ctx.font = '600 34px -apple-system, BlinkMacSystemFont, "PingFang TC", "Noto Sans TC", sans-serif';

  const paragraphs = displayWish.split('\n');
  const wrappedLines = [];
  for (const para of paragraphs) {
    wrappedLines.push(...wrapGraphemeText(ctx, para, cardW - 96));
  }

  const maxLines = 3;
  const finalLines = wrappedLines.slice(0, maxLines);
  const lineHeight = 50;
  const textStartY = cardY + 114 + (finalLines.length === 1 ? 26 : 0);

  for (let i = 0; i < finalLines.length; i++) {
    ctx.fillText(finalLines[i], CARD_WIDTH / 2, textStartY + i * lineHeight);
  }

  // 7. 底部小型落款
  ctx.fillStyle = pal.inkMuted;
  ctx.font = '600 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`2026 · ${pal.tag} · GDG Four-Color Style`, CARD_WIDTH / 2, 1412);

  return out.toDataURL('image/png');
}
