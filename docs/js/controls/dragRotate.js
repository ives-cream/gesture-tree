/**
 * 滑鼠與觸控左右拖曳旋轉控制器（含慣性阻尼、俯仰角限制、自動旋轉與按鈕點擊隔離）
 */

export function createDragRotateController(canvas, options = {}) {
  const {
    autoRotateSpeed = 0.22,
    dragSensitivity = 0.0072,
    pitchSensitivity = 0.0028,
    damping = 0.92,
    minPitch = -0.14,
    maxPitch = 0.22,
    reducedMotion = false,
    onFirstInteract = null,
  } = options;

  const state = {
    isDragging: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    targetRotationY: 0,
    currentRotationY: 0,
    targetPitch: 0.03,
    currentPitch: 0.03,
    velocityY: 0,
    autoRotate: !reducedMotion,
    gesturePaused: false,
    reducedMotion,
    hasInteracted: false,
  };

  function markInteracted() {
    if (!state.hasInteracted) {
      state.hasInteracted = true;
      if (typeof onFirstInteract === 'function') {
        onFirstInteract();
      }
    }
  }

  function handlePointerDown(event) {
    // 嚴格確保只有直接點擊 3D 畫布才會開始拖曳，避免點擊下方操作列或面板按鈕時誤觸拖曳
    if (event.target !== canvas) return;
    if (event.button !== undefined && event.button !== 0 && event.pointerType === 'mouse') {
      return;
    }

    state.isDragging = true;
    state.pointerId = event.pointerId;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    state.velocityY = 0;

    canvas.classList.add('is-dragging');
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // 部分環境可能不支援 capture，忽略即可
    }
    markInteracted();
  }

  function handlePointerMove(event) {
    if (!state.isDragging || event.pointerId !== state.pointerId) return;

    const dx = event.clientX - state.lastX;
    const dy = event.clientY - state.lastY;
    state.lastX = event.clientX;
    state.lastY = event.clientY;

    const deltaRotY = dx * dragSensitivity;
    state.targetRotationY += deltaRotY;
    state.velocityY = deltaRotY;

    state.targetPitch = Math.max(
      minPitch,
      Math.min(maxPitch, state.targetPitch + dy * pitchSensitivity)
    );
  }

  function endDrag(event) {
    if (!state.isDragging) return;
    if (event && state.pointerId !== null && event.pointerId !== state.pointerId) return;

    state.isDragging = false;
    canvas.classList.remove('is-dragging');
    if (state.pointerId !== null) {
      try {
        canvas.releasePointerCapture(state.pointerId);
      } catch {
        // 忽略已釋放狀態
      }
    }
    state.pointerId = null;
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowLeft') {
      state.targetRotationY -= 0.24;
      markInteracted();
    } else if (event.key === 'ArrowRight') {
      state.targetRotationY += 0.24;
      markInteracted();
    }
  }

  canvas.addEventListener('pointerdown', handlePointerDown);
  window.addEventListener('pointermove', handlePointerMove, { passive: true });
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('keydown', handleKeyDown);

  return {
    update(delta, targetObject) {
      if (!state.isDragging) {
        if (Math.abs(state.velocityY) > 0.0001) {
          state.targetRotationY += state.velocityY;
          state.velocityY *= Math.pow(damping, delta * 60);
        } else {
          state.velocityY = 0;
        }

        if (state.autoRotate && !state.gesturePaused) {
          const speed = state.reducedMotion ? autoRotateSpeed * 0.22 : autoRotateSpeed;
          state.targetRotationY += speed * delta;
        }
      }

      const smoothFactor = 1 - Math.exp(-11 * delta);
      state.currentRotationY += (state.targetRotationY - state.currentRotationY) * smoothFactor;
      state.currentPitch += (state.targetPitch - state.currentPitch) * smoothFactor;

      targetObject.rotation.y = state.currentRotationY;
      targetObject.rotation.x = state.currentPitch;
    },

    setAutoRotate(enabled) {
      state.autoRotate = Boolean(enabled);
    },

    setGesturePaused(paused) {
      state.gesturePaused = Boolean(paused);
    },

    setReducedMotion(enabled) {
      state.reducedMotion = Boolean(enabled);
    },

    isAutoRotate() {
      return state.autoRotate;
    },

    nudgeRotation(deltaRadians) {
      state.targetRotationY += deltaRadians;
    },

    resetView() {
      // 將目前角度正規化到最接近 0 的等價圈數，讓重設視角平順轉正而不會狂轉多圈
      const twoPi = Math.PI * 2;
      state.currentRotationY = ((state.currentRotationY % twoPi) + twoPi * 1.5) % twoPi - Math.PI;
      state.targetRotationY = 0;
      state.targetPitch = 0.03;
      state.velocityY = 0;
    },

    dispose() {
      canvas.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      canvas.removeEventListener('keydown', handleKeyDown);
    },
  };
}
