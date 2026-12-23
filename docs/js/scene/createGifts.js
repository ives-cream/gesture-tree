/**
 * 樹下立體禮物盒群組（GDG 四色與純白節慶包裝、盒蓋、緞帶與蝴蝶結）
 * 星河散開時輕柔淡化，聚攏成樹時平順恢復立體飽滿質感。
 */

import * as THREE from 'three';
import { GDG_COLORS } from '../config.js';

const GIFT_SPECS = [
  { x: -0.92, z: 0.72, w: 0.56, h: 0.44, d: 0.52, rotY: 0.34, box: GDG_COLORS.blue, ribbon: GDG_COLORS.yellow },
  { x: 0.86, z: 0.76, w: 0.52, h: 0.52, d: 0.5, rotY: -0.42, box: GDG_COLORS.red, ribbon: 0xffffff },
  { x: 0.08, z: 1.08, w: 0.42, h: 0.32, d: 0.4, rotY: 0.18, box: 0xf8fbff, ribbon: GDG_COLORS.red },
  { x: 1.24, z: -0.18, w: 0.54, h: 0.38, d: 0.46, rotY: 0.56, box: GDG_COLORS.yellow, ribbon: GDG_COLORS.blue },
  { x: -1.24, z: -0.22, w: 0.48, h: 0.48, d: 0.48, rotY: -0.3, box: GDG_COLORS.green, ribbon: 0xfff8e1 },
  { x: -0.58, z: -1.04, w: 0.58, h: 0.42, d: 0.52, rotY: 0.25, box: 0xeaf4ff, ribbon: GDG_COLORS.blue },
  { x: 0.62, z: -0.98, w: 0.46, h: 0.56, d: 0.44, rotY: -0.48, box: GDG_COLORS.red, ribbon: GDG_COLORS.yellow },
];

function createSingleGift(spec, sharedResources) {
  const gift = new THREE.Group();
  const { w, h, d, box, ribbon } = spec;

  const boxMat = new THREE.MeshStandardMaterial({
    color: box,
    roughness: 0.46,
    metalness: 0.04,
    transparent: true,
    opacity: 1,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: ribbon,
    roughness: 0.32,
    metalness: 0.14,
    transparent: true,
    opacity: 1,
  });
  sharedResources.materials.push(boxMat, ribbonMat);

  const bodyGeo = new THREE.BoxGeometry(w, h * 0.82, d);
  const body = new THREE.Mesh(bodyGeo, boxMat);
  body.position.y = h * 0.41;
  gift.add(body);

  const lidH = h * 0.22;
  const lidGeo = new THREE.BoxGeometry(w * 1.06, lidH, d * 1.06);
  const lid = new THREE.Mesh(lidGeo, boxMat);
  lid.position.y = h * 0.82 + lidH * 0.45;
  gift.add(lid);

  const ribbonWidth = Math.min(w, d) * 0.17;
  const fullH = h * 1.035;
  const ribbonXGeo = new THREE.BoxGeometry(w * 1.08, fullH, ribbonWidth);
  const ribbonZGeo = new THREE.BoxGeometry(ribbonWidth, fullH, d * 1.08);
  const ribbonX = new THREE.Mesh(ribbonXGeo, ribbonMat);
  const ribbonZ = new THREE.Mesh(ribbonZGeo, ribbonMat);
  ribbonX.position.y = fullH * 0.5;
  ribbonZ.position.y = fullH * 0.5;
  gift.add(ribbonX, ribbonZ);

  const bowY = fullH + 0.035;
  const bowLoopGeo = new THREE.TorusGeometry(ribbonWidth * 0.9, ribbonWidth * 0.24, 8, 16);
  const loopL = new THREE.Mesh(bowLoopGeo, ribbonMat);
  loopL.position.set(-ribbonWidth * 0.72, bowY, 0);
  loopL.rotation.set(0.35, 0.3, 0.55);

  const loopR = new THREE.Mesh(bowLoopGeo, ribbonMat);
  loopR.position.set(ribbonWidth * 0.72, bowY, 0);
  loopR.rotation.set(0.35, -0.3, -0.55);

  const knotGeo = new THREE.SphereGeometry(ribbonWidth * 0.45, 10, 10);
  const knot = new THREE.Mesh(knotGeo, ribbonMat);
  knot.position.set(0, bowY - 0.01, 0);

  gift.add(loopL, loopR, knot);

  sharedResources.geometries.push(bodyGeo, lidGeo, ribbonXGeo, ribbonZGeo, bowLoopGeo, knotGeo);

  const radialDist = Math.hypot(spec.x, spec.z);
  const moundSurfaceY = Math.max(-0.02, 0.085 - radialDist * 0.048);
  gift.position.set(spec.x, moundSurfaceY, spec.z);
  gift.rotation.y = spec.rotY;

  return gift;
}

export function createGiftsUnderTree() {
  const group = new THREE.Group();
  group.name = 'GiftsGroup';

  const sharedResources = { geometries: [], materials: [] };
  const giftItems = [];

  for (let i = 0; i < GIFT_SPECS.length; i++) {
    const spec = GIFT_SPECS[i];
    const gift = createSingleGift(spec, sharedResources);
    gift.userData.giftIndex = i;
    gift.traverse((child) => {
      if (child.isMesh) child.userData.giftIndex = i;
    });
    group.add(gift);
    giftItems.push({
      mesh: gift,
      baseY: gift.position.y,
      bounce: 0,
    });
  }

  return {
    group,
    triggerBounce(index) {
      const item = giftItems[index];
      if (!item) return null;
      item.bounce = 1.0;
      const worldPos = new THREE.Vector3();
      item.mesh.getWorldPosition(worldPos);
      return worldPos;
    },
    update(state, delta = 0.016) {
      const { scatter } = state;
      const opacity = Math.max(0.18, 1 - scatter * 0.82);
      const scale = 1 - scatter * 0.08;
      group.scale.setScalar(scale);

      for (const mat of sharedResources.materials) {
        mat.opacity = opacity;
      }

      for (const item of giftItems) {
        if (item.bounce > 0) {
          item.bounce = Math.max(0, item.bounce - delta * 2.4);
          const hop = Math.sin(item.bounce * Math.PI) * 0.32;
          const stretch = 1 + Math.sin(item.bounce * Math.PI * 2) * 0.14 * item.bounce;
          item.mesh.position.y = item.baseY + hop;
          item.mesh.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
        } else {
          item.mesh.position.y = item.baseY;
          item.mesh.scale.setScalar(1);
        }
      }
    },
    dispose() {
      for (const geo of sharedResources.geometries) geo.dispose();
      for (const mat of sharedResources.materials) mat.dispose();
    },
  };
}
