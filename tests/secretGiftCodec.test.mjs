import assert from 'node:assert/strict';
import {
  encodeSecretGift,
  decodeSecretGift,
  computeAngularProximity,
  getProximityFeedback,
  sanitizeText,
} from '../docs/js/utils/secretGiftCodec.js';

// 1. UTF-8 中文與 emoji 編碼／解碼往返
const raw = {
  to: '小明 🎄',
  from: 'Ives ✨',
  wish: '今年一起寫了很多酷東西，聖誕快樂！',
  voucher: '一次火鍋請客券',
  targetIndex: 1,
  theme: 'aurora',
  lightMode: 'sparkle',
  ornaments: [
    { type: 'bauble', x: 0.8, y: 1.4, z: 0.5 },
    { type: 'star', x: 0, y: 2.2, z: 1.0 },
  ],
};

const token = encodeSecretGift(raw);
assert.ok(token.length > 20);
assert.ok(!token.includes('+') && !token.includes('/') && !token.includes('='));

const decoded = decodeSecretGift(`#gift=${token}`);
assert.ok(decoded);
assert.equal(decoded.to, raw.to);
assert.equal(decoded.from, raw.from);
assert.equal(decoded.wish, raw.wish);
assert.equal(decoded.voucher, raw.voucher);
assert.equal(decoded.targetIndex, 1);
assert.equal(decoded.theme, 'aurora');
assert.equal(decoded.lightMode, 'sparkle');
assert.equal(decoded.ornaments.length, 2);

// 2. 無效輸入回傳 null
assert.equal(decodeSecretGift('#other=abc'), null);
assert.equal(decodeSecretGift('#gift=%%%invalid%%%'), null);

// 3. 安全截斷支援 emoji 字素
assert.equal(sanitizeText('🎄🎉✨⭐🌟', 3), '🎄🎉✨');

// 4. 角度接近度計算（正對 +Z 為 1，背對為 0）
assert.ok(computeAngularProximity(0, 1, 0) > 0.99);
assert.ok(computeAngularProximity(0, -1, 0) < 0.01);
assert.equal(getProximityFeedback(0.95).level, 'hot');
assert.equal(getProximityFeedback(0.1).level, 'cold');

console.log('✅ All secretGiftCodec unit tests passed!');
