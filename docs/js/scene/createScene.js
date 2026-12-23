/**
 * Three.js 主場景組裝器
 * 整合下雪、點燈亮度、星河散開／聚攏、三種主題配色與重設功能，
 * 所有切換皆透過指數阻尼插值平順過渡，絕不突然跳動。
 */

import * as THREE from 'three';
import {
  INITIAL_SCENE_STATE,
  SCENE_THEMES,
  THEME_PALETTES,
  getPerformanceProfile,
} from '../config.js';
import { createChristmasTree } from './createTree.js';
import { createTreeTopStar } from './createStar.js';
import { createSpiralLights } from './createLights.js';
import { createGiftsUnderTree } from './createGifts.js';
import { createAmbientSnow } from './createSnow.js';
import { createOrnamentManager } from './createOrnaments.js';
import { createInteractiveEffects } from './createEffects.js';
import { createZodiacCrown } from './createZodiacCrown.js';
import { createAuroraRibbon } from './createAuroraRibbon.js';
import { createDragRotateController } from '../controls/dragRotate.js';

function getTargetThemeVector(theme) {
  if (theme === SCENE_THEMES.CHAMPAGNE) return new THREE.Vector3(0, 1, 0);
  if (theme === SCENE_THEMES.AURORA) return new THREE.Vector3(0, 0, 1);
  return new THREE.Vector3(1, 0, 0);
}

