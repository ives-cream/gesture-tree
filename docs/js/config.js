/**
 * Gesture Tree｜掌心聖誕 — 全域設計、三種主題配色與 3D 場景設定
 * 統一管理 GDG 四色、主題色盤、裝置效能分級與初始狀態。
 */

export const GDG_COLORS = Object.freeze({
  blue: 0x4285f4,
  red: 0xea4335,
  yellow: 0xfbbc05,
  green: 0x34a853,
});

export const GDG_PALETTE_LIST = Object.freeze([
  GDG_COLORS.blue,
  GDG_COLORS.red,
  GDG_COLORS.yellow,
  GDG_COLORS.green,
]);

export const TREE_CONFIG = Object.freeze({
  baseY: 0.44,
  height: 3.86,
  baseRadius: 1.68,
  topRadius: 0.055,
  tiers: 7,
});

export const LIGHT_MODES = Object.freeze({
  WAVE: 'wave',
  BREATHE: 'breathe',
  SPARKLE: 'sparkle',
});

export const SCENE_THEMES = Object.freeze({
  CLASSIC: 'classic',
  CHAMPAGNE: 'champagne',
  AURORA: 'aurora',
});

/**
 * 三種主題配色（經典聖誕 / 香檳星光 / 極光雪夜）的 3D 色盤與光源定義
 */
export const THEME_PALETTES = Object.freeze({
  [SCENE_THEMES.CLASSIC]: {
    label: '經典聖誕',
    treeCore: ['#0c5430', '#11693b', '#147843'],
    treeFoliage: ['#1a8a4e', '#249c56', '#34a853', '#47bd6b'],
    treeFrost: ['#b6ebd0', '#e3f6ff', '#ffffff'],
    bulbs: [0x4285f4, 0xea4335, 0xfbbc05, 0x34a853],
    starColor: 0xfbbc05,
    starEmissive: 0xffa800,
    starGlowTint: 0xffd54f,
    wireColor: 0x3b587d,
    snowMound: 0xf6fbff,
    snowTint: 0xd8ecff,
    hemiSky: 0xffffff,
    hemiGround: 0xc4ddf8,
    keyLight: 0xfffaf2,
    rimLight: 0x9bcaff,
    isDark: false,
  },
  [SCENE_THEMES.CHAMPAGNE]: {
    label: '香檳星光',
    treeCore: ['#2c4a35', '#3c5d41', '#4a6b48'],
    treeFoliage: ['#5d7f55', '#799968', '#a6a874', '#d4b472'],
    treeFrost: ['#f4dfad', '#fff1cc', '#fffaf0'],
    bulbs: [0xf4c45d, 0xfff0c7, 0xe4927a, 0xd8a346],
    starColor: 0xffe08a,
    starEmissive: 0xf2b749,
    starGlowTint: 0xffe39e,
    wireColor: 0x8a704c,
    snowMound: 0xfef8ee,
    snowTint: 0xfbe8c8,
    hemiSky: 0xfffaf0,
    hemiGround: 0xe8d5b8,
    keyLight: 0xfff4dd,
    rimLight: 0xf7d29c,
    isDark: false,
  },
  [SCENE_THEMES.AURORA]: {
    label: '極光雪夜',
    treeCore: ['#0b4648', '#116466', '#167d77'],
    treeFoliage: ['#1b998b', '#2ec4b6', '#38bdf8', '#7dd3fc'],
    treeFrost: ['#a5f3fc', '#d9f9ff', '#ffffff'],
    bulbs: [0x38bdf8, 0x34d399, 0x60a5fa, 0xfde047],
    starColor: 0xfef08a,
    starEmissive: 0x7dd3fc,
    starGlowTint: 0x93e5ff,
    wireColor: 0x5c8ab8,
    snowMound: 0x1b3756,
    snowTint: 0xc8f1ff,
    hemiSky: 0x9cd8ff,
    hemiGround: 0x102944,
    keyLight: 0xdff5ff,
    rimLight: 0x34d399,
    isDark: true,
  },
});

export const INITIAL_SCENE_STATE = Object.freeze({
  snowEnabled: true,
  lightsBright: true,
  formation: 'tree', // 'tree' | 'galaxy'
  theme: SCENE_THEMES.CLASSIC,
  lightMode: LIGHT_MODES.WAVE,
});

/**
 * 依據視窗尺寸、硬體執行緒與 prefers-reduced-motion 回傳效能設定，
 * 控制雪量與粒子數避免手機卡頓。
 */
export function getPerformanceProfile() {
  const isCompactViewport = window.innerWidth < 768;
  const lowCores =
    typeof navigator.hardwareConcurrency === 'number' &&
    navigator.hardwareConcurrency <= 4;
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  if (prefersReducedMotion) {
    return {
      isMobile: isCompactViewport,
      maxPixelRatio: 1.5,
      treeParticles: isCompactViewport ? 1450 : 1850,
      snowParticles: isCompactViewport ? 65 : 85,
      bulbCount: 52,
      starSparkles: 14,
      reducedMotion: true,
    };
  }

  if (isCompactViewport || lowCores) {
    return {
      isMobile: true,
      maxPixelRatio: 1.65,
      treeParticles: 1950,
      snowParticles: 110,
      bulbCount: 56,
      starSparkles: 18,
      reducedMotion: false,
    };
  }

  return {
    isMobile: false,
    maxPixelRatio: 2,
    treeParticles: 3100,
    snowParticles: 180,
    bulbCount: 68,
    starSparkles: 26,
    reducedMotion: false,
  };
}
