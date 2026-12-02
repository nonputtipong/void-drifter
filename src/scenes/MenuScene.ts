import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { PAL, TEX } from '../art/textures';
import { coinTotal, menuBackdrop } from '../ui/backdrop';
import { focusList, makeButton } from '../ui/menu';
import { textStyle } from './UIScene';

/** Title screen: Play or Shop. */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    const W = GAME_WIDTH;
    const H = GAME_HEIGHT;
    menuBackdrop(this);

    const ship = this.add.image(W / 2, 150, TEX.player).setScale(2).setDepth(2);
    this.tweens.add({ targets: ship, y: 140, angle: 4, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.add
      .particles(0, 0, TEX.spark, {
        follow: ship,
        followOffset: { x: -24, y: 8 },
        lifespan: 600,
        speed: { min: 40, max: 80 },
        angle: { min: 150, max: 210 },
        scale: { start: 0.8, end: 0 },
        alpha: { start: 0.8, end: 0 },
        tint: PAL.cyanHex,
        blendMode: Phaser.BlendModes.ADD,
        frequency: 40,
      })
      .setDepth(1);

    this.add
      .text(W / 2, 250, 'VOID DRIFTER', textStyle(72, PAL.cyan))
      .setOrigin(0.5)
      .setShadow(0, 0, PAL.cyan, 20, false, true);
    this.add.text(W / 2, 306, 'Survive five minutes. Silence the Void Heart.', textStyle(18, '#9fb3d9')).setOrigin(0.5);
    coinTotal(this, W / 2, 350);

    const play = makeButton(this, W / 2, 430, 'PLAY', () => this.scene.start('Game'));
    const shop = makeButton(this, W / 2, 498, 'SHOP', () => this.scene.start('Shop'));
    focusList(this, [play.item, shop.item]);

    this.add.text(W / 2, H - 40, 'Click, or ↑ ↓ and Enter', textStyle(14, '#7f93b8')).setOrigin(0.5);
  }
}
