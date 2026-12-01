import {
  BTN_ATTACK,
  BTN_COIN,
  BTN_DASH,
  BTN_DOWN,
  BTN_JUMP,
  BTN_LEFT,
  BTN_RIGHT,
  BTN_SPECIAL,
  BTN_START,
  BTN_UP,
} from '../game/constants';
import type { InputManager } from '../game/input';

const BUTTON_MAP: Record<string, number> = {
  attack: BTN_ATTACK,
  jump: BTN_JUMP,
  special: BTN_SPECIAL,
  dash: BTN_DASH,
  start: BTN_START,
  coin: BTN_COIN,
};

function hapticTap(ms = 10): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore unsupported browsers (iOS Safari)
  }
}

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    (navigator.maxTouchPoints ?? 0) > 0
  );
}

export interface TouchControlsHandle {
  setVisible: (visible: boolean) => void;
  isVisible: () => boolean;
}

export function initTouchControls(
  input: InputManager,
  onUserGesture: () => void,
  onPauseToggle: () => void
): TouchControlsHandle {
  const padEl = document.getElementById('touch-controls');
  const stickBase = document.getElementById('touch-stick');
  const stickKnob = document.getElementById('touch-knob');

  let visible = isTouchDevice() || window.innerWidth <= 900;
  const applyVisibility = () => {
    document.body.classList.toggle('touch-on', visible);
    if (!visible) input.clearVirtual();
  };
  applyVisibility();

  // Auto-enable touch controls if the user touches the screen on a hybrid device
  window.addEventListener(
    'touchstart',
    () => {
      onUserGesture();
      if (!visible) {
        visible = true;
        applyVisibility();
      }
    },
    { passive: true }
  );

  // 1. Virtual Analog Thumbstick (independent pointerId tracking for rock-solid multi-touch!)
  if (stickBase && stickKnob) {
    let stickPointerId: number | null = null;
    let centerX = 0;
    let centerY = 0;
    const maxRadius = 40;
    const deadzone = 10;

    const updateStickFromPoint = (clientX: number, clientY: number) => {
      const dx = clientX - centerX;
      const dy = clientY - centerY;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(maxRadius, dist);
      const nx = dist > 0.001 ? dx / dist : 0;
      const ny = dist > 0.001 ? dy / dist : 0;

      stickKnob.style.transform = `translate3d(${(nx * clampedDist).toFixed(1)}px, ${(ny * clampedDist).toFixed(1)}px, 0)`;

      let mask = 0;
      if (dist >= deadzone) {
        if (dx < -deadzone * 0.9) mask |= BTN_LEFT;
        if (dx > deadzone * 0.9) mask |= BTN_RIGHT;
        if (dy < -deadzone * 1.05) mask |= BTN_UP;
        if (dy > deadzone * 1.05) mask |= BTN_DOWN;
        // Pushing thumbstick all the way to the horizontal rim automatically sprints/dashes!
        if (Math.abs(dx) > maxRadius * 0.86 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          mask |= BTN_DASH;
        }
      }
      input.setVirtualStickMask(mask);
      stickBase.classList.toggle('is-active', dist >= deadzone);
    };

    const resetStick = () => {
      stickPointerId = null;
      stickKnob.style.transform = 'translate3d(0px, 0px, 0px)';
      stickBase.classList.remove('is-active');
      input.setVirtualStickMask(0);
    };

    stickBase.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      onUserGesture();
      if (stickPointerId !== null) return;
      stickPointerId = e.pointerId;
      try {
        stickBase.setPointerCapture?.(e.pointerId);
      } catch {
        // ignore synthetic/unsupported pointer capture
      }
      const rect = stickBase.getBoundingClientRect();
      centerX = rect.left + rect.width / 2;
      centerY = rect.top + rect.height / 2;
      updateStickFromPoint(e.clientX, e.clientY);
    });

    stickBase.addEventListener('pointermove', (e) => {
      if (e.pointerId !== stickPointerId) return;
      e.preventDefault();
      updateStickFromPoint(e.clientX, e.clientY);
    });

    const onStickEnd = (e: PointerEvent) => {
      if (e.pointerId !== stickPointerId) return;
      resetStick();
    };
    stickBase.addEventListener('pointerup', onStickEnd);
    stickBase.addEventListener('pointercancel', onStickEnd);
    stickBase.addEventListener('lostpointercapture', onStickEnd);
  }

  // 2. Multi-Touch Arcade Action Buttons (ATK, JMP, PANIC, DASH, START, COIN, PAUSE)
  if (padEl) {
    const buttons = padEl.querySelectorAll<HTMLButtonElement>('[data-touch-btn]');
    buttons.forEach((btnEl) => {
      const key = btnEl.dataset.touchBtn || '';
      const activePointers = new Set<number>();

      const release = (pointerId: number) => {
        if (!activePointers.delete(pointerId)) return;
        if (activePointers.size === 0) {
          btnEl.classList.remove('is-pressed');
          const bit = BUTTON_MAP[key];
          if (bit) input.setVirtualButton(bit, false);
        }
      };

      btnEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        onUserGesture();
        if (e.isTrusted) hapticTap(key === 'special' ? 18 : 10);

        if (key === 'pause') {
          onPauseToggle();
          return;
        }

        activePointers.add(e.pointerId);
        try {
          btnEl.setPointerCapture?.(e.pointerId);
        } catch {
          // ignore synthetic/unsupported pointer capture
        }
        btnEl.classList.add('is-pressed');
        const bit = BUTTON_MAP[key];
        if (bit) input.setVirtualButton(bit, true);
      });

      btnEl.addEventListener('pointerup', (e) => release(e.pointerId));
      btnEl.addEventListener('pointercancel', (e) => release(e.pointerId));
      btnEl.addEventListener('lostpointercapture', (e) => release(e.pointerId));
    });
  }

  window.addEventListener('blur', () => input.clearVirtual());

  return {
    setVisible: (v: boolean) => {
      visible = v;
      applyVisibility();
    },
    isVisible: () => visible,
  };
}
