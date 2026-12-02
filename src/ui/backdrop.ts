import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { PAL, TEX } from '../art/textures';
import { loadSave } from '../systems/save';
import { textStyle } from '../scenes/UIScene';

/** The drifting starfield floor behind the menus, dimmed so text reads on top. */
export function menuBackdrop(scene: Phaser.Scene) {
  const ground = scene.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, TEX.ground).setOrigin(0);
  scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x04030a, 0.45).setOrigin(0);
  scene.events.on('update', (_t: number, delta: number) => {
    ground.tilePositionX += delta * 0.012;
    ground.tilePositionY += delta * 0.006;
  });
}

/** Coin icon + banked total, centred on (x, y). Returns a refresh function. */
export function coinTotal(scene: Phaser.Scene, x: number, y: number, size = 20) {
  const icon = scene.add.image(0, 0, TEX.coin);
  const text = scene.add.text(0, 0, '', textStyle(size, PAL.yellow)).setOrigin(0, 0.5);
  const refresh = () => {
    text.setText(`${loadSave().coins}`);
    const D = 18; // visible coin disc; the texture is padded for its glow
    const w = D + 8 + text.width;
    icon.setPosition(x - w / 2 + D / 2, y);
    text.setPosition(icon.x + D / 2 + 8, y);
  };
  refresh();
  return refresh;
}
