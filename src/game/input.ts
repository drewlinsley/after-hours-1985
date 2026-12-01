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
} from './constants';
import type { InputState } from './types';

export class InputManager {
  private keys = new Set<string>();
  private prevMasks: [number, number] = [0, 0];
  private p2LocalEnabled = false;
  private injectedPressed: [number, number] = [0, 0];
  private virtualStickMask = 0;
  private virtualButtonMask = 0;
  private onAnyKey?: () => void;

  constructor(onAnyKey?: () => void) {
    this.onAnyKey = onAnyKey;
  }

  public setLocalP2Enabled(enabled: boolean): void {
    this.p2LocalEnabled = enabled;
  }

  public isLocalP2Enabled(): boolean {
    return this.p2LocalEnabled;
  }

  public injectPress(slot: 0 | 1, btn: number): void {
    this.injectedPressed[slot] |= btn;
  }

  public setVirtualStickMask(mask: number): void {
    this.virtualStickMask = mask;
  }

  public setVirtualButton(btn: number, down: boolean): void {
    if (down) {
      this.virtualButtonMask |= btn;
    } else {
      this.virtualButtonMask &= ~btn;
    }
  }

  public clearVirtual(): void {
    this.virtualStickMask = 0;
    this.virtualButtonMask = 0;
  }

  public attach(target: Window = window): () => void {
    const onKeyDown = (e: KeyboardEvent) => {
      // Don't hijack typing inside HTML modal inputs
      const activeTag = (document.activeElement?.tagName || '').toUpperCase();
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      if (
        [
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'Space',
        ].includes(e.code)
      ) {
        e.preventDefault();
      }
      this.keys.add(e.code);
      if (e.code === 'Numpad0' || e.code === 'Digit2') {
        this.p2LocalEnabled = true;
      }
      this.onAnyKey?.();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };

    const onBlur = () => {
      this.keys.clear();
    };

    target.addEventListener('keydown', onKeyDown);
    target.addEventListener('keyup', onKeyUp);
    target.addEventListener('blur', onBlur);

    return () => {
      target.removeEventListener('keydown', onKeyDown);
      target.removeEventListener('keyup', onKeyUp);
      target.removeEventListener('blur', onBlur);
    };
  }

  private pollGamepad(padIndex: number): number {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return 0;
    const pads = navigator.getGamepads();
    const pad = pads[padIndex];
    if (!pad || !pad.connected) return 0;

    let mask = 0;
    const ax0 = pad.axes[0] ?? 0;
    const ax1 = pad.axes[1] ?? 0;
    if (ax0 < -0.35 || pad.buttons[14]?.pressed) mask |= BTN_LEFT;
    if (ax0 > 0.35 || pad.buttons[15]?.pressed) mask |= BTN_RIGHT;
    if (ax1 < -0.35 || pad.buttons[12]?.pressed) mask |= BTN_UP;
    if (ax1 > 0.35 || pad.buttons[13]?.pressed) mask |= BTN_DOWN;

    // Standard gamepad mapping: X(2) or B(1) = Attack, A(0) = Jump, Y(3)/RB(5) = Special, LB(4)/LT(6) = Dash
    if (pad.buttons[2]?.pressed || pad.buttons[1]?.pressed) mask |= BTN_ATTACK;
    if (pad.buttons[0]?.pressed) mask |= BTN_JUMP;
    if (pad.buttons[3]?.pressed || pad.buttons[5]?.pressed) mask |= BTN_SPECIAL;
    if (pad.buttons[4]?.pressed || pad.buttons[6]?.pressed) mask |= BTN_DASH;
    if (pad.buttons[9]?.pressed) mask |= BTN_START;
    if (pad.buttons[8]?.pressed) mask |= BTN_COIN;
    return mask;
  }

  public sample(slot: 0 | 1): InputState {
    let mask = 0;
    const k = this.keys;

    if (slot === 0) {
      if (k.has('KeyA') || (!this.p2LocalEnabled && k.has('ArrowLeft'))) mask |= BTN_LEFT;
      if (k.has('KeyD') || (!this.p2LocalEnabled && k.has('ArrowRight'))) mask |= BTN_RIGHT;
      if (k.has('KeyW') || (!this.p2LocalEnabled && k.has('ArrowUp'))) mask |= BTN_UP;
      if (k.has('KeyS') || (!this.p2LocalEnabled && k.has('ArrowDown'))) mask |= BTN_DOWN;

      if (k.has('KeyJ') || k.has('KeyZ') || k.has('KeyF')) mask |= BTN_ATTACK;
      if (k.has('KeyK') || k.has('KeyX') || k.has('KeyG') || k.has('Space')) mask |= BTN_JUMP;
      if (k.has('KeyL') || k.has('KeyC') || k.has('KeyH')) mask |= BTN_SPECIAL;
      if (k.has('ShiftLeft') || k.has('KeyU')) mask |= BTN_DASH;
      if (k.has('Enter')) mask |= BTN_START;
      if (k.has('Digit5')) mask |= BTN_COIN;

      mask |= this.pollGamepad(0);
      mask |= this.virtualStickMask | this.virtualButtonMask;
    } else {
      if (this.p2LocalEnabled) {
        if (k.has('ArrowLeft')) mask |= BTN_LEFT;
        if (k.has('ArrowRight')) mask |= BTN_RIGHT;
        if (k.has('ArrowUp')) mask |= BTN_UP;
        if (k.has('ArrowDown')) mask |= BTN_DOWN;
        if (k.has('Comma') || k.has('Numpad1')) mask |= BTN_ATTACK;
        if (k.has('Period') || k.has('Numpad2')) mask |= BTN_JUMP;
        if (k.has('Slash') || k.has('Numpad3')) mask |= BTN_SPECIAL;
        if (k.has('ShiftRight') || k.has('NumpadDecimal')) mask |= BTN_DASH;
        if (k.has('Numpad0') || k.has('NumpadEnter')) mask |= BTN_START;
      }
      mask |= this.pollGamepad(1);
    }

    const injected = this.injectedPressed[slot];
    this.injectedPressed[slot] = 0;
    const combined = mask | injected;
    const pressed = (combined & ~this.prevMasks[slot]) | injected;
    this.prevMasks[slot] = mask;

    return { mask: combined, pressed };
  }
}
