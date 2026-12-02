import Phaser from 'phaser';
import { generateHostileTextures, generateTextures } from '../art/textures';
import { registerSfx } from '../audio/sfx';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  // Real art or audio goes here later, loaded under the TEX / SFX keys; it then overrides the generated version.
  // preload() {}

  create() {
    generateTextures(this);
    generateHostileTextures(this);
    registerSfx(this.game);
    this.scene.start('Game');
  }
}
