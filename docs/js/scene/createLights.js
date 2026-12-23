/**
 * 四色螺旋聖誕燈串（支援亮度平滑切換、三種主題配色漸變與星河模式浮動星光球）
 */

import * as THREE from 'three';
import { LIGHT_MODES, SCENE_THEMES, THEME_PALETTES, TREE_CONFIG } from '../config.js';
import { getTreeSurfaceRadius } from './createTree.js';

const HALO_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aGalaxyPos;
  attribute vec3 aColorClassic;
  attribute vec3 aColorChampagne;
  attribute vec3 aColorAurora;
  attribute float aPhase;
  attribute float aOrder;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uMode;          // 0: wave, 1: breathe, 2: sparkle
  uniform float uBrightness;    // 0.18 ~ 1.0 點燈亮度
  uniform float uScatter;       // 0.0 ~ 1.0 星河散開比例
  uniform float uReducedMotion;
  uniform vec3 uThemeWeights;

  varying vec3 vColor;
  varying float vIntensity;
  varying float vBrightness;

  void main() {
    float s = smoothstep(0.0, 1.0, uScatter);
    float motion = 1.0 - uReducedMotion * 0.8;
    vec3 pos = mix(position, aGalaxyPos, s);

    // 同步星河漩渦微弧度
    float swirl = sin(s * 3.14159265) * 0.85 * motion;
    float c = cos(swirl);
    float sn = sin(swirl);
    pos.xz = vec2(pos.x * c - pos.z * sn, pos.x * sn + pos.z * c);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float pulse = 0.82;
    if (uMode < 0.5) {
      pulse = 0.55 + 0.45 * sin(uTime * 3.1 - aOrder * 10.5);
    } else if (uMode < 1.5) {
      pulse = 0.62 + 0.38 * sin(uTime * 1.7 + aPhase * 0.35);
    } else {
      float sp = sin(uTime * 4.8 + aPhase * 6.2831);
      pulse = 0.42 + 0.58 * pow(max(0.0, sp * 0.5 + 0.5), 2.2);
    }

    vIntensity = mix(0.85, pulse, motion);
    vBrightness = uBrightness;
    vColor =
      aColorClassic * uThemeWeights.x +
      aColorChampagne * uThemeWeights.y +
      aColorAurora * uThemeWeights.z;

    float haloSize = mix(0.62, mix(1.12, 1.62, vIntensity), uBrightness) * (1.0 + s * 0.16);
    gl_PointSize = haloSize * uPixelRatio * (195.0 / max(1.0, -mvPosition.z));
  }
`;

const HALO_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vIntensity;
  varying float vBrightness;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    float glow = pow(1.0 - dist * 2.0, 2.05);
    vec3 col = mix(vColor, vec3(1.0), smoothstep(0.28, 0.0, dist) * (0.2 + 0.35 * vBrightness));
    float alpha = glow * (0.14 + 0.72 * vBrightness * (0.55 + 0.45 * vIntensity));
    gl_FragColor = vec4(col, alpha);
  }
`;

