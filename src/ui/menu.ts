import Phaser from 'phaser';
import { CARD_SLICE, PAL, TEX } from '../art/textures';
import { SFX, playSfx } from '../audio/sfx';
import { textStyle } from '../scenes/UIScene';

/** Anything the focus list can drive: an interactive hit area, a focus look, and what activating it does. */
export type Focusable = { hit: Phaser.GameObjects.GameObject; setFocus: (on: boolean) => void; action: () => void };

/** A text button on the level-up card panel, so menus match the in-run popups. */
export function makeButton(scene: Phaser.Scene, x: number, y: number, label: string, action: () => void, w = 240, h = 54) {
  const S = CARD_SLICE;
  const bg = scene.add.nineslice(0, 0, TEX.card, undefined, w, h, S, S, S, S);
  const hi = scene.add.nineslice(0, 0, TEX.cardHi, undefined, w, h, S, S, S, S).setVisible(false);
  const text = scene.add.text(0, 0, label, textStyle(20)).setOrigin(0.5);
  const container = scene.add.container(x, y, [bg, hi, text]);
  const item: Focusable = {
    hit: bg,
    action: () => {
      playSfx(SFX.uiClick);
      action();
    },
    setFocus: (on) => {
      hi.setVisible(on);
      text.setColor(on ? PAL.cyan : PAL.white);
    },
  };
  return { container, item };
}

const PREV = new Set(['ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW']);
const NEXT = new Set(['ArrowRight', 'ArrowDown', 'KeyD', 'KeyS']);
const ACTIVATE = new Set(['Enter', 'NumpadEnter', 'Space']);

/**
 * One focused item at a time. Hover or arrows / WASD move focus; click, tap, Enter or Space activate.
 * Input is ignored for `acceptAfterMs`, so a click or key already in flight can't trigger anything.
 * Returns `destroy()` to remove the key handler early (it also goes when the scene shuts down).
 */
export function focusList(scene: Phaser.Scene, items: Focusable[], start = 0, acceptAfterMs = 0) {
  let focused = -1;
  let accepting = acceptAfterMs <= 0;
  const focus = (i: number, sound = false) => {
    if (i === focused) return;
    focused = i;
    items.forEach((it, j) => it.setFocus(j === i));
    if (sound) playSfx(SFX.uiClick);
  };
  const activate = (i: number) => {
    if (!accepting) return;
    focus(i);
    items[i].action();
  };
  focus(start);
  if (!accepting) scene.time.delayedCall(acceptAfterMs, () => (accepting = true));

  items.forEach((it, i) => {
    it.hit.setInteractive({ useHandCursor: true });
    it.hit.on('pointerover', () => focus(i));
    it.hit.on('pointerdown', (p: Phaser.Input.Pointer) => p.button === 0 && activate(i));
  });
  const onKey = (e: KeyboardEvent) => {
    if (PREV.has(e.code)) focus((focused - 1 + items.length) % items.length, true);
    else if (NEXT.has(e.code)) focus((focused + 1) % items.length, true);
    else if (ACTIVATE.has(e.code)) activate(focused);
  };
  const kb = scene.input.keyboard!;
  kb.on('keydown', onKey);
  const destroy = () => kb.off('keydown', onKey);
  scene.events.once('shutdown', destroy);
  return { destroy, get focused() { return focused; } };
}
