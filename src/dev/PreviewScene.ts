import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { TEX } from '../art/textures';
import { SFX, playSfx } from '../audio/sfx';

const FONT = 'ui-monospace, Menlo, Consolas, monospace';

/**
 * Dev-only asset gallery (press G in a dev build): shows every texture at 1x and 3x,
 * a crowd sample to judge readability, and plays each sound with the key shown next to it.
 * Exists because M1 has no enemies, bolts or gems in play yet.
 */
export class PreviewScene extends Phaser.Scene {
  constructor() {
    super('Preview');
  }

  create() {
    const label = (x: number, y: number, s: string, size = 12) =>
      this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color: '#cfe3ff' }).setOrigin(0.5, 0);

    this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, TEX.ground).setOrigin(0);
    this.add.rectangle(0, 0, GAME_WIDTH, 300, 0x04030a, 0.7).setOrigin(0);
    label(GAME_WIDTH / 2, 12, 'ASSET PREVIEW  ·  G to close  ·  press a key to play its sound', 16);

    const sprites = [TEX.player, TEX.drifter, TEX.swarmer, TEX.brute, TEX.bolt, TEX.gem, TEX.spark];
    sprites.forEach((key, i) => {
      const x = 110 + i * 175;
      this.add.image(x - 45, 130, key);
      this.add.image(x + 25, 130, key).setScale(3);
      label(x, 210, key);
    });

    const keys = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'ZERO', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U'];
    const shown = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U'];
    const sounds = Object.values(SFX).slice(0, keys.length);
    const names = sounds.map((k, i) => `${shown[i]} ${k.replace('sfx_', '')}`);
    label(GAME_WIDTH / 2, 236, names.slice(0, 8).join('   '), 13);
    label(GAME_WIDTH / 2, 256, names.slice(8).join('   '), 13);
    sounds.forEach((key, i) => this.input.keyboard!.on(`keydown-${keys[i]}`, () => playSfx(key)));

    // Crowd sample: how a dense mix of enemies reads around the player, with gems and bolts.
    const rand = new Phaser.Math.RandomDataGenerator(['crowd']);
    const cx = GAME_WIDTH / 2;
    const cy = 510;
    for (let i = 0; i < 18; i++) this.add.image(cx + rand.between(-300, 300), cy + rand.between(-150, 170), TEX.gem);
    for (let i = 0; i < 140; i++) {
      const a = rand.angle() * Phaser.Math.DEG_TO_RAD;
      const r = rand.between(70, 330);
      const key = rand.weightedPick([TEX.drifter, TEX.drifter, TEX.swarmer, TEX.brute]);
      const img = this.add.image(cx + Math.cos(a) * r * 1.6, cy + Math.sin(a) * r * 0.55, key);
      if (key === TEX.swarmer) img.setRotation(a + Math.PI); // swarmers point at the player
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      this.add.image(cx + Math.cos(a) * 55, cy + Math.sin(a) * 40, TEX.bolt).setRotation(a);
    }
    this.add.image(cx, cy, TEX.player);

    this.input.keyboard!.on('keydown-G', () => this.scene.stop());
  }
}
