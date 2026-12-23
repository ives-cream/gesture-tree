/**
 * 互動式 3D 聖誕樹掛飾系統（6 款立體掛飾：聖誕球、星星、鈴鐺、糖果拐杖、薑餅人、小襪子）
 * - 支援點選樹身指定 3D 位置掛上，或自動依黃金角均勻分布掛上
 * - 作為 ChristmasTreeHero 子群組，會跟著聖誕樹一起立體旋轉
 * - 限制最大掛飾數量（28 件），確保手機維持流暢效能
 */

import * as THREE from 'three';
import { TREE_CONFIG } from '../config.js';
import { getTreeSurfaceRadius } from './createTree.js';

export const MAX_ORNAMENTS = 28;

export const ORNAMENT_TYPES = Object.freeze([
  { id: 'bauble', label: '聖誕球', icon: '●', bg: '#EA4335', fg: '#FFFFFF' },
  { id: 'star', label: '星星', icon: '★', bg: '#FBBC05', fg: '#0F2747' },
  { id: 'bell', label: '鈴鐺', icon: '🔔', bg: '#F4C45D', fg: '#352517' },
  { id: 'candy', label: '糖果拐杖', icon: '🍬', bg: '#EA4335', fg: '#FFFFFF' },
  { id: 'gingerbread', label: '薑餅人', icon: '🍪', bg: '#C68642', fg: '#FFFFFF' },
  { id: 'stocking', label: '小襪子', icon: '🧦', bg: '#34A853', fg: '#FFFFFF' },
]);

