import assert from 'node:assert/strict';
import {
  BLIND_BOX_GIFTS,
  BLIND_BOX_STORAGE_KEY,
  loadBlindBoxCollection,
  pickNextBlindBoxGift,
  saveBlindBoxCollection,
} from '../docs/js/utils/blindBoxData.js';

// 1. 確認共有 7 款指定禮物
assert.equal(BLIND_BOX_GIFTS.length, 7, 'Must have exactly 7 blind box gifts');

// 2. 集滿前連抽 7 次必須 7 款完全不重複
const collected = [];
for (let i = 0; i < 7; i++) {
  const gift = pickNextBlindBoxGift(collected, () => 0); // 固定 rng 確保即使永遠選第一個也不重複
  assert.ok(!collected.includes(gift.id), `Gift ${gift.id} must not repeat before collection is complete`);
  collected.push(gift.id);
}
assert.equal(new Set(collected).size, 7, 'First 7 draws must yield all 7 unique gifts');

// 3. 集滿 7 款後仍能正常再抽
const extra = pickNextBlindBoxGift(collected, () => 0.5);
assert.ok(BLIND_BOX_GIFTS.some((g) => g.id === extra.id), 'Should still draw valid gift after completing collection');

// 4. localStorage 模擬存取與過濾無效 ID
const store = new Map();
const mockStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
};
saveBlindBoxCollection(['git-branch', 'git-branch', 'invalid-id', 'lucky-star'], mockStorage);
assert.ok(store.has(BLIND_BOX_STORAGE_KEY));
const loaded = loadBlindBoxCollection(mockStorage);
assert.deepEqual(loaded, ['git-branch', 'lucky-star']);

console.log('✅ All blindBox unit tests passed!');
