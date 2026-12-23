/**
 * 「你的聖誕樹，藏了一份給我的禮物」連結編碼／解碼與距離計算工具
 * - 純前端、免後端、免登入：所有內容以 UTF-8 安全 Base64URL 編碼於網址 hash (#gift=...)
 * - 提供接近度（angular proximity）計算，讓旋轉樹身時燈光越靠近越亮
 * - 提醒：拿到連結的人都能解碼讀取，請勿放入秘密或敏感個資
 */

export const SECRET_GIFT_HASH_PREFIX = '#gift=';
export const VOUCHER_PRESETS = Object.freeze([
  '一次火鍋請客券',
  '陪你發呆一小時',
  '一杯手搖飲招待券',
  '無條件誇你三分鐘',
  '幫你一起除一個 Bug',
]);

/**
 * 依 Unicode 字素／code point 安全截斷文字（支援繁體中文與 emoji）
 */
export function sanitizeText(value, maxLen = 60) {
  if (typeof value !== 'string') return '';
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const seg = new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' });
    const parts = Array.from(seg.segment(cleaned), (s) => s.segment);
    return parts.slice(0, maxLen).join('');
  }
  return Array.from(cleaned).slice(0, maxLen).join('');
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = typeof btoa === 'function'
    ? btoa(binary)
    : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url) {
  let b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) b64 += '=';
  if (typeof atob === 'function') {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  return new Uint8Array(Buffer.from(b64, 'base64'));
}

/**
 * 將驚喜禮物資料編碼為 URL-safe 字串
 */
export function encodeSecretGift(raw) {
  const ornaments = Array.isArray(raw?.ornaments)
    ? raw.ornaments.slice(0, 28).map((o) => ({
        t: sanitizeText(String(o.type || o.t || 'bauble'), 16),
        x: Math.round((Number(o.x) || 0) * 100) / 100,
        y: Math.round((Number(o.y) || 0) * 100) / 100,
        z: Math.round((Number(o.z) || 0) * 100) / 100,
      }))
    : [];

  const targetIndex = Math.max(
    0,
    Math.min(Math.max(0, ornaments.length - 1), Number.isInteger(raw?.targetIndex) ? raw.targetIndex : 0)
  );

  const payload = {
    v: 1,
    to: sanitizeText(raw?.to || '你', 20) || '你',
    from: sanitizeText(raw?.from || '一位神秘朋友', 20) || '一位神秘朋友',
    w: sanitizeText(raw?.wish || '願你這個聖誕節被溫柔與驚喜包圍！', 80),
    vc: sanitizeText(raw?.voucher || '一次暖暖的祝福', 40),
    ti: targetIndex,
    th: ['classic', 'champagne', 'aurora'].includes(raw?.theme) ? raw.theme : 'classic',
    lm: ['wave', 'breathe', 'sparkle'].includes(raw?.lightMode) ? raw.lightMode : 'wave',
    o: ornaments,
  };

  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

/**
 * 從 hash（含或不含 #gift=）解碼驚喜禮物資料
 */
export function decodeSecretGift(hashOrToken) {
  if (!hashOrToken || typeof hashOrToken !== 'string') return null;
  let token = hashOrToken.trim();
  if (token.startsWith(SECRET_GIFT_HASH_PREFIX)) {
    token = token.slice(SECRET_GIFT_HASH_PREFIX.length);
  } else if (token.startsWith('#')) {
    return null;
  }
  if (!token || token.length > 6000) return null;

  try {
    const bytes = base64UrlToBytes(token);
    const json = new TextDecoder().decode(bytes);
    const data = JSON.parse(json);
    if (!data || data.v !== 1 || !Array.isArray(data.o) || data.o.length === 0) {
      return null;
    }

    const allowedTypes = new Set(['bauble', 'star', 'bell', 'candy', 'gingerbread', 'stocking']);
    const ornaments = data.o.slice(0, 28).map((o) => ({
      type: allowedTypes.has(o?.t) ? o.t : 'bauble',
      x: Number.isFinite(Number(o?.x)) ? Number(o.x) : 0,
      y: Number.isFinite(Number(o?.y)) ? Number(o.y) : 1.5,
      z: Number.isFinite(Number(o?.z)) ? Number(o.z) : 1,
    }));

    const targetIndex = Math.max(
      0,
      Math.min(ornaments.length - 1, Number.isInteger(data.ti) ? data.ti : 0)
    );

    return {
      v: 1,
      to: sanitizeText(data.to || '你', 20) || '你',
      from: sanitizeText(data.from || '一位神秘朋友', 20) || '一位神秘朋友',
      wish: sanitizeText(data.w || '聖誕快樂！', 80),
      voucher: sanitizeText(data.vc || '一份專屬心意', 40),
      targetIndex,
      theme: ['classic', 'champagne', 'aurora'].includes(data.th) ? data.th : 'classic',
      lightMode: ['wave', 'breathe', 'sparkle'].includes(data.lm) ? data.lm : 'wave',
      ornaments,
    };
  } catch {
    return null;
  }
}

/**
 * 將角度正規化到 [-π, π]
 */
export function wrapAngle(rad) {
  let a = (rad + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
}

/**
 * 計算目標掛飾面向鏡頭（世界 +Z 方向）的接近度（0 = 背對，1 = 正對）
 * 在 Three.js 中，局部座標 (x, z) 經 heroGroup.rotation.y 旋轉後的角度為：
 * worldAngle = Math.atan2(z, x) - treeRotY，面向鏡頭（+Z）為 Math.PI / 2
 */
export function computeAngularProximity(targetLocalX, targetLocalZ, treeRotY) {
  const localAngle = Math.atan2(targetLocalZ, targetLocalX);
  const worldAngle = localAngle - treeRotY;
  const diff = Math.abs(wrapAngle(worldAngle - Math.PI / 2));
  const raw = 1 - diff / Math.PI;
  return Math.max(0, Math.min(1, raw));
}

/**
 * 依接近度回傳提示文字與燈光增亮倍率
 */
export function getProximityFeedback(closeness) {
  const c = Math.max(0, Math.min(1, Number(closeness) || 0));
  if (c >= 0.88) {
    return { level: 'hot', label: '就在眼前！點點發亮的那顆試試 ✨', lightBoost: 0.95 };
  }
  if (c >= 0.68) {
    return { level: 'warm', label: '燈光變亮囉！再稍微轉近一點點…', lightBoost: 0.62 };
  }
  if (c >= 0.42) {
    return { level: 'mild', label: '方向對囉，繼續轉動聖誕樹找找看', lightBoost: 0.3 };
  }
  return { level: 'cold', label: '禮物藏在另一面喔，左右旋轉聖誕樹', lightBoost: 0.0 };
}
