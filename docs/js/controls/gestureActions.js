/**
 * 統一封裝可重複呼叫的互動動作（旋轉、掛飾、風雪、點燈）
 * 方便下一階段直接由手勢辨識模組呼叫，不必重複修改 UI 或場景核心。
 */

export function createSceneActions(sceneController, extras = {}) {
  const { audio = null } = extras;

  return Object.freeze({
    /**
     * 旋轉聖誕樹（傳入弧度增量，正值向右轉、負值向左轉）
     */
    rotate(deltaRadians = 0) {
      if (typeof sceneController.nudgeRotation === 'function') {
        sceneController.nudgeRotation(deltaRadians);
      }
    },

    /**
     * 掛上指定類型的 3D 裝飾（省略位置時自動掛到樹身合適處）
     */
    hangOrnament(type, worldPosition = null) {
      if (typeof sceneController.addOrnament !== 'function') return null;
      const result = sceneController.addOrnament(type, worldPosition);
      if (result?.added) {
        audio?.playOrnamentPop();
      }
      return result;
    },

    /**
     * 清除所有手動掛上的裝飾
     */
    clearOrnaments() {
      sceneController.clearOrnaments?.();
    },

    /**
     * 開關或切換飄雪
     */
    toggleSnow(forceValue) {
      if (typeof forceValue === 'boolean') {
        sceneController.setSnowEnabled(forceValue);
      } else {
        sceneController.toggleSnow();
      }
      return sceneController.getState().snowEnabled;
    },

    /**
     * 開關或切換點燈亮度
     */
    toggleLights(forceValue) {
      if (typeof forceValue === 'boolean') {
        sceneController.setLightsBright(forceValue);
      } else {
        sceneController.toggleLights();
      }
      const next = sceneController.getState().lightsBright;
      audio?.playLightToggle?.(next);
      return next;
    },
  });
}
