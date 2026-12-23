/**
 * 立體粒子綠色聖誕樹（分層松針輪廓 + 星河平滑散開／聚攏 + 三種主題平滑漸變）
 * 顏色與星河形態變化皆於 GPU Shader 內平滑插值，兼顧手機 60fps 效能。
 */

import * as THREE from 'three';
import { SCENE_THEMES, THEME_PALETTES, TREE_CONFIG } from '../config.js';
import { createContactShadowTexture } from './textures.js';

/**
 * 計算高度比例 t ∈ [0, 1] 與角度 angle 處的聖誕樹外廓半徑。
 */
export function getTreeSurfaceRadius(t, angle = 0) {
  const clampedT = Math.min(Math.max(t, 0), 1);
  const { baseRadius, topRadius, tiers } = TREE_CONFIG;

  const coneRadius =
    topRadius + (baseRadius - topRadius) * Math.pow(1 - clampedT, 0.88);

  const tierCycle = (clampedT * tiers) % 1;
  const tierFlare = 0.84 + 0.25 * Math.pow(1 - tierCycle, 1.35);

  const boughCount = Math.max(5, Math.round(9 - clampedT * 4));
  const lobeRipple = 1 + 0.075 * Math.cos(angle * boughCount + clampedT * 7.5);

  return coneRadius * tierFlare * lobeRipple;
}

const TREE_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aGalaxyPos;
  attribute vec3 aColorClassic;
  attribute vec3 aColorChampagne;
  attribute vec3 aColorAurora;
  attribute float aSize;
  attribute float aPhase;
  attribute float aSparkle;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uReducedMotion;
  uniform float uScatter;       // 0.0 = 聚攏聖誕樹, 1.0 = 星河散開
  uniform float uLightBoost;    // 0.0 ~ 1.0 點燈亮度連動微光
  uniform vec3 uThemeWeights;   // (classic, champagne, aurora)

  varying vec3 vColor;
  varying float vTwinkle;
  varying float vSparkle;
  varying float vScatter;

  void main() {
    // 使用平滑 S 曲線與溫和旋轉軌跡，避免直線呆板或突然跳動
    float s = smoothstep(0.0, 1.0, uScatter);
    float motion = 1.0 - uReducedMotion * 0.78;

    vec3 pos = mix(position, aGalaxyPos, s);

    // 轉換途中的螺旋漩渦弧度（減少動態偏好時大幅降低振幅）
    float swirlAngle = sin(s * 3.14159265) * (0.95 + aPhase * 0.25) * motion;
    float c = cos(swirlAngle);
    float sn = sin(swirlAngle);
    vec2 spunXZ = vec2(pos.x * c - pos.z * sn, pos.x * sn + pos.z * c);
    pos.x = spunXZ.x;
    pos.z = spunXZ.y;

    // 樹形微風律動與星河緩慢星塵飄移
    float driftAmp = mix(0.014, 0.075, s) * motion;
    pos.x += sin(uTime * 1.15 + aPhase + pos.y * 1.2) * driftAmp;
    pos.y += cos(uTime * 0.92 + aPhase * 1.4) * driftAmp * 0.85;
    pos.z += cos(uTime * 1.05 + aPhase + pos.x * 1.3) * driftAmp;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // 三種主題色平滑混色
    vec3 themeColor =
      aColorClassic * uThemeWeights.x +
      aColorChampagne * uThemeWeights.y +
      aColorAurora * uThemeWeights.z;

    // 星河狀態下略微增添星光亮澤
    vec3 starTint = mix(vec3(1.0, 0.99, 0.95), vec3(0.85, 0.96, 1.0), uThemeWeights.z);
    vColor = mix(themeColor, mix(themeColor, starTint, 0.24 + aSparkle * 0.22), s);

    float twinkle = 0.86 + 0.14 * sin(uTime * (2.1 + s * 1.2) + aPhase * 2.5);
    vTwinkle = mix(1.0, twinkle, motion) * (0.93 + 0.1 * uLightBoost);
    vSparkle = aSparkle;
    vScatter = s;

    float sizeScale =
      (1.0 + 0.11 * sin(uTime * 1.7 + aPhase) * motion) *
      mix(1.0, 1.14, s);

    gl_PointSize = aSize * sizeScale * uPixelRatio * (185.0 / max(1.0, -mvPosition.z));
  }
