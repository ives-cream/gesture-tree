/**
 * 程序化畫布貼圖產生器（零外部圖片依賴，確保 GitHub Pages 與離線開啟穩定）
 */

import * as THREE from 'three';

/**
 * 產生柔和放射光暈貼圖（適用於淺冰藍背景上的暖金與四色光暈）
 */
export function createRadialGlowTexture(colorStops = [
  [0.0, 'rgba(255, 255, 255, 1.0)'],
  [0.28, 'rgba(255, 232, 140, 0.72)'],
  [0.62, 'rgba(251, 188, 5, 0.24)'],
  [1.0, 'rgba(251, 188, 5, 0.0)'],
]) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const center = size / 2;
  const grad = ctx.createRadialGradient(center, center, 0, center, center, center);
  for (const [offset, color] of colorStops) {
    grad.addColorStop(offset, color);
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * 產生四角星芒光輝貼圖（點綴頂部發光星星）
 */
export function createStarFlareTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Horizontal & vertical golden light rays
  const drawRay = (rx, ry) => {
    ctx.save();
    ctx.translate(c, c);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, 'rgba(255, 250, 224, 0.92)');
    g.addColorStop(0.35, 'rgba(251, 188, 5, 0.42)');
    g.addColorStop(1, 'rgba(251, 188, 5, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawRay(58, 7);
  drawRay(7, 58);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * 產生細緻六角冰晶雪花貼圖
 */
export function createSnowflakeTexture() {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  // Soft icy halo
  const bg = ctx.createRadialGradient(c, c, 2, c, c, c * 0.86);
  bg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  bg.addColorStop(0.45, 'rgba(196, 226, 255, 0.55)');
  bg.addColorStop(1, 'rgba(196, 226, 255, 0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Six crystalline branches
  ctx.save();
  ctx.translate(c, c);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';

  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -30);
    // Tiny side crystal twigs
    ctx.moveTo(0, -16);
    ctx.lineTo(-7, -23);
    ctx.moveTo(0, -16);
    ctx.lineTo(7, -23);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * 產生樹底柔和冰藍接觸陰影貼圖
 */
export function createContactShadowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  const grad = ctx.createRadialGradient(c, c, 4, c, c, c);
  grad.addColorStop(0, 'rgba(22, 64, 122, 0.22)');
  grad.addColorStop(0.5, 'rgba(42, 95, 168, 0.1)');
  grad.addColorStop(1, 'rgba(42, 95, 168, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
