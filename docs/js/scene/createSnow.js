/**
 * 3D 空間飄雪粒子（支援開關平順淡入淡出、三主題色調微調與 prefers-reduced-motion 降速）
 */

import * as THREE from 'three';
import { SCENE_THEMES, THEME_PALETTES } from '../config.js';
import { createSnowflakeTexture } from './textures.js';

export function createAmbientSnow(profile) {
  const count = profile.snowParticles;
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);

  const spreadX = 8.4;
  const spreadZ = 7.4;
  const minY = -0.6;
  const maxY = 5.8;

  const colors = new Float32Array(count * 3);
  const rainbowPalette = [
    new THREE.Color('#4285F4'),
    new THREE.Color('#EA4335'),
    new THREE.Color('#FBBC05'),
    new THREE.Color('#34A853'),
    new THREE.Color('#FF8FAB'),
    new THREE.Color('#A78BFA'),
  ];
  const particleRainbow = [];

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spreadX;
    positions[i * 3 + 1] = minY + Math.random() * (maxY - minY);
    positions[i * 3 + 2] = (Math.random() - 0.5) * spreadZ;
    speeds[i] = 0.22 + Math.random() * 0.3;
    phases[i] = Math.random() * Math.PI * 2;
    colors[i * 3] = 1;
    colors[i * 3 + 1] = 1;
    colors[i * 3 + 2] = 1;
    particleRainbow.push(rainbowPalette[i % rainbowPalette.length]);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const snowTexture = createSnowflakeTexture();
  const material = new THREE.PointsMaterial({
    map: snowTexture,
    color: THEME_PALETTES[SCENE_THEMES.CLASSIC].snowTint,
    size: profile.isMobile ? 0.18 : 0.16,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    vertexColors: true,
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'AmbientSnowPoints';
  points.renderOrder = 1;

  const tintClassic = new THREE.Color(THEME_PALETTES[SCENE_THEMES.CLASSIC].snowTint);
  const tintChampagne = new THREE.Color(THEME_PALETTES[SCENE_THEMES.CHAMPAGNE].snowTint);
  const tintAurora = new THREE.Color(THEME_PALETTES[SCENE_THEMES.AURORA].snowTint);
  let lastRainbowMix = -1;

  return {
    points,
    update(delta, state) {
      const {
        elapsedTime,
        snowOpacity,
        snowIntensity = 1.0,
        snowWind = 0.0,
        rainbowSnowMix = 0.0,
        themeWeights,
        reducedMotion,
      } = state;

      // 平滑淡入／淡出飄雪，完全隱藏時暫停運算節省手機效能
      const intensityScale = Math.max(0.3, Math.min(1.9, snowIntensity + rainbowSnowMix * 0.35));
      const targetOp = Math.min(1, Math.max(snowOpacity, rainbowSnowMix * 0.96) * (0.76 + themeWeights.z * 0.14) * (0.65 + intensityScale * 0.35));
      material.opacity = targetOp;
      material.size = (profile.isMobile ? 0.18 : 0.16) * (0.85 + intensityScale * 0.22 + rainbowSnowMix * 0.16);
      points.visible = targetOp > 0.008;
      if (!points.visible) return;

      if (rainbowSnowMix > 0.02) {
        material.color.setRGB(
          (tintClassic.r * themeWeights.x + tintChampagne.r * themeWeights.y + tintAurora.r * themeWeights.z) * (1 - rainbowSnowMix) + rainbowSnowMix,
          (tintClassic.g * themeWeights.x + tintChampagne.g * themeWeights.y + tintAurora.g * themeWeights.z) * (1 - rainbowSnowMix) + rainbowSnowMix,
          (tintClassic.b * themeWeights.x + tintChampagne.b * themeWeights.y + tintAurora.b * themeWeights.z) * (1 - rainbowSnowMix) + rainbowSnowMix
        );
      } else {
        material.color.setRGB(
          tintClassic.r * themeWeights.x + tintChampagne.r * themeWeights.y + tintAurora.r * themeWeights.z,
          tintClassic.g * themeWeights.x + tintChampagne.g * themeWeights.y + tintAurora.g * themeWeights.z,
          tintClassic.b * themeWeights.x + tintChampagne.b * themeWeights.y + tintAurora.b * themeWeights.z
        );
      }

      if (Math.abs(rainbowSnowMix - lastRainbowMix) > 0.01) {
        lastRainbowMix = rainbowSnowMix;
        const colAttr = geometry.attributes.color;
        for (let i = 0; i < count; i++) {
          const rc = particleRainbow[i];
          colAttr.setXYZ(
            i,
            1 + (rc.r - 1) * rainbowSnowMix,
            1 + (rc.g - 1) * rainbowSnowMix,
            1 + (rc.b - 1) * rainbowSnowMix
          );
        }
        colAttr.needsUpdate = true;
      }

      // 支援 prefers-reduced-motion：降低飄雪速度與左右擺幅
      const speedFactor = (reducedMotion ? 0.28 : 1.0) * (0.7 + intensityScale * 0.55);
      const swayFactor = reducedMotion ? 0.04 : 0.15;
      const windSpeed = snowWind * (reducedMotion ? 0.8 : 2.8);
      const halfX = spreadX / 2;

      const posAttr = geometry.attributes.position;
      for (let i = 0; i < count; i++) {
        let x = posAttr.getX(i);
        let y = posAttr.getY(i);
        const z = posAttr.getZ(i);

        y -= speeds[i] * speedFactor * delta;
        x += (Math.sin(elapsedTime * 0.72 + phases[i]) * swayFactor + windSpeed) * delta;

        if (x > halfX) x = -halfX;
        else if (x < -halfX) x = halfX;

        if (y < minY) {
          y = maxY;
          x = (Math.random() - 0.5) * spreadX;
        }

        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      snowTexture.dispose();
    },
  };
}
