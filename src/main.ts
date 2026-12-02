import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './config';
import { PAL } from './art/textures';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';
import { GameOverScene } from './scenes/GameOverScene';
import { LevelUpScene } from './scenes/LevelUpScene';
import { MenuScene } from './scenes/MenuScene';
import { ShopScene } from './scenes/ShopScene';
import { PreviewScene } from './dev/PreviewScene';

const game = new Phaser.Game({
  type: Phaser.WEBGL, // nine-slice HUD bars and tints need WebGL
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: PAL.bg,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { debug: false } },
  scene: [BootScene, MenuScene, ShopScene, GameScene, UIScene, LevelUpScene, GameOverScene, ...(import.meta.env.DEV ? [PreviewScene] : [])],
});

if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