export function createGestureTreeScene(canvas, callbacks = {}) {
  const profile = getPerformanceProfile();
  let reducedMotion = profile.reducedMotion;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);

  // 三組主題燈光目標色，切換主題時平滑過渡
  const classicPal = THEME_PALETTES[SCENE_THEMES.CLASSIC];
  const champagnePal = THEME_PALETTES[SCENE_THEMES.CHAMPAGNE];
  const auroraPal = THEME_PALETTES[SCENE_THEMES.AURORA];

  const hemiLight = new THREE.HemisphereLight(classicPal.hemiSky, classicPal.hemiGround, 1.55);
  hemiLight.position.set(0, 8, 0);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(classicPal.keyLight, 1.4);
  keyLight.position.set(4.5, 7.2, 6.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(classicPal.rimLight, 0.75);
  rimLight.position.set(-5.2, 4.4, -4.6);
  scene.add(rimLight);

  const hemiSkyColors = [
    new THREE.Color(classicPal.hemiSky),
    new THREE.Color(champagnePal.hemiSky),
    new THREE.Color(auroraPal.hemiSky),
  ];
  const hemiGroundColors = [
    new THREE.Color(classicPal.hemiGround),
    new THREE.Color(champagnePal.hemiGround),
    new THREE.Color(auroraPal.hemiGround),
  ];
  const keyColors = [
    new THREE.Color(classicPal.keyLight),
    new THREE.Color(champagnePal.keyLight),
    new THREE.Color(auroraPal.keyLight),
  ];
  const rimColors = [
    new THREE.Color(classicPal.rimLight),
    new THREE.Color(champagnePal.rimLight),
    new THREE.Color(auroraPal.rimLight),
  ];

  function blendColorTriple(triple, w, outColor) {
    outColor.setRGB(
      triple[0].r * w.x + triple[1].r * w.y + triple[2].r * w.z,
      triple[0].g * w.x + triple[1].g * w.y + triple[2].g * w.z,
      triple[0].b * w.x + triple[1].b * w.y + triple[2].b * w.z
    );
  }

  const heroGroup = new THREE.Group();
  heroGroup.name = 'GestureTreeHero';
  scene.add(heroGroup);

  const tree = createChristmasTree(profile);
  const star = createTreeTopStar(profile);
  const lights = createSpiralLights(profile);
  const gifts = createGiftsUnderTree();
  const snow = createAmbientSnow(profile);
  const ornaments = createOrnamentManager();
  const effects = createInteractiveEffects();
  const zodiacCrown = createZodiacCrown();
  const auroraRibbon = createAuroraRibbon();

  // 隱形圓錐感應體：讓使用者點擊或觸控樹身任意位置都能精準掛上立體裝飾
  const treeHitGeo = new THREE.ConeGeometry(1.78, 3.92, 16);
  const treeHitMat = new THREE.MeshBasicMaterial({ visible: false });
  const treeHitProxy = new THREE.Mesh(treeHitGeo, treeHitMat);
  treeHitProxy.position.y = 0.44 + 3.92 / 2;
  treeHitProxy.name = 'TreeHitProxy';

  heroGroup.add(
    tree.group,
    star.group,
    lights.group,
    gifts.group,
    ornaments.group,
    zodiacCrown.group,
    treeHitProxy
  );
  scene.add(snow.points, effects.group, auroraRibbon.group);

  // 點擊／輕觸偵測（與左右拖曳區分：位移小於 7px 視為點擊）
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let downPos = null;
  let pendingOrnamentType = null;
  let ornamentClickHandler = null;

  function handleCanvasPointerDown(e) {
    if (e.target !== canvas) return;
    downPos = { x: e.clientX, y: e.clientY };
  }

  function handleCanvasPointerUp(e) {
    if (!downPos || e.target !== canvas) {
      downPos = null;
      return;
    }
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (dist > 7) return; // 是拖曳旋轉而非點擊

    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);

    // 0. 藏禮物模式：優先檢查是否點到樹上的某顆掛飾
    if (typeof ornamentClickHandler === 'function' && controlState.formation === 'tree') {
      const hitIdx = ornaments.hitTest(raycaster);
      if (hitIdx >= 0) {
        ornamentClickHandler(hitIdx);
        return;
      }
    }

    // 1. 若正在選擇裝飾且目前為樹形狀態，優先檢查是否點到樹身掛上裝飾
    if (pendingOrnamentType && controlState.formation === 'tree') {
      const treeHits = raycaster.intersectObject(treeHitProxy, false);
      if (treeHits.length > 0) {
        const localPoint = heroGroup.worldToLocal(treeHits[0].point.clone());
        const res = ornaments.addOrnament(pendingOrnamentType, localPoint);
        emitState();
        if (typeof callbacks.onOrnamentPlaced === 'function') {
          callbacks.onOrnamentPlaced(res);
        }
        return;
      }
    }

    // 2. 否則檢查是否點到樹下禮物盒
    const hits = raycaster.intersectObjects(gifts.group.children, true);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.giftIndex;
      if (typeof idx === 'number') {
        const origin = gifts.triggerBounce(idx);
        if (origin) effects.triggerConfetti(origin);
        if (typeof callbacks.onGiftOpen === 'function') callbacks.onGiftOpen(idx);
      }
    }
  }

  function handleCanvasDoubleClick(e) {
    if (e.target !== canvas) return;
    effects.triggerWishStar();
    if (typeof callbacks.onWishStar === 'function') callbacks.onWishStar();
  }

  canvas.addEventListener('pointerdown', handleCanvasPointerDown);
  canvas.addEventListener('pointerup', handleCanvasPointerUp);
  canvas.addEventListener('dblclick', handleCanvasDoubleClick);

  const dragControls = createDragRotateController(canvas, {
    reducedMotion,
    onFirstInteract: callbacks.onFirstInteract,
  });

  // 目標狀態與目前平順插值數值
  const controlState = {
    snowEnabled: INITIAL_SCENE_STATE.snowEnabled,
    lightsBright: INITIAL_SCENE_STATE.lightsBright,
    formation: INITIAL_SCENE_STATE.formation,
    theme: INITIAL_SCENE_STATE.theme,
    lightMode: INITIAL_SCENE_STATE.lightMode,
  };

  const smoothState = {
    snowOpacity: INITIAL_SCENE_STATE.snowEnabled ? 1.0 : 0.0,
    snowIntensity: 1.0,
    snowWind: 0.0,
    rainbowSnowMix: 0.0,
    lightIntensity: INITIAL_SCENE_STATE.lightsBright ? 1.0 : 0.22,
    proximityBoost: 0.0,
    scatter: INITIAL_SCENE_STATE.formation === 'galaxy' ? 1.0 : 0.0,
    themeWeights: getTargetThemeVector(INITIAL_SCENE_STATE.theme),
  };

  let gestureSnowActive = false;
  let targetSnowIntensity = 1.0;
  let targetSnowWind = 0.0;
  let rainbowSnowEnabled = false;
  let targetProximityBoost = 0.0;

  let targetThemeWeights = getTargetThemeVector(INITIAL_SCENE_STATE.theme);
  let currentPixelRatio = Math.min(window.devicePixelRatio || 1, profile.maxPixelRatio);

  // 動態監聽 prefers-reduced-motion 變更
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  function handleReducedMotionChange(event) {
    reducedMotion = event.matches;
    dragControls.setReducedMotion(reducedMotion);
  }
  reducedMotionQuery.addEventListener('change', handleReducedMotionChange);

  /**
   * 響應式相機構圖：在頂部標題與下方操作列之間為聖誕樹與禮物預留充裕呼吸空間
   */
  function updateViewportSize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / Math.max(1, height);

    currentPixelRatio = Math.min(window.devicePixelRatio || 1, profile.maxPixelRatio);
    renderer.setPixelRatio(currentPixelRatio);
    renderer.setSize(width, height, false);

    camera.aspect = aspect;

    if (aspect < 0.72) {
      // 直立手機版：完整置中於頂部標題列與底部操作列之間
      camera.fov = 44;
      camera.position.set(0, 2.38, 10.65);
      camera.lookAt(0, 2.26, 0);
    } else if (aspect < 1.05) {
      camera.fov = 42;
      camera.position.set(0, 2.52, 10.0);
      camera.lookAt(0, 2.42, 0);
    } else {
      // 桌機寬螢幕：讓樹頂星避開標題、樹下禮物避開下方操作列
      camera.fov = 39;
      camera.position.set(0, 2.58, 9.95);
      camera.lookAt(0, 2.42, 0);
    }

    camera.updateProjectionMatrix();
  }

  updateViewportSize();

  let resizeRafId = 0;
  function handleResize() {
    if (resizeRafId) cancelAnimationFrame(resizeRafId);
    resizeRafId = requestAnimationFrame(updateViewportSize);
  }
  window.addEventListener('resize', handleResize);

  const listeners = new Set();
  function emitState() {
    const snapshot = getState();
    for (const fn of listeners) fn(snapshot);
  }

  function getState() {
    return {
      ...controlState,
      autoRotate: dragControls.isAutoRotate(),
      reducedMotion,
    };
  }

  let animationFrameId = 0;
  let lastTimestamp = performance.now();
  let elapsedTime = 0;
  let isDisposed = false;

  function renderFrame(now) {
    if (isDisposed) return;
    animationFrameId = requestAnimationFrame(renderFrame);

    if (document.hidden) {
      lastTimestamp = now;
      return;
    }

    const delta = Math.min((now - lastTimestamp) / 1000, 0.05);
    lastTimestamp = now;
    elapsedTime += delta;

    // 依偏好動態設定平滑插值速度（全部皆平滑過渡，絕不突兀跳動）
    const scatterRate = reducedMotion ? 3.8 : 2.35;
    const generalRate = reducedMotion ? 5.2 : 4.2;
    const themeRate = reducedMotion ? 4.5 : 3.2;

    const kScatter = 1 - Math.exp(-scatterRate * delta);
    const kGeneral = 1 - Math.exp(-generalRate * delta);
    const kTheme = 1 - Math.exp(-themeRate * delta);

    const targetSnow = controlState.snowEnabled || gestureSnowActive || rainbowSnowEnabled ? 1.0 : 0.0;
    const goalIntensity = gestureSnowActive ? targetSnowIntensity : 1.0;
    const goalWind = gestureSnowActive ? targetSnowWind : 0.0;
    const targetRainbow = rainbowSnowEnabled ? 1.0 : 0.0;
    const targetLight = controlState.lightsBright ? 1.0 : 0.2;
    const targetScatter = controlState.formation === 'galaxy' ? 1.0 : 0.0;

    smoothState.snowOpacity += (targetSnow - smoothState.snowOpacity) * kGeneral;
    smoothState.snowIntensity += (goalIntensity - smoothState.snowIntensity) * kGeneral;
    smoothState.snowWind += (goalWind - smoothState.snowWind) * kGeneral;
    smoothState.rainbowSnowMix += (targetRainbow - smoothState.rainbowSnowMix) * kGeneral;
    smoothState.lightIntensity += (targetLight - smoothState.lightIntensity) * kGeneral;
    smoothState.proximityBoost += (targetProximityBoost - smoothState.proximityBoost) * kGeneral;
    smoothState.scatter += (targetScatter - smoothState.scatter) * kScatter;
    smoothState.themeWeights.lerp(targetThemeWeights, kTheme);

    // 柔和更新環境燈光與曝光度以配合三種主題配色
    const w = smoothState.themeWeights;
    blendColorTriple(hemiSkyColors, w, hemiLight.color);
    blendColorTriple(hemiGroundColors, w, hemiLight.groundColor);
    blendColorTriple(keyColors, w, keyLight.color);
    blendColorTriple(rimColors, w, rimLight.color);
    hemiLight.intensity = 1.55 - w.z * 0.25 + smoothState.proximityBoost * 0.35;
    rimLight.intensity = 0.75 + w.z * 0.55 + smoothState.proximityBoost * 0.4;

    const frameState = {
      elapsedTime,
      pixelRatio: currentPixelRatio,
      snowOpacity: smoothState.snowOpacity,
      snowIntensity: smoothState.snowIntensity,
      snowWind: smoothState.snowWind,
      rainbowSnowMix: smoothState.rainbowSnowMix,
      lightIntensity: Math.min(1.85, smoothState.lightIntensity + smoothState.proximityBoost * 0.65),
      scatter: smoothState.scatter,
      themeWeights: smoothState.themeWeights,
      reducedMotion,
    };

    dragControls.update(delta, heroGroup);
    tree.update(frameState);
    star.update(frameState);
    lights.update(frameState);
    gifts.update(frameState, delta);
    ornaments.update(frameState);
    zodiacCrown.update(frameState, delta);
    auroraRibbon.update(frameState);
    snow.update(delta, frameState);
    effects.update(delta);

    renderer.render(scene, camera);
  }

  animationFrameId = requestAnimationFrame(renderFrame);

  return {
    getState,

    subscribe(listener) {
      listeners.add(listener);
      listener(getState());
      return () => listeners.delete(listener);
    },

    setSnowEnabled(enabled) {
      controlState.snowEnabled = Boolean(enabled);
      emitState();
    },

    toggleSnow() {
      controlState.snowEnabled = !controlState.snowEnabled;
      emitState();
    },

    setLightsBright(bright) {
      controlState.lightsBright = Boolean(bright);
      emitState();
    },

    toggleLights() {
      controlState.lightsBright = !controlState.lightsBright;
      emitState();
    },

    setFormation(formation) {
      if (formation !== 'tree' && formation !== 'galaxy') return;
      controlState.formation = formation;
      emitState();
    },

    setTheme(theme) {
      if (!THEME_PALETTES[theme]) return;
      controlState.theme = theme;
      targetThemeWeights = getTargetThemeVector(theme);
      emitState();
    },

    setLightMode(mode) {
      controlState.lightMode = mode;
      lights.setMode(mode);
      emitState();
    },

    setAutoRotate(enabled) {
      dragControls.setAutoRotate(enabled);
      emitState();
    },

    isAutoRotate() {
      return dragControls.isAutoRotate();
    },

    resetView() {
      dragControls.resetView();
    },

    setPendingOrnament(type) {
      pendingOrnamentType = type || null;
    },

    addOrnament(type, localPos = null) {
      const result = ornaments.addOrnament(type, localPos);
      emitState();
      return result;
    },

    getOrnamentCount() {
      return ornaments.getCount();
    },

    getMaxOrnamentCount() {
      return ornaments.getMaxCount();
    },

    clearOrnaments() {
      ornaments.clear();
      emitState();
    },

    renderNow() {
      renderer.render(scene, camera);
    },

    getCanvas() {
      return canvas;
    },

    triggerWishStar() {
      effects.triggerWishStar();
    },

    openRandomGift() {
      const idx = Math.floor(Math.random() * 7);
      const origin = gifts.triggerBounce(idx);
      if (origin) effects.triggerConfetti(origin);
      return idx;
    },

    resetAll() {
      controlState.snowEnabled = INITIAL_SCENE_STATE.snowEnabled;
      controlState.lightsBright = INITIAL_SCENE_STATE.lightsBright;
      controlState.formation = INITIAL_SCENE_STATE.formation;
      controlState.theme = INITIAL_SCENE_STATE.theme;
      controlState.lightMode = INITIAL_SCENE_STATE.lightMode;
      targetThemeWeights = getTargetThemeVector(INITIAL_SCENE_STATE.theme);
      rainbowSnowEnabled = false;
      targetProximityBoost = 0.0;

      ornaments.clear();
      zodiacCrown.clear();
      const badge = document.getElementById('zodiac-badge');
      if (badge) badge.classList.remove('is-visible');
      lights.setMode(INITIAL_SCENE_STATE.lightMode);
      dragControls.setAutoRotate(!reducedMotion);
      dragControls.resetView();
      emitState();
    },

    getOrnamentSnapshot() {
      return ornaments.getSnapshot();
    },

    loadOrnamentSnapshot(list) {
      ornaments.clear();
      if (Array.isArray(list)) {
        for (const item of list) {
          ornaments.addOrnament(item.type, new THREE.Vector3(item.x, item.y, item.z));
        }
      }
      emitState();
    },

    setOrnamentClickHandler(fn) {
      ornamentClickHandler = typeof fn === 'function' ? fn : null;
    },

    setHiddenGiftHighlight(index, proximity = 0) {
      ornaments.setHiddenGiftHighlight(index, proximity);
    },

    nudgeOrnament(index) {
      ornaments.nudgeOrnament(index);
    },

    triggerConfettiAtOrnament(index) {
      const pos = ornaments.getWorldPosition(index, new THREE.Vector3());
      if (pos) effects.triggerConfetti(pos);
      else effects.triggerConfetti(new THREE.Vector3(0, 2.2, 0.8));
    },

    getTreeRotationY() {
      return heroGroup.rotation.y;
    },

    setProximityGlow(amount) {
      targetProximityBoost = Math.max(0, Math.min(1, Number(amount) || 0));
    },

    setRainbowSnow(enabled) {
      rainbowSnowEnabled = Boolean(enabled);
    },

    setZodiac(zodiac) {
      zodiacCrown.setZodiac(zodiac);
      const badge = document.getElementById('zodiac-badge');
      if (badge && zodiac) {
        badge.textContent = `${zodiac.symbol} ${zodiac.name} · ${zodiac.element}象守護樹`;
        badge.style.borderColor = zodiac.color;
        badge.classList.add('is-visible');
      } else if (badge) {
        badge.classList.remove('is-visible');
      }
    },

    clearZodiac() {
      zodiacCrown.clear();
      const badge = document.getElementById('zodiac-badge');
      if (badge) badge.classList.remove('is-visible');
    },

    setGestureRotating(active) {
      dragControls.setGesturePaused(Boolean(active));
    },

    setGestureSnowControl(active, intensity = 1.0, wind = 0.0) {
      gestureSnowActive = Boolean(active);
      targetSnowIntensity = intensity ?? 1.0;
      targetSnowWind = wind ?? 0.0;
    },

    /**
     * 捏合放開時依畫面相對位置 (0..1, 0..1) 自動吸附到附近有效樹枝
     */
    hangOrnamentNearNormalized(type, normX, normY) {
      const clampedY = Math.max(0.1, Math.min(0.92, 1 - normY));
      const clampedX = Math.max(0.18, Math.min(0.82, normX));
      // 映射到樹身正面半球局部角度，不需精準對準小目標
      const sideOffset = (clampedX - 0.5) * 1.45;
      const localAngle = Math.PI / 2 - heroGroup.rotation.y + sideOffset;
      const localY = 0.44 + clampedY * 3.86;
      const approxPos = new THREE.Vector3(Math.cos(localAngle), localY, Math.sin(localAngle));
      const result = ornaments.addOrnament(type, approxPos);
      emitState();
      return result;
    },

    nudgeRotation(deltaRadians) {
      dragControls.nudgeRotation(deltaRadians);
    },

    dispose() {
      isDisposed = true;
      cancelAnimationFrame(animationFrameId);
      cancelAnimationFrame(resizeRafId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('pointerdown', handleCanvasPointerDown);
      canvas.removeEventListener('pointerup', handleCanvasPointerUp);
      canvas.removeEventListener('dblclick', handleCanvasDoubleClick);
      reducedMotionQuery.removeEventListener('change', handleReducedMotionChange);
      listeners.clear();
      dragControls.dispose();
      tree.dispose();
      star.dispose();
      lights.dispose();
      gifts.dispose();
      ornaments.dispose();
      zodiacCrown.dispose();
      auroraRibbon.dispose();
      effects.dispose();
      treeHitGeo.dispose();
      treeHitMat.dispose();
      snow.dispose();
      renderer.dispose();
    },
  };
}
