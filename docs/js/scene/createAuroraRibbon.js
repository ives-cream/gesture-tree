/**
 * 3D 極光絲帶（Aurora Borealis Curtain）
 * - 於「極光雪夜」主題時在聖誕樹後方優雅浮現，模擬太陽風撞擊高空大氣的綠青藍極光波紋
 * - 單一輕量著色器網格，手機端也能流暢維持高幀率
 */

import * as THREE from 'three';

const AURORA_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uReducedMotion;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float motion = 1.0 - uReducedMotion * 0.8;
    // 柔軟的極光簾幕波浪起伏
    pos.z += sin(uv.x * 7.5 + uTime * 0.55 * motion) * 0.72;
    pos.z += cos(uv.x * 3.8 - uTime * 0.38 * motion) * 0.42;
    pos.y += sin(uv.x * 5.2 + uTime * 0.42 * motion) * 0.25;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const AURORA_FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uReducedMotion;

  void main() {
    float motion = 1.0 - uReducedMotion * 0.8;

    // 垂直條紋光柱
    float curtain1 = 0.5 + 0.5 * sin(vUv.x * 22.0 + uTime * 0.6 * motion);
    float curtain2 = 0.5 + 0.5 * sin(vUv.x * 13.0 - uTime * 0.45 * motion + 1.8);
    float rays = mix(0.35, 1.0, curtain1 * 0.65 + curtain2 * 0.35);

    // 上下與左右邊緣柔和淡出
    float edgeX = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
    float edgeY = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.18, vUv.y);

    // 經典極光漸層：底部翠綠（氧原子 557.7nm）→ 中段青藍 → 頂端柔和寶藍
    vec3 colGreen = vec3(0.18, 0.92, 0.68);
    vec3 colCyan = vec3(0.22, 0.74, 0.98);
    vec3 colBlue = vec3(0.26, 0.52, 0.96);

    vec3 color = mix(colGreen, colCyan, smoothstep(0.1, 0.58, vUv.y));
    color = mix(color, colBlue, smoothstep(0.55, 0.95, vUv.y));

    float alpha = rays * edgeX * edgeY * uOpacity * 0.48;
    if (alpha < 0.005) discard;
    gl_FragColor = vec4(color, alpha);
  }
`;

export function createAuroraRibbon() {
  const group = new THREE.Group();
  group.name = 'AuroraRibbonGroup';

  const geo = new THREE.PlaneGeometry(18, 5.2, 48, 8);
  const mat = new THREE.ShaderMaterial({
    vertexShader: AURORA_VERTEX_SHADER,
    fragmentShader: AURORA_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uReducedMotion: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const ribbon = new THREE.Mesh(geo, mat);
  ribbon.position.set(0, 4.1, -6.5);
  ribbon.rotation.x = 0.12;
  group.add(ribbon);

  return {
    group,
    update(state) {
      const { elapsedTime, themeWeights, reducedMotion } = state;
      const auroraStrength = themeWeights.z; // 極光雪夜權重
      mat.uniforms.uTime.value = elapsedTime;
      mat.uniforms.uOpacity.value = auroraStrength;
      mat.uniforms.uReducedMotion.value = reducedMotion ? 1.0 : 0.0;
      group.visible = auroraStrength > 0.02;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
