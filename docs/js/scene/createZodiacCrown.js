/**
 * 環繞 3D 聖誕樹的「12 星座立體星冠與元素光環」
 * - 依據所選星座的真實星點與連線，於樹身外圍投影為立體弧形星座圖騰
 * - 搭配四象元素色環（火：紅金 / 土：翠綠 / 風：天空藍 / 水：星光金）
 * - 隨聖誕樹一起旋轉，並有輕柔呼吸與公轉動畫
 */

import * as THREE from 'three';
import { createRadialGlowTexture } from './textures.js';

export function createZodiacCrown() {
  const group = new THREE.Group();
  group.name = 'ZodiacCrownGroup';
  group.visible = false;

  const starTex = createRadialGlowTexture([
    [0.0, 'rgba(255, 255, 255, 1.0)'],
    [0.32, 'rgba(255, 255, 255, 0.78)'],
    [0.65, 'rgba(255, 255, 255, 0.25)'],
    [1.0, 'rgba(255, 255, 255, 0.0)'],
  ]);

  // 傾斜的天球黃道元素光環
  const ringGeo = new THREE.TorusGeometry(2.25, 0.018, 12, 96);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x4285f4,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 2.45;
  ringMesh.rotation.x = Math.PI / 2 - 0.28;
  ringMesh.rotation.y = 0.12;
  group.add(ringMesh);

  // 第二條細緻反向星軌
  const ring2Geo = new THREE.TorusGeometry(2.42, 0.009, 8, 96);
  const ring2Mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const ring2Mesh = new THREE.Mesh(ring2Geo, ring2Mat);
  ring2Mesh.position.y = 2.45;
  ring2Mesh.rotation.x = Math.PI / 2 + 0.22;
  ring2Mesh.rotation.y = -0.18;
  group.add(ring2Mesh);

  // 星座連線與星點群組（切換星座時動態重建）
  const constellationGroup = new THREE.Group();
  group.add(constellationGroup);

  let activeColor = new THREE.Color(0x4285f4);
  let targetOpacity = 0;
  let currentOpacity = 0;
  let activeLineMat = null;
  const activeSpriteMats = [];

  function clearConstellationMeshes() {
    while (constellationGroup.children.length > 0) {
      const child = constellationGroup.children.pop();
      if (child.geometry) child.geometry.dispose();
      if (child.material && child.material !== starTex) child.material.dispose();
    }
    activeLineMat = null;
    activeSpriteMats.length = 0;
  }

  /**
   * 套用指定星座，讓立體星座連線與元素光環即時包圍聖誕樹
   */
  function setZodiac(zodiac) {
    if (!zodiac) {
      targetOpacity = 0;
      return;
    }

    clearConstellationMeshes();
    activeColor = new THREE.Color(zodiac.color || '#4285F4');
    ringMat.color.copy(activeColor);
    targetOpacity = 1;
    group.visible = true;

    // 將星座平面座標 (0..1, 0..1) 投射到樹身前上方立體弧面
    const radius = 2.38;
    const baseY = 3.25;
    const spreadY = 1.65;
    const arcSpan = 1.15; // 弧度寬度，讓正面與微側看都非常優雅

    const starVectors = zodiac.stars.map(([nx, ny]) => {
      const angle = Math.PI / 2 + (nx - 0.5) * arcSpan;
      const y = baseY - (ny - 0.5) * spreadY;
      return new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    });

    // 建立 3D 星座連線（兩份：正面與背面鏡像，讓 360° 旋轉都看得到星空守護）
    const buildCopy = (rotY) => {
      const copy = new THREE.Group();
      copy.rotation.y = rotY;

      const linePoints = [];
      for (const [a, b] of zodiac.lines) {
        if (starVectors[a] && starVectors[b]) {
          linePoints.push(starVectors[a], starVectors[b]);
        }
      }
      const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
      const lineMat = new THREE.LineBasicMaterial({
        color: activeColor,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      activeLineMat = lineMat;
      const lines = new THREE.LineSegments(lineGeo, lineMat);
      copy.add(lines);

      for (let i = 0; i < starVectors.length; i++) {
        const isBright = i === zodiac.brightIdx;
        const mat = new THREE.SpriteMaterial({
          map: starTex,
          color: isBright ? 0xffffff : activeColor,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        activeSpriteMats.push({ mat, isBright });
        const sprite = new THREE.Sprite(mat);
        sprite.position.copy(starVectors[i]);
        const s = isBright ? 0.42 : 0.26;
        sprite.scale.set(s, s, 1);
        sprite.renderOrder = 6;
        copy.add(sprite);
      }

      constellationGroup.add(copy);
    };

    buildCopy(0);
    buildCopy(Math.PI);
  }

  return {
    group,
    setZodiac,
    clear() {
      targetOpacity = 0;
    },
    update(state, delta = 0.016) {
      const { elapsedTime, reducedMotion } = state;
      const k = 1 - Math.exp(-3.6 * delta);
      currentOpacity += (targetOpacity - currentOpacity) * k;

      if (currentOpacity < 0.01 && targetOpacity === 0) {
        group.visible = false;
        return;
      }

      group.visible = true;
      const motion = reducedMotion ? 0.15 : 1;

      ringMat.opacity = currentOpacity * 0.52;
      ring2Mat.opacity = currentOpacity * 0.28;
      ringMesh.rotation.z = elapsedTime * 0.25 * motion;
      ring2Mesh.rotation.z = -elapsedTime * 0.18 * motion;

      // 輕柔緩慢環繞公轉
      constellationGroup.rotation.y = elapsedTime * 0.14 * motion;
      constellationGroup.position.y = Math.sin(elapsedTime * 1.4) * 0.06 * motion;

      const pulse = 0.85 + 0.15 * Math.sin(elapsedTime * 2.8) * motion;
      for (const child of constellationGroup.children) {
        const lineSeg = child.children[0];
        if (lineSeg?.material) {
          lineSeg.material.opacity = currentOpacity * 0.72 * pulse;
        }
      }
      for (const { mat, isBright } of activeSpriteMats) {
        mat.opacity = currentOpacity * (isBright ? 0.96 : 0.84) * pulse;
      }
    },
    dispose() {
      clearConstellationMeshes();
      ringGeo.dispose();
      ringMat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      starTex.dispose();
    },
  };
}
