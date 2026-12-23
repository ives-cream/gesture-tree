/**
 * 願望文字安全處理與 localStorage 持久化模組
 * - 支援繁體中文與 emoji（以字元叢集計算長度，避免截斷 emoji 代理對）
 * - 限制最多 60 字
 * - 僅供 textContent / Canvas fillText 安全呈現，絕不當作 HTML 執行
 */

const STORAGE_KEY = 'gesture-tree-wish-v1';
export const MAX_WISH_LENGTH = 60;

const segmenter =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' })
    : null;

/**
 * 將字串拆分為視覺字元陣列（正確處理繁體中文與複合 emoji）
 */
export function splitGraphemes(text) {
  const safe = String(text ?? '');
  if (segmenter) {
    return Array.from(segmenter.segment(safe), (seg) => seg.segment);
  }
  return Array.from(safe);
}

export function getWishLength(text) {
  return splitGraphemes(text).length;
}

export function sanitizeWish(text) {
  const normalized = String(text ?? '').replace(/\r?\n/g, ' ').trim();
  const graphemes = splitGraphemes(normalized);
  if (graphemes.length <= MAX_WISH_LENGTH) return normalized;
  return graphemes.slice(0, MAX_WISH_LENGTH).join('');
}

export function loadSavedWish() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? sanitizeWish(raw) : '';
  } catch {
    return '';
  }
}

export function saveWish(text) {
  const clean = sanitizeWish(text);
  try {
    if (clean) {
      window.localStorage.setItem(STORAGE_KEY, clean);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // 隱私模式或儲存空間不足時忽略
  }
  return clean;
}