`;

const TREE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;
  varying float vSparkle;
  varying float vScatter;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    float edgeSoftness = mix(0.12, 0.04, vScatter);
    float core = smoothstep(0.5, edgeSoftness, dist);
    float highlight = smoothstep(0.32, 0.0, length(uv + vec2(0.07, 0.07))) * (0.24 + vScatter * 0.22);

    vec3 finalColor = vColor * vTwinkle + vec3(highlight * (0.55 + vSparkle * 0.6));
    float alpha = core * mix(0.92, 0.96, vSparkle);

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

function pickThemeColor(palette, index, role, t, jitterHue, jitterLight, outColor) {
  const list =
    role === 0
      ? palette.treeCore
      : role === 1
        ? palette.treeFoliage
        : palette.treeFrost;

  outColor.set(list[index % list.length]);
  if (role === 0) {
    outColor.offsetHSL(jitterHue * 0.7, 0, jitterLight * 0.6);
  } else if (role === 1) {
    outColor.offsetHSL(jitterHue, jitterHue * 0.8, t * 0.045 + jitterLight);
  }
}

export function createChristmasTree(profile) {
  const group = new THREE.Group();
  group.name = 'ChristmasTreeGroup';

  const count = profile.treeParticles;
  const positions = new Float32Array(count * 3);
  const galaxyPositions = new Float32Array(count * 3);
  const colorsClassic = new Float32Array(count * 3);
  const colorsChampagne = new Float32Array(count * 3);
  const colorsAurora = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const sparkles = new Float32Array(count);

  const { baseY, height } = TREE_CONFIG;
  const coreThreshold = Math.floor(count * 0.3);
  const snowThreshold = Math.floor(count * 0.88);
  const tempColor = new THREE.Color();

  const classicPalette = THEME_PALETTES[SCENE_THEMES.CLASSIC];
  const champagnePalette = THEME_PALETTES[SCENE_THEMES.CHAMPAGNE];
  const auroraPalette = THEME_PALETTES[SCENE_THEMES.AURORA];

  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const t = 1 - Math.sqrt(1 - u * 0.985);
    const angle = Math.random() * Math.PI * 2;
    const surfaceRadius = getTreeSurfaceRadius(t, angle);

    let role = 1;
    let radiusFactor;
    let size;
    let sparkle = 0;

    if (i < coreThreshold) {
      role = 0;
      radiusFactor = 0.25 + Math.random() * 0.62;
      size = 0.56 + Math.random() * 0.4;
    } else if (i < snowThreshold) {
      role = 1;
      radiusFactor = 0.84 + Math.random() * 0.19;
      size = 0.44 + Math.random() * 0.35;
    } else {
      role = 2;
      radiusFactor = 0.94 + Math.random() * 0.1;
      size = 0.31 + Math.random() * 0.28;
      sparkle = 1;
    }

    const r = surfaceRadius * radiusFactor;
    const y = baseY + t * height + (Math.random() - 0.5) * 0.05;
    positions[i * 3] = Math.cos(angle) * r;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(angle) * r;

    // 預先計算星河目標座標：優雅的三旋臂立體星帶（微傾斜展開於視窗中央）
    const armIndex = i % 3;
    const armProgress = Math.pow(Math.random(), 0.72);
    const spiralRadius = 0.75 + armProgress * 3.15;
    const spiralAngle =
      (armIndex * Math.PI * 2) / 3 +
      armProgress * 4.4 +
      (Math.random() - 0.5) * 0.72;

    const gx = Math.cos(spiralAngle) * spiralRadius;
    const gz = Math.sin(spiralAngle) * spiralRadius;
    // 讓星盤微微斜傾，從正面看宛如橫貫夜空的流光星河
    const tiltY = gx * 0.34 - gz * 0.14;
    const verticalSpread = (Math.random() - 0.5) * (1.25 - armProgress * 0.45);
    const gy = 2.38 + tiltY + verticalSpread;

    galaxyPositions[i * 3] = gx;
    galaxyPositions[i * 3 + 1] = gy;
    galaxyPositions[i * 3 + 2] = gz;

    const jitterHue = (Math.random() - 0.5) * 0.022;
    const jitterLight = (Math.random() - 0.5) * 0.045;

    pickThemeColor(classicPalette, i, role, t, jitterHue, jitterLight, tempColor);
    colorsClassic[i * 3] = tempColor.r;
    colorsClassic[i * 3 + 1] = tempColor.g;
    colorsClassic[i * 3 + 2] = tempColor.b;

    pickThemeColor(champagnePalette, i, role, t, jitterHue, jitterLight, tempColor);
    colorsChampagne[i * 3] = tempColor.r;
    colorsChampagne[i * 3 + 1] = tempColor.g;
    colorsChampagne[i * 3 + 2] = tempColor.b;

    pickThemeColor(auroraPalette, i, role, t, jitterHue, jitterLight, tempColor);
    colorsAurora[i * 3] = tempColor.r;
    colorsAurora[i * 3 + 1] = tempColor.g;
    colorsAurora[i * 3 + 2] = tempColor.b;

    sizes[i] = size;
    phases[i] = Math.random() * Math.PI * 2;
    sparkles[i] = sparkle;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aGalaxyPos', new THREE.BufferAttribute(galaxyPositions, 3));
  geometry.setAttribute('aColorClassic', new THREE.BufferAttribute(colorsClassic, 3));
  geometry.setAttribute('aColorChampagne', new THREE.BufferAttribute(colorsChampagne, 3));
  geometry.setAttribute('aColorAurora', new THREE.BufferAttribute(colorsAurora, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aSparkle', new THREE.BufferAttribute(sparkles, 1));

  const material = new THREE.ShaderMaterial({
    vertexShader: TREE_VERTEX_SHADER,
    fragmentShader: TREE_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, profile.maxPixelRatio) },
      uReducedMotion: { value: profile.reducedMotion ? 1.0 : 0.0 },
      uScatter: { value: 0.0 },
      uLightBoost: { value: 1.0 },
      uThemeWeights: { value: new THREE.Vector3(1, 0, 0) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const treePoints = new THREE.Points(geometry, material);
  treePoints.renderOrder = 2;
  group.add(treePoints);

  // 溫潤木質樹幹（星河散開時平順淡出隱藏，聚攏時平順現身）
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.23, 0.72, 16);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x6f4b32,
    roughness: 0.88,
    metalness: 0.02,
    transparent: true,
    opacity: 1,
  });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 0.28;
  group.add(trunk);

  // 雪地底座（顏色隨三種主題平順過渡，星河模式時淡化融入夜空）
  const snowMoundGeo = new THREE.SphereGeometry(2.05, 36, 16, 0, Math.PI * 2, 0, Math.PI * 0.42);
  snowMoundGeo.scale(1, 0.22, 1);
  const snowMoundMat = new THREE.MeshStandardMaterial({
    color: classicPalette.snowMound,
    roughness: 0.74,
    metalness: 0.04,
    transparent: true,
    opacity: 1,
  });
  const snowMound = new THREE.Mesh(snowMoundGeo, snowMoundMat);
  snowMound.position.y = -0.34;
  group.add(snowMound);

  // 柔和地面接觸陰影
  const shadowTex = createContactShadowTexture();
  const shadowGeo = new THREE.PlaneGeometry(4.9, 4.9);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.85,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -0.05;
  group.add(shadowPlane);

  const moundClassic = new THREE.Color(classicPalette.snowMound);
  const moundChampagne = new THREE.Color(champagnePalette.snowMound);
  const moundAurora = new THREE.Color(auroraPalette.snowMound);
  const blendedMoundColor = new THREE.Color();

  return {
    group,
    update(state) {
      const {
        elapsedTime,
        pixelRatio,
        scatter,
        lightIntensity,
        themeWeights,
        reducedMotion,
      } = state;

      material.uniforms.uTime.value = elapsedTime;
      material.uniforms.uPixelRatio.value = pixelRatio;
      material.uniforms.uScatter.value = scatter;
      material.uniforms.uLightBoost.value = lightIntensity;
      material.uniforms.uThemeWeights.value.copy(themeWeights);
      material.uniforms.uReducedMotion.value = reducedMotion ? 1.0 : 0.0;

      // 樹幹與底座隨星河散開平滑柔和淡出／微縮
      const solidVisibility = Math.max(0, 1 - scatter * 1.15);
      trunkMat.opacity = solidVisibility;
      trunk.visible = solidVisibility > 0.01;
      trunk.scale.setScalar(0.7 + 0.3 * solidVisibility);

      const moundOpacity = 1 - scatter * 0.68;
      snowMoundMat.opacity = moundOpacity;
      shadowMat.opacity = (0.85 - themeWeights.z * 0.35) * (1 - scatter * 0.72);

      // 雪丘顏色三主題平滑插值
      blendedMoundColor.setRGB(
        moundClassic.r * themeWeights.x +
          moundChampagne.r * themeWeights.y +
          moundAurora.r * themeWeights.z,
        moundClassic.g * themeWeights.x +
          moundChampagne.g * themeWeights.y +
          moundAurora.g * themeWeights.z,
        moundClassic.b * themeWeights.x +
          moundChampagne.b * themeWeights.y +
          moundAurora.b * themeWeights.z
      );
      snowMoundMat.color.copy(blendedMoundColor);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      trunkGeo.dispose();
      trunkMat.dispose();
      snowMoundGeo.dispose();
      snowMoundMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
    },
  };
}