export function createSpiralLights(profile) {
  const group = new THREE.Group();
  group.name = 'SpiralLightsGroup';

  const classic = THEME_PALETTES[SCENE_THEMES.CLASSIC];
  const champagne = THEME_PALETTES[SCENE_THEMES.CHAMPAGNE];
  const aurora = THEME_PALETTES[SCENE_THEMES.AURORA];

  const turns = 5.4;
  const { baseY, height } = TREE_CONFIG;
  const curveSamples = 140;
  const curvePoints = [];

  for (let i = 0; i <= curveSamples; i++) {
    const u = i / curveSamples;
    const t = 0.045 + u * 0.905;
    const angle = u * Math.PI * 2 * turns;
    const r = getTreeSurfaceRadius(t, angle) + 0.075;
    const y = baseY + t * height;
    curvePoints.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }

  const spiralCurve = new THREE.CatmullRomCurve3(curvePoints);

  const wireGeo = new THREE.TubeGeometry(spiralCurve, 160, 0.012, 6, false);
  const wireMat = new THREE.MeshStandardMaterial({
    color: classic.wireColor,
    roughness: 0.65,
    metalness: 0.25,
    transparent: true,
    opacity: 0.55,
  });
  const wireMesh = new THREE.Mesh(wireGeo, wireMat);
  group.add(wireMesh);

  const bulbCount = profile.bulbCount;
  const bulbGeo = new THREE.SphereGeometry(0.056, 12, 12);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.08,
    emissive: 0x2a2a2a,
    emissiveIntensity: 0.35,
  });
  const bulbMesh = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbCount);

  const treeBulbPos = [];
  const galaxyBulbPos = [];
  const haloPositions = new Float32Array(bulbCount * 3);
  const haloGalaxyPositions = new Float32Array(bulbCount * 3);
  const colorsClassic = new Float32Array(bulbCount * 3);
  const colorsChampagne = new Float32Array(bulbCount * 3);
  const colorsAurora = new Float32Array(bulbCount * 3);
  const haloPhases = new Float32Array(bulbCount);
  const haloOrders = new Float32Array(bulbCount);

  const dummy = new THREE.Object3D();
  const classicColObjs = classic.bulbs.map((hex) => new THREE.Color(hex));
  const champagneColObjs = champagne.bulbs.map((hex) => new THREE.Color(hex));
  const auroraColObjs = aurora.bulbs.map((hex) => new THREE.Color(hex));

  for (let i = 0; i < bulbCount; i++) {
    const u = (i + 0.5) / bulbCount;
    const pt = spiralCurve.getPointAt(u);
    const outDir = new THREE.Vector3(pt.x, 0, pt.z).normalize();
    const bulbPos = pt.clone().addScaledVector(outDir, 0.032);
    treeBulbPos.push(bulbPos);

    // 星河散開後的彩光星珠位置
    const gAngle = u * Math.PI * 6 + (i % 3) * 0.7;
    const gRadius = 1.25 + u * 2.55;
    const gx = Math.cos(gAngle) * gRadius;
    const gz = Math.sin(gAngle) * gRadius;
    const gy = 2.38 + gx * 0.34 - gz * 0.14 + Math.sin(i * 1.9) * 0.55;
    const gVec = new THREE.Vector3(gx, gy, gz);
    galaxyBulbPos.push(gVec);

    dummy.position.copy(bulbPos);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bulbMesh.setMatrixAt(i, dummy.matrix);

    const slot = i % 4;
    const c1 = classicColObjs[slot];
    const c2 = champagneColObjs[slot];
    const c3 = auroraColObjs[slot];
    bulbMesh.setColorAt(i, c1);

    haloPositions[i * 3] = bulbPos.x;
    haloPositions[i * 3 + 1] = bulbPos.y;
    haloPositions[i * 3 + 2] = bulbPos.z;

    haloGalaxyPositions[i * 3] = gVec.x;
    haloGalaxyPositions[i * 3 + 1] = gVec.y;
    haloGalaxyPositions[i * 3 + 2] = gVec.z;

    colorsClassic[i * 3] = c1.r;
    colorsClassic[i * 3 + 1] = c1.g;
    colorsClassic[i * 3 + 2] = c1.b;

    colorsChampagne[i * 3] = c2.r;
    colorsChampagne[i * 3 + 1] = c2.g;
    colorsChampagne[i * 3 + 2] = c2.b;

    colorsAurora[i * 3] = c3.r;
    colorsAurora[i * 3 + 1] = c3.g;
    colorsAurora[i * 3 + 2] = c3.b;

    haloPhases[i] = Math.random();
    haloOrders[i] = u;
  }

  bulbMesh.instanceMatrix.needsUpdate = true;
  if (bulbMesh.instanceColor) bulbMesh.instanceColor.needsUpdate = true;
  group.add(bulbMesh);

  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPositions, 3));
  haloGeo.setAttribute('aGalaxyPos', new THREE.BufferAttribute(haloGalaxyPositions, 3));
  haloGeo.setAttribute('aColorClassic', new THREE.BufferAttribute(colorsClassic, 3));
  haloGeo.setAttribute('aColorChampagne', new THREE.BufferAttribute(colorsChampagne, 3));
  haloGeo.setAttribute('aColorAurora', new THREE.BufferAttribute(colorsAurora, 3));
  haloGeo.setAttribute('aPhase', new THREE.BufferAttribute(haloPhases, 1));
  haloGeo.setAttribute('aOrder', new THREE.BufferAttribute(haloOrders, 1));

  const haloMat = new THREE.ShaderMaterial({
    vertexShader: HALO_VERTEX_SHADER,
    fragmentShader: HALO_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, profile.maxPixelRatio) },
      uMode: { value: 0 },
      uBrightness: { value: 1.0 },
      uScatter: { value: 0.0 },
      uReducedMotion: { value: profile.reducedMotion ? 1.0 : 0.0 },
      uThemeWeights: { value: new THREE.Vector3(1, 0, 0) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const haloPoints = new THREE.Points(haloGeo, haloMat);
  haloPoints.renderOrder = 3;
  group.add(haloPoints);

  let currentMode = LIGHT_MODES.WAVE;
  const whiteColor = new THREE.Color(0xffffff);
  const dimTint = new THREE.Color(0x4b5c73);
  const blendedSlotColors = [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()];
  const workingColor = new THREE.Color();
  const interpPos = new THREE.Vector3();

  const wireColors = [
    new THREE.Color(classic.wireColor),
    new THREE.Color(champagne.wireColor),
    new THREE.Color(aurora.wireColor),
  ];

  function getModeNumber(mode) {
    if (mode === LIGHT_MODES.BREATHE) return 1;
    if (mode === LIGHT_MODES.SPARKLE) return 2;
    return 0;
  }

  return {
    group,
    setMode(mode) {
      currentMode = mode;
      haloMat.uniforms.uMode.value = getModeNumber(mode);
    },
    update(state) {
      const {
        elapsedTime,
        pixelRatio,
        lightIntensity,
        scatter,
        themeWeights,
        reducedMotion,
      } = state;

      haloMat.uniforms.uTime.value = elapsedTime;
      haloMat.uniforms.uPixelRatio.value = pixelRatio;
      haloMat.uniforms.uBrightness.value = lightIntensity;
      haloMat.uniforms.uScatter.value = scatter;
      haloMat.uniforms.uThemeWeights.value.copy(themeWeights);
      haloMat.uniforms.uReducedMotion.value = reducedMotion ? 1.0 : 0.0;

      // 燈線隨主題變色並在星河模式時平順隱沒
      wireMat.color.setRGB(
        wireColors[0].r * themeWeights.x + wireColors[1].r * themeWeights.y + wireColors[2].r * themeWeights.z,
        wireColors[0].g * themeWeights.x + wireColors[1].g * themeWeights.y + wireColors[2].g * themeWeights.z,
        wireColors[0].b * themeWeights.x + wireColors[1].b * themeWeights.y + wireColors[2].b * themeWeights.z
      );
      const wireOp = 0.55 * Math.max(0, 1 - scatter * 1.4);
      wireMat.opacity = wireOp;
      wireMesh.visible = wireOp > 0.01;

      bulbMat.emissiveIntensity = 0.06 + 0.45 * lightIntensity;

      // 預先混合 4 個燈泡色槽
      for (let sIdx = 0; sIdx < 4; sIdx++) {
        const c1 = classicColObjs[sIdx];
        const c2 = champagneColObjs[sIdx];
        const c3 = auroraColObjs[sIdx];
        blendedSlotColors[sIdx].setRGB(
          c1.r * themeWeights.x + c2.r * themeWeights.y + c3.r * themeWeights.z,
          c1.g * themeWeights.x + c2.g * themeWeights.y + c3.g * themeWeights.z,
          c1.b * themeWeights.x + c2.b * themeWeights.y + c3.b * themeWeights.z
        );
      }

      // 平滑 S 曲線與旋轉（與光暈 shader 完全一致）
      const s = scatter * scatter * (3 - 2 * scatter);
      const motion = reducedMotion ? 0.2 : 1;
      const swirl = Math.sin(s * Math.PI) * 0.85 * motion;
      const cosS = Math.cos(swirl);
      const sinS = Math.sin(swirl);

      for (let i = 0; i < bulbCount; i++) {
        interpPos.lerpVectors(treeBulbPos[i], galaxyBulbPos[i], s);
        const rx = interpPos.x * cosS - interpPos.z * sinS;
        const rz = interpPos.x * sinS + interpPos.z * cosS;

        dummy.position.set(rx, interpPos.y, rz);
        const bulbScale = 0.85 + 0.2 * lightIntensity - s * 0.14;
        dummy.scale.setScalar(bulbScale);
        dummy.updateMatrix();
        bulbMesh.setMatrixAt(i, dummy.matrix);

        let pulse = 0.5;
        if (!reducedMotion) {
          if (currentMode === LIGHT_MODES.WAVE) {
            pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 3.1 - haloOrders[i] * 10.5);
          } else if (currentMode === LIGHT_MODES.BREATHE) {
            pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 1.7 + haloPhases[i] * 0.35);
          } else {
            const sp = Math.sin(elapsedTime * 4.8 + haloPhases[i] * 6.2831);
            pulse = Math.pow(Math.max(0, sp * 0.5 + 0.5), 2.2);
          }
        }

        workingColor.copy(blendedSlotColors[i % 4]);
        // 亮度柔和時適度降低飽和感，亮燈時增添璀璨白光
        workingColor.lerp(dimTint, (1 - lightIntensity) * 0.45);
        workingColor.lerp(whiteColor, pulse * 0.3 * lightIntensity);
        bulbMesh.setColorAt(i, workingColor);
      }

      bulbMesh.instanceMatrix.needsUpdate = true;
      if (bulbMesh.instanceColor) bulbMesh.instanceColor.needsUpdate = true;
    },
    dispose() {
      wireGeo.dispose();
      wireMat.dispose();
      bulbGeo.dispose();
      bulbMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
    },
  };
}
