/**
 * 樹頂發光五芒星（支援點燈亮度平滑切換、三種主題漸變與星河模式北極星漂浮）
 */

import * as THREE from 'three';
import { SCENE_THEMES, THEME_PALETTES, TREE_CONFIG } from '../config.js';
import { createRadialGlowTexture, createStarFlareTexture } from './textures.js';

function createFivePointStarShape(outerRadius, innerRadius) {
  const shape = new THREE.Shape();
  const points = 5;

  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  }
  shape.closePath();
  return shape;
}

export function createTreeTopStar(profile) {
  const group = new THREE.Group();
  group.name = 'TreeTopStarGroup';

  const baseStarY = TREE_CONFIG.baseY + TREE_CONFIG.height + 0.16;
  group.position.set(0, baseStarY, 0);

  const classic = THEME_PALETTES[SCENE_THEMES.CLASSIC];
  const champagne = THEME_PALETTES[SCENE_THEMES.CHAMPAGNE];
  const aurora = THEME_PALETTES[SCENE_THEMES.AURORA];

  const starShape = createFivePointStarShape(0.32, 0.145);
  const starGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.025,
    bevelSegments: 3,
  });
  starGeo.center();

  const starMat = new THREE.MeshStandardMaterial({
    color: classic.starColor,
    emissive: classic.starEmissive,
    emissiveIntensity: 0.65,
    roughness: 0.24,
    metalness: 0.32,
  });

  const starMesh = new THREE.Mesh(starGeo, starMat);
  group.add(starMesh);

  // 中性暖白放射光暈貼圖（透過 SpriteMaterial.color 平滑切換三種主題色澤）
  const glowTex = createRadialGlowTexture([
    [0.0, 'rgba(255, 255, 255, 0.96)'],
    [0.26, 'rgba(255, 255, 255, 0.58)'],
    [0.58, 'rgba(255, 255, 255, 0.22)'],
    [1.0, 'rgba(255, 255, 255, 0.0)'],
  ]);
  const glowMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: classic.starGlowTint,
    transparent: true,
    depthWrite: false,
    opacity: 0.92,
  });
  const glowSprite = new THREE.Sprite(glowMat);
  glowSprite.scale.set(1.55, 1.55, 1);
  glowSprite.renderOrder = 3;
  group.add(glowSprite);

  const flareTex = createStarFlareTexture();
  const flareMat = new THREE.SpriteMaterial({
    map: flareTex,
    color: classic.starGlowTint,
    transparent: true,
    depthWrite: false,
    opacity: 0.78,
  });
  const flareSprite = new THREE.Sprite(flareMat);
  flareSprite.scale.set(1.35, 1.35, 1);
  flareSprite.renderOrder = 4;
  group.add(flareSprite);

  // 環繞星星的光塵粒子
  const sparkleCount = profile.starSparkles;
  const sparklePositions = new Float32Array(sparkleCount * 3);
  const sparkleAngles = new Float32Array(sparkleCount);
  const sparkleRadii = new Float32Array(sparkleCount);
  const sparkleHeights = new Float32Array(sparkleCount);

  for (let i = 0; i < sparkleCount; i++) {
    const a = (i / sparkleCount) * Math.PI * 2 + Math.random() * 0.4;
    const r = 0.36 + Math.random() * 0.34;
    const h = (Math.random() - 0.5) * 0.42;
    sparkleAngles[i] = a;
    sparkleRadii[i] = r;
    sparkleHeights[i] = h;
    sparklePositions[i * 3] = Math.cos(a) * r;
    sparklePositions[i * 3 + 1] = h;
    sparklePositions[i * 3 + 2] = Math.sin(a) * r;
  }

  const sparkleGeo = new THREE.BufferGeometry();
  sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePositions, 3));

  const sparkleMat = new THREE.PointsMaterial({
    map: glowTex,
    color: classic.starGlowTint,
    size: 0.14,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });

  const sparklePoints = new THREE.Points(sparkleGeo, sparkleMat);
  sparklePoints.renderOrder = 4;
  group.add(sparklePoints);

  const cBase = [new THREE.Color(classic.starColor), new THREE.Color(champagne.starColor), new THREE.Color(aurora.starColor)];
  const cEmissive = [new THREE.Color(classic.starEmissive), new THREE.Color(champagne.starEmissive), new THREE.Color(aurora.starEmissive)];
  const cGlow = [new THREE.Color(classic.starGlowTint), new THREE.Color(champagne.starGlowTint), new THREE.Color(aurora.starGlowTint)];

  function blendTriple(colors, w, target) {
    target.setRGB(
      colors[0].r * w.x + colors[1].r * w.y + colors[2].r * w.z,
      colors[0].g * w.x + colors[1].g * w.y + colors[2].g * w.z,
      colors[0].b * w.x + colors[1].b * w.y + colors[2].b * w.z
    );
  }

  return {
    group,
    update(state) {
      const { elapsedTime, lightIntensity, scatter, themeWeights, reducedMotion } = state;
      const motion = reducedMotion ? 0.18 : 1;
      const pulse = 1 + 0.08 * Math.sin(elapsedTime * 2.5) * motion;

      // 三主題色澤平滑插值
      blendTriple(cBase, themeWeights, starMat.color);
      blendTriple(cEmissive, themeWeights, starMat.emissive);
      blendTriple(cGlow, themeWeights, glowMat.color);
      flareMat.color.copy(glowMat.color);
      sparkleMat.color.copy(glowMat.color);

      // 星河模式時輕柔化為中心北極星位置，聚攏時平順回到樹頂
      const targetY = baseStarY * (1 - scatter) + 2.42 * scatter;
      starMesh.rotation.y = elapsedTime * 0.72 * motion;
      group.position.y = targetY + Math.sin(elapsedTime * 1.9) * 0.032 * motion;
      const starScale = 1 + scatter * 0.12;
      starMesh.scale.setScalar(starScale);

      // 點燈亮度平滑調整發光強度與光暈大小
      const glowScale = (0.78 + 0.85 * lightIntensity) * pulse * (1 + scatter * 0.16);
      glowSprite.scale.set(glowScale, glowScale, 1);
      glowMat.opacity = 0.18 + 0.78 * lightIntensity;

      const flareScale = (0.65 + 0.78 * lightIntensity) * pulse;
      flareSprite.scale.set(flareScale, flareScale, 1);
      flareMat.opacity = 0.08 + 0.74 * lightIntensity;
      flareMat.rotation = elapsedTime * 0.25 * motion;

      starMat.emissiveIntensity =
        (0.14 + 0.62 * lightIntensity) + 0.18 * lightIntensity * Math.sin(elapsedTime * 3.0) * motion;
      sparkleMat.opacity = 0.16 + 0.72 * lightIntensity;

      const posAttr = sparkleGeo.attributes.position;
      const orbitSpread = 1 + scatter * 0.65;
      for (let i = 0; i < sparkleCount; i++) {
        const a = sparkleAngles[i] + elapsedTime * 0.52 * motion;
        const r =
          (sparkleRadii[i] * orbitSpread) + Math.sin(elapsedTime * 2 + i) * 0.03 * motion;
        posAttr.setXYZ(
          i,
          Math.cos(a) * r,
          sparkleHeights[i] * orbitSpread + Math.cos(elapsedTime * 1.6 + i) * 0.035 * motion,
          Math.sin(a) * r
        );
      }
      posAttr.needsUpdate = true;
    },
    dispose() {
      starGeo.dispose();
      starMat.dispose();
      glowTex.dispose();
      glowMat.dispose();
      flareTex.dispose();
      flareMat.dispose();
      sparkleGeo.dispose();
      sparkleMat.dispose();
    },
  };
}