function createOrnamentSpriteTexture(type) {
  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // 柔和白邊立體陰影，確保在淺冰藍與深色極光背景都清楚醒目
  ctx.shadowColor = 'rgba(15, 39, 71, 0.25)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;

  // 頂部金屬吊環
  ctx.strokeStyle = '#d4a33c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, 24, 10, 0, Math.PI * 2);
  ctx.stroke();

  if (type === 'bauble') {
    const grad = ctx.createRadialGradient(cx - 16, cy - 12, 6, cx, cy + 8, 52);
    grad.addColorStop(0, '#ff9a90');
    grad.addColorStop(0.55, '#ea4335');
    grad.addColorStop(1, '#b52217');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy + 10, 48, 0, Math.PI * 2);
    ctx.fill();
    // 聖誕球金色帽子
    ctx.fillStyle = '#fbbc05';
    ctx.fillRect(cx - 14, 28, 28, 16);
    // 反光亮點
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.ellipse(cx - 18, cy - 6, 10, 18, -0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'star') {
    ctx.fillStyle = '#fbbc05';
    ctx.strokeStyle = '#fff5cc';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 52 : 24;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + 10 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (type === 'bell') {
    // 經典金黃聖誕鈴鐺
    const grad = ctx.createLinearGradient(cx - 40, 35, cx + 40, 120);
    grad.addColorStop(0, '#ffe48a');
    grad.addColorStop(0.5, '#f4b400');
    grad.addColorStop(1, '#c98a00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx, 36);
    ctx.bezierCurveTo(cx + 36, 36, cx + 38, 92, cx + 52, 114);
    ctx.lineTo(cx - 52, 114);
    ctx.bezierCurveTo(cx - 38, 92, cx - 36, 36, cx, 36);
    ctx.closePath();
    ctx.fill();
    // 鈴舌
    ctx.fillStyle = '#8f5a00';
    ctx.beginPath();
    ctx.arc(cx, 120, 12, 0, Math.PI * 2);
    ctx.fill();
    // 紅色蝴蝶結
    ctx.fillStyle = '#ea4335';
    ctx.beginPath();
    ctx.ellipse(cx - 16, 40, 16, 9, -0.35, 0, Math.PI * 2);
    ctx.ellipse(cx + 16, 40, 16, 9, 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'candy') {
    // 紅白條紋糖果拐杖
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(cx + 18, 132);
    ctx.lineTo(cx + 18, 62);
    ctx.arc(cx - 6, 62, 24, 0, Math.PI, true);
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#ea4335';
    ctx.setLineDash([14, 16]);
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(cx + 18, 132);
    ctx.lineTo(cx + 18, 62);
    ctx.arc(cx - 6, 62, 24, 0, Math.PI, true);
    ctx.stroke();
    ctx.restore();
  } else if (type === 'gingerbread') {
    // 可愛薑餅人
    ctx.fillStyle = '#c68642';
    ctx.strokeStyle = '#8d5524';
    ctx.lineWidth = 4;
    // 身體與手腳
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 38, 76);
    ctx.lineTo(cx + 38, 76);
    ctx.moveTo(cx, 66);
    ctx.lineTo(cx, 102);
    ctx.moveTo(cx, 102);
    ctx.lineTo(cx - 26, 132);
    ctx.moveTo(cx, 102);
    ctx.lineTo(cx + 26, 132);
    ctx.strokeStyle = '#c68642';
    ctx.lineWidth = 24;
    ctx.stroke();
    // 圓頭
    ctx.beginPath();
    ctx.arc(cx, 48, 26, 0, Math.PI * 2);
    ctx.fill();
    // 糖霜眼睛與微笑
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 9, 44, 4, 0, Math.PI * 2);
    ctx.arc(cx + 9, 44, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, 50, 10, 0.2, Math.PI - 0.2);
    ctx.stroke();
    // 四色糖霜鈕扣
    ctx.fillStyle = '#ea4335';
    ctx.beginPath(); ctx.arc(cx, 80, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#34a853';
    ctx.beginPath(); ctx.arc(cx, 98, 5.5, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'stocking') {
    // 紅綠白聖誕小襪子
    ctx.fillStyle = '#ea4335';
    ctx.beginPath();
    ctx.roundRect(cx - 20, 42, 42, 66, 14);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(cx - 42, 92, 66, 40, 20);
    ctx.fill();
    // 綠條裝飾
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#34a853';
    ctx.fillRect(cx - 20, 74, 42, 12);
    // 白色毛絨襪口
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cx - 26, 32, 54, 24, 10);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createOrnamentManager() {
  const group = new THREE.Group();
  group.name = 'CustomOrnamentsGroup';

  const items = [];
  const textures = {};
  for (const spec of ORNAMENT_TYPES) {
    textures[spec.id] = createOrnamentSpriteTexture(spec.id);
  }

  /**
   * 掛上一個 3D 裝飾
   * @param {string} type - 裝飾 ID
   * @param {THREE.Vector3|null} localPos - 若提供則掛在指定樹身局部座標，否則自動選合適位置
   */
  function addOrnament(type, localPos = null) {
    const validType = textures[type] ? type : 'bauble';

    if (items.length >= MAX_ORNAMENTS) {
      return {
        added: false,
        count: items.length,
        limitReached: true,
      };
    }

    const index = items.length;
    let pos;

    if (localPos && typeof localPos.x === 'number') {
      // 貼合樹身外廓，並保留立體偏移讓掛飾浮於松針表層
      const normT = Math.max(
        0.08,
        Math.min(0.92, (localPos.y - TREE_CONFIG.baseY) / TREE_CONFIG.height)
      );
      const angle = Math.atan2(localPos.z, localPos.x);
      const surfR = getTreeSurfaceRadius(normT, angle) + 0.13;
      pos = new THREE.Vector3(
        Math.cos(angle) * surfR,
        TREE_CONFIG.baseY + normT * TREE_CONFIG.height,
        Math.sin(angle) * surfR
      );
    } else {
      // 黃金角均勻分布於樹身
      const t = 0.12 + ((index * 0.27) % 0.74);
      const angle = index * 2.39996 + (Math.random() - 0.5) * 0.2;
      const r = getTreeSurfaceRadius(t, angle) + 0.13;
      pos = new THREE.Vector3(
        Math.cos(angle) * r,
        TREE_CONFIG.baseY + t * TREE_CONFIG.height,
        Math.sin(angle) * r
      );
    }

    const mat = new THREE.SpriteMaterial({
      map: textures[validType],
      transparent: true,
      depthWrite: false,
      opacity: 1,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(pos);
    sprite.scale.set(0.01, 0.01, 1);
    sprite.renderOrder = 5;
    sprite.userData.ornamentIndex = items.length;
    group.add(sprite);

    items.push({
      obj: sprite,
      type: validType,
      basePos: pos.clone(),
      baseScale: validType === 'star' ? 0.36 : 0.34,
      bornAt: performance.now(),
      phase: Math.random() * Math.PI * 2,
      shakeUntil: 0,
    });

    return {
      added: true,
      index: items.length - 1,
      count: items.length,
      limitReached: false,
    };
  }

  let highlightIndex = -1;
  let highlightProximity = 0;

  function setHiddenGiftHighlight(index, proximity = 0) {
    highlightIndex = Number.isInteger(index) ? index : -1;
    highlightProximity = Math.max(0, Math.min(1, Number(proximity) || 0));
  }

  function nudgeOrnament(index) {
    const item = items[index];
    if (item) item.shakeUntil = performance.now() + 480;
  }

  function getSnapshot() {
    return items.map((item, idx) => ({
      index: idx,
      type: item.type,
      x: Math.round(item.basePos.x * 1000) / 1000,
      y: Math.round(item.basePos.y * 1000) / 1000,
      z: Math.round(item.basePos.z * 1000) / 1000,
    }));
  }

  function getWorldPosition(index, outVec = new THREE.Vector3()) {
    const item = items[index];
    if (!item) return null;
    item.obj.getWorldPosition(outVec);
    return outVec;
  }

  function hitTest(raycaster) {
    if (items.length === 0) return -1;
    const sprites = items.map((i) => i.obj);
    const hits = raycaster.intersectObjects(sprites, false);
    if (hits.length === 0) return -1;
    const idx = hits[0].object.userData.ornamentIndex;
    return typeof idx === 'number' ? idx : -1;
  }

  function clear() {
    while (items.length > 0) {
      const item = items.pop();
      group.remove(item.obj);
      item.obj.material.dispose();
    }
    highlightIndex = -1;
    highlightProximity = 0;
  }

  return {
    group,
    addOrnament,
    clear,
    getSnapshot,
    getWorldPosition,
    hitTest,
    setHiddenGiftHighlight,
    nudgeOrnament,
    getCount() {
      return items.length;
    },
    getMaxCount() {
      return MAX_ORNAMENTS;
    },
    update(state) {
      const { scatter, elapsedTime, reducedMotion } = state;
      const now = performance.now();
      const visibility = Math.max(0, 1 - scatter * 1.25);

      for (let idx = 0; idx < items.length; idx++) {
        const item = items[idx];
        const age = Math.min(1, (now - item.bornAt) / 420);
        const bounce = age < 1 ? 1 + Math.sin(age * Math.PI) * 0.32 * (1 - age) : 1;
        const gentle = reducedMotion ? 1 : 1 + Math.sin(elapsedTime * 2.1 + item.phase) * 0.04;

        let extraScale = 1;
        let tintBoost = 1;
        if (idx === highlightIndex && highlightProximity > 0.45) {
          const glowStrength = (highlightProximity - 0.45) / 0.55;
          const pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(elapsedTime * 6.0);
          extraScale = 1 + glowStrength * (0.18 + pulse * 0.16);
          tintBoost = 1 + glowStrength * 0.32;
        }

        const scale = item.baseScale * bounce * gentle * extraScale * (0.2 + 0.8 * visibility);
        item.obj.visible = visibility > 0.02;
        item.obj.scale.set(scale, scale, 1);
        item.obj.material.opacity = visibility;
        item.obj.material.color.setRGB(tintBoost, tintBoost * (idx === highlightIndex && highlightProximity > 0.65 ? 0.96 : 1), tintBoost * (idx === highlightIndex && highlightProximity > 0.65 ? 0.85 : 1));

        // 錯誤猜測時的可愛左右輕晃
        if (item.shakeUntil > now) {
          const left = (item.shakeUntil - now) / 480;
          const amp = reducedMotion ? 0.02 : 0.08 * left;
          item.obj.position.x = item.basePos.x + Math.sin(now * 0.045) * amp;
          item.obj.position.y = item.basePos.y;
          item.obj.position.z = item.basePos.z;
        } else {
          item.obj.position.copy(item.basePos);
        }
      }
    },
    dispose() {
      clear();
      Object.values(textures).forEach((t) => t.dispose());
    },
  };
}
