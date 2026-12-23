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

  // ---- 2. 許願流星與流星雨系統 ----
  const starTex = createRadialGlowTexture([
    [0, 'rgba(255,255,255,1)'],
    [0.35, 'rgba(255,224,130,0.85)'],
    [1, 'rgba(251,188,5,0)'],
  ]);

  const MAX_METEORS = 6;
  const TAIL_POINTS = 14;
  const meteors = [];

  for (let m = 0; m < MAX_METEORS; m++) {
    const headMat = new THREE.SpriteMaterial({
      map: starTex,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    const head = new THREE.Sprite(headMat);
    head.scale.set(0.68, 0.68, 1);
    head.visible = false;
    head.renderOrder = 5;
    group.add(head);

    const tPos = new Float32Array(TAIL_POINTS * 3);
    const tGeo = new THREE.BufferGeometry();
    tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
    const tMat = new THREE.PointsMaterial({
      map: starTex,
      size: 0.22,
      color: m % 2 === 0 ? 0xffe484 : 0x9be4ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const tail = new THREE.Points(tGeo, tMat);
    tail.visible = false;
    tail.renderOrder = 5;
    group.add(tail);

    meteors.push({
      head,
      headMat,
      tail,
      tGeo,
      tMat,
      progress: -1,
      delay: 0,
      duration: 1.35,
      startX: -5.4,
      endX: 5.4,
      startY: 5.4,
      dropY: 2.1,
      z: -1.6,
    });
  }

  function launchSingleMeteor(slot, delay = 0, spread = false) {
    slot.delay = delay;
    slot.progress = 0;
    slot.duration = spread ? 1.1 + Math.random() * 0.55 : 1.4;
    slot.startX = spread ? -6.2 + Math.random() * 2.4 : -5.4;
    slot.endX = spread ? 4.4 + Math.random() * 2.6 : 5.4;
    slot.startY = spread ? 4.5 + Math.random() * 2.1 : 5.4;
    slot.dropY = spread ? 1.9 + Math.random() * 1.4 : 2.1;
    slot.z = spread ? -2.8 + Math.random() * 1.8 : -1.6;
    slot.head.visible = true;
    slot.tail.visible = true;
  }

  function triggerWishStar() {
    launchSingleMeteor(meteors[0], 0, false);
  }

  function triggerMeteorShower() {
    for (let i = 0; i < MAX_METEORS; i++) {
      launchSingleMeteor(meteors[i], i * 0.22, true);
    }
  }

  return {
    group,
    triggerConfetti,
    triggerWishStar,
    triggerMeteorShower,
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

      // 更新所有流星與星塵尾跡
      for (const m of meteors) {
        if (m.progress < 0) continue;
        if (m.delay > 0) {
          m.delay -= delta;
          continue;
        }
        m.progress += delta / m.duration;
        if (m.progress >= 1) {
          m.progress = -1;
          m.head.visible = false;
          m.tail.visible = false;
          continue;
        }

        const p = m.progress;
        const fade = Math.sin(p * Math.PI);
        const x = m.startX + (m.endX - m.startX) * p;
        const y = m.startY - p * m.dropY + Math.sin(p * Math.PI) * 0.38;
        const z = m.z + Math.sin(p * Math.PI) * 0.5;

        m.head.position.set(x, y, z);
        m.headMat.opacity = fade;

        const tPos = m.tGeo.attributes.position;
        for (let i = 0; i < TAIL_POINTS; i++) {
          const tp = Math.max(0, p - i * 0.017);
          const tx = m.startX + (m.endX - m.startX) * tp;
          const ty = m.startY - tp * m.dropY + Math.sin(tp * Math.PI) * 0.38;
          const tz = m.z + Math.sin(tp * Math.PI) * 0.5;
          tPos.setXYZ(i, tx, ty, tz);
        }
        tPos.needsUpdate = true;
        m.tMat.opacity = fade * 0.8;
      }
    },
    dispose() {
      confettiGeo.dispose();
      confettiMat.dispose();
      starTex.dispose();
      for (const m of meteors) {
        m.headMat.dispose();
        m.tGeo.dispose();
        m.tMat.dispose();
      }
    },
  };
}
