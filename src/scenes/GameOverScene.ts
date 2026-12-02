import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { PAL } from '../art/textures';
import { SFX, playSfx } from '../audio/sfx';
import { formatRunTime, textStyle } from './UIScene';

const ACCEPT_INPUT_AFTER_MS = 700; // so a click or key already in flight doesn't skip the screen

/** Shown over the frozen Game scene when the run ends: HP hit 0, or the Void Heart died. Retry restarts a clean run. */
export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(data: { won: boolean; timeMs: number; kills: number }) {
    const W = GAME_WIDTH;
    const H = GAME_HEIGHT;
    const layer = this.add.container(0, 0, [
      this.add.rectangle(0, 0, W, H, 0x04030a, 0.72).setOrigin(0),
      this.add
        .text(W / 2, H / 2 - 70, data.won ? 'VOID SILENCED' : 'SIGNAL LOST', textStyle(56, data.won ? PAL.cyan : PAL.magenta))
        .setOrigin(0.5)
        .setShadow(0, 0, data.won ? PAL.cyan : PAL.magenta, 16, false, true),
      this.add
        .text(W / 2, H / 2, `${data.won ? 'Cleared in' : 'Survived'} ${formatRunTime(data.timeMs)}   ·   ${data.kills} kills`, textStyle(20))
        .setOrigin(0.5),
    ]);
    layer.setAlpha(0);
    this.tweens.add({ targets: layer, alpha: 1, duration: 400 });

    const prompt = this.add
      .text(W / 2, H / 2 + 70, `Click, Space or Enter to ${data.won ? 'play again' : 'retry'}`, textStyle(16, PAL.cyan))
      .setOrigin(0.5)
      .setAlpha(0);

    let done = false;
    const retry = () => {
      if (done) return;
      done = true;
      playSfx(SFX.uiClick);
      this.scene.stop('UI');
      this.scene.start('Game'); // stops this scene and restarts Game from create()
    };
    this.time.delayedCall(ACCEPT_INPUT_AFTER_MS, () => {
      prompt.setAlpha(1);
      this.tweens.add({ targets: prompt, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
      this.input.once('pointerdown', retry);
      this.input.keyboard!.once('keydown-SPACE', retry);
      this.input.keyboard!.once('keydown-ENTER', retry);
    });
  }
}
