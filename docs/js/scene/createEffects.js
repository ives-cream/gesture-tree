/**
 * 驚喜特效系統：
 * 1. 許願流星（劃過夜空並在樹頂留下一瞬暖金光輝）
 * 2. 拆禮物 GDG 四色彩紙爆裂粒子
 */

import * as THREE from 'three';
import { GDG_PALETTE_LIST } from '../config.js';
import { createRadialGlowTexture } from './textures.js';

export function createInteractiveEffects() {
  const group = new THREE.Group();
  group.name = 'InteractiveEffectsGroup';

  // ---- 1. GDG 四色彩紙爆裂系統 ----
  const CONFETTI_COUNT = 72;
  const cPositions = new Float32Array(CONFETTI_COUNT * 3);
  const cColors = new Float32Array(CONFETTI_COUNT * 3);
  const cVel = [];

  for (let i = 0; i < CONFETTI_COUNT; i++) {
    const col = new THREE.Color(GDG_PALETTE_LIST[i % GDG_PALETTE_LIST.length]);
    cColors[i * 3] = col.r;
    cColors[i * 3 + 1] = col.g;
    cColors[i * 3 + 2] = col.b;
    cVel.push(new THREE.Vector3());
  }

  const confettiGeo = new THREE.BufferGeometry();
  confettiGeo.setAttribute('position', new THREE.BufferAttribute(cPositions, 3));
  confettiGeo.setAttribute('color', new THREE.BufferAttribute(cColors, 3));

  const confettiMat = new THREE.PointsMaterial({
    size: 0.16,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const confettiPoints = new THREE.Points(confettiGeo, confettiMat);
  confettiPoints.visible = false;
  confettiPoints.renderOrder = 6;
  group.add(confettiPoints);

  let confettiLife = 0;
  const CONFETTI_DURATION = 1.65;

  function triggerConfetti(origin) {
    confettiLife = CONFETTI_DURATION;
    confettiPoints.visible = true;
    const pos = confettiGeo.attributes.position;

    for (let i = 0; i < CONFETTI_COUNT; i++) {
      pos.setXYZ(i, origin.x, origin.y + 0.3, origin.z);
      const theta = Math.random() * Math.PI * 2;
      const speed = 0.8 + Math.random() * 1.9;
      cVel[i].set(
        Math.cos(theta) * speed,
        2.2 + Math.random() * 2.4,
        Math.sin(theta) * speed
      );
    }
    pos.needsUpdate = true;
  }

  // ---- 2. 許願流星系統 ----
  const starTex = createRadialGlowTexture([
    [0, 'rgba(255,255,255,1)'],
    [0.35, 'rgba(255,224,130,0.85)'],
    [1, 'rgba(251,188,5,0)'],
  ]);

  const cometMat = new THREE.SpriteMaterial({
    map: starTex,
    transparent: true,
    depthWrite: false,
    opacity: 0,
  });
  const cometHead = new THREE.Sprite(cometMat);
  cometHead.scale.set(0.75, 0.75, 1);
  cometHead.visible = false;
  cometHead.renderOrder = 5;
  group.add(cometHead);

  const TAIL_POINTS = 18;
  const tailPos = new Float32Array(TAIL_POINTS * 3);
  const tailGeo = new THREE.BufferGeometry();
  tailGeo.setAttribute('position', new THREE.BufferAttribute(tailPos, 3));
  const tailMat = new THREE.PointsMaterial({
    map: starTex,
    size: 0.24,
    color: 0xffe484,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const tailPoints = new THREE.Points(tailGeo, tailMat);
  tailPoints.visible = false;
  tailPoints.renderOrder = 5;
  group.add(tailPoints);

  let wishProgress = -1;
  const WISH_DURATION = 1.45;

  function triggerWishStar() {
    wishProgress = 0;
    cometHead.visible = true;
    tailPoints.visible = true;
  }

  return {
    group,
    triggerConfetti,
    triggerWishStar,
    update(delta) {
      // 更新四色彩紙
      if (confettiLife > 0) {
        confettiLife -= delta;
        const pos = confettiGeo.attributes.position;
        for (let i = 0; i < CONFETTI_COUNT; i++) {
          let x = pos.getX(i);
          let y = pos.getY(i);
          let z = pos.getZ(i);
          const v = cVel[i];
          v.y -= 4.8 * delta;
          v.x *= 0.985;
          v.z *= 0.985;
          x += v.x * delta;
          y += v.y * delta;
          z += v.z * delta;
          pos.setXYZ(i, x, y, z);
        }
        pos.needsUpdate = true;
        confettiMat.opacity = Math.max(0, Math.min(1, confettiLife / 0.55));
        if (confettiLife <= 0) {
          confettiPoints.visible = false;
        }
      }

      // 更新許願流星
      if (wishProgress >= 0) {
        wishProgress += delta / WISH_DURATION;
        if (wishProgress >= 1) {
          wishProgress = -1;
          cometHead.visible = false;
          tailPoints.visible = false;
          return;
        }

        const p = wishProgress;
        const fade = Math.sin(p * Math.PI);
        const startX = -5.4;
        const endX = 5.4;
        const x = startX + (endX - startX) * p;
        const y = 5.4 - p * 2.1 + Math.sin(p * Math.PI) * 0.45;
        const z = -1.6 + Math.sin(p * Math.PI) * 0.6;

        cometHead.position.set(x, y, z);
        cometMat.opacity = fade;

        const tPos = tailGeo.attributes.position;
        for (let i = 0; i < TAIL_POINTS; i++) {
          const tp = Math.max(0, p - i * 0.015);
          const tx = startX + (endX - startX) * tp;
          const ty = 5.4 - tp * 2.1 + Math.sin(tp * Math.PI) * 0.45;
          const tz = -1.6 + Math.sin(tp * Math.PI) * 0.6;
          tPos.setXYZ(i, tx, ty, tz);
        }
        tPos.needsUpdate = true;
        tailMat.opacity = fade * 0.8;
      }
    },
    dispose() {
      confettiGeo.dispose();
      confettiMat.dispose();
      starTex.dispose();
      cometMat.dispose();
      tailGeo.dispose();
      tailMat.dispose();
    },
  };
}
