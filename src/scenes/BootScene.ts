import Phaser from 'phaser';
import { generateHostileTextures, generateMetaTextures, generateTextures } from '../art/textures';
import { registerSfx, setMuted } from '../audio/sfx';
import { loadSave } from '../systems/save';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  // Real art or audio goes here later, loaded under the TEX / SFX keys; it then overrides the generated version.
  // preload() {}

  create() {
    generateTextures(this);
    generateHostileTextures(this);
    generateMetaTextures(this);
    registerSfx(this.game);
    setMuted(loadSave().muted);
    this.scene.start('Menu');
  }
}
