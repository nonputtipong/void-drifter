import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { PAL, TEX } from '../art/textures';
import { focusList, makeButton } from '../ui/menu';
import { formatRunTime, textStyle } from './UIScene';

const ACCEPT_INPUT_AFTER_MS = 700; // so a click or key already in flight doesn't pick a button

export type GameOverData = { won: boolean; timeMs: number; kills: number; coins: number; totalCoins: number };

/** Shown over the frozen Game scene when the run ends: HP hit 0, or the Void Heart died. Coins are already banked. */
export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(data: GameOverData) {
    const W = GAME_WIDTH;
    const H = GAME_HEIGHT;
    const coinIcon = this.add.image(0, H / 2 - 54, TEX.coin);
    const coinText = this.add.text(0, H / 2 - 54, `+${data.coins} coins   ·   ${data.totalCoins} banked`, textStyle(18, PAL.yellow)).setOrigin(0, 0.5);
    const w = 18 + 8 + coinText.width;
    coinIcon.setX(W / 2 - w / 2 + 9);
    coinText.setX(W / 2 - w / 2 + 26);

    const layer = this.add.container(0, 0, [
      this.add.rectangle(0, 0, W, H, 0x04030a, 0.72).setOrigin(0),
      this.add
        .text(W / 2, H / 2 - 156, data.won ? 'VOID SILENCED' : 'SIGNAL LOST', textStyle(56, data.won ? PAL.cyan : PAL.magenta))
        .setOrigin(0.5)
        .setShadow(0, 0, data.won ? PAL.cyan : PAL.magenta, 16, false, true),
      this.add
        .text(W / 2, H / 2 - 92, `${data.won ? 'Cleared in' : 'Survived'} ${formatRunTime(data.timeMs)}   ·   ${data.kills} kills`, textStyle(20))
        .setOrigin(0.5),
      coinIcon,
      coinText,
    ]);
    layer.setAlpha(0);
    this.tweens.add({ targets: layer, alpha: 1, duration: 400 });

    // Leaving the run: stop the frozen Game and its HUD, then go where the button says.
    const leave = (to: 'Game' | 'Shop' | 'Menu') => {
      this.scene.stop('UI');
      if (to !== 'Game') this.scene.stop('Game');
      this.scene.start(to); // stops this scene; starting Game re-runs its create() for a clean run
    };
    // The player sits at screen centre, between the text and the buttons.
    const buttons = [
      makeButton(this, W / 2 - 240, H / 2 + 96, data.won ? 'PLAY AGAIN' : 'RETRY', () => leave('Game'), 220),
      makeButton(this, W / 2, H / 2 + 96, 'SHOP', () => leave('Shop'), 220),
      makeButton(this, W / 2 + 240, H / 2 + 96, 'MENU', () => leave('Menu'), 220),
    ];
    for (const b of buttons) {
      b.container.setAlpha(0);
      this.tweens.add({ targets: b.container, alpha: 1, delay: ACCEPT_INPUT_AFTER_MS - 200, duration: 200 });
    }
    focusList(this, buttons.map((b) => b.item), 0, ACCEPT_INPUT_AFTER_MS);
  }
}
