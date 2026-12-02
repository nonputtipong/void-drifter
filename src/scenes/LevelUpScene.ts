import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { CARD_SLICE, PAL, TEX } from '../art/textures';
import { SFX, playSfx } from '../audio/sfx';
import type { UpgradeId, describeUpgrade } from '../systems/upgrades';
import { textStyle } from './UIScene';

export type Choice = { id: UpgradeId } & ReturnType<typeof describeUpgrade>;
export type LevelUpData = { level: number; choices: Choice[]; pick: (id: UpgradeId) => void };

const ICONS: Record<UpgradeId, { key: string; scale: number }> = {
  plasmaBolt: { key: TEX.iconPlasmaBolt, scale: 1.6 },
  arcSlash: { key: TEX.iconArcSlash, scale: 1.6 },
  orbitDrones: { key: TEX.iconOrbitDrones, scale: 1.6 },
  novaPulse: { key: TEX.iconNovaPulse, scale: 1.6 },
  powerCore: { key: TEX.iconPowerCore, scale: 1.6 },
  thrusters: { key: TEX.iconThrusters, scale: 1.6 },
  overclock: { key: TEX.iconOverclock, scale: 1.6 },
  tractorField: { key: TEX.iconTractorField, scale: 1.6 },
};

const CARD_W = 260;
const CARD_H = 330;
const CARD_STEP = 300;
const ACCEPT_INPUT_AFTER_MS = 400; // a click-to-move click or held key mustn't pick a card by accident

/**
 * Pick-one-of-three popup. The Game scene pauses itself and launches this; picking calls
 * data.pick(), resumes Game and closes. Cards are interactive, so a click on one is captured
 * here and never reaches the Game scene's click-to-move.
 */
export class LevelUpScene extends Phaser.Scene {
  private cards: { bg: Phaser.GameObjects.NineSlice; hi: Phaser.GameObjects.NineSlice }[] = [];
  private selected = 0;
  private accepting = false;
  private done = false;

  constructor() {
    super('LevelUp');
  }

  create(data: LevelUpData) {
    this.cards = [];
    this.selected = 0;
    this.accepting = false;
    this.done = false;
    const W = GAME_WIDTH;
    const H = GAME_HEIGHT;

    this.add.rectangle(0, 0, W, H, 0x04030a, 0.62).setOrigin(0);
    this.add
      .text(W / 2, 112, `LEVEL ${data.level}`, textStyle(44, PAL.cyan))
      .setOrigin(0.5)
      .setShadow(0, 0, PAL.cyan, 14, false, true);
    this.add.text(W / 2, 160, 'Choose an upgrade', textStyle(16, '#9fb3d9')).setOrigin(0.5);
    const hint = this.add
      .text(W / 2, H - 52, 'Click a card  ·  1 2 3  ·  ← → then Enter', textStyle(14, '#9fb3d9'))
      .setOrigin(0.5)
      .setAlpha(0.4);

    const n = data.choices.length;
    data.choices.forEach((c, i) => {
      const card = this.makeCard(c, i);
      card.setPosition(W / 2 + (i - (n - 1) / 2) * CARD_STEP, H / 2 + 30);
      card.setAlpha(0).setScale(0.92);
      this.tweens.add({ targets: card, alpha: 1, scale: 1, duration: 220, delay: i * 60, ease: 'Back.Out' });
    });
    this.select(0);
    playSfx(SFX.levelUp);

    const choose = (i: number) => {
      if (!this.accepting || this.done || i >= n) return;
      this.done = true;
      playSfx(SFX.uiClick);
      data.pick(data.choices[i].id);
      this.scene.resume('Game');
      this.scene.stop();
    };
    this.time.delayedCall(ACCEPT_INPUT_AFTER_MS, () => {
      this.accepting = true;
      hint.setAlpha(1);
    });

    this.cards.forEach(({ bg }, i) => {
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerover', () => this.select(i));
      bg.on('pointerdown', () => choose(i));
    });

    const kb = this.input.keyboard!;
    (['ONE', 'TWO', 'THREE'] as const).forEach((k, i) => kb.on(`keydown-${k}`, () => choose(i)));
    const move = (d: number) => this.select((this.selected + d + n) % n);
    kb.on('keydown-LEFT', () => move(-1));
    kb.on('keydown-A', () => move(-1));
    kb.on('keydown-RIGHT', () => move(1));
    kb.on('keydown-D', () => move(1));
    kb.on('keydown-ENTER', () => choose(this.selected));
    kb.on('keydown-SPACE', () => choose(this.selected));
  }

  private select(i: number) {
    this.selected = i;
    this.cards.forEach(({ hi }, j) => hi.setVisible(j === i));
  }

  private makeCard(c: Choice, i: number) {
    const S = CARD_SLICE;
    const bg = this.add.nineslice(0, 0, TEX.card, undefined, CARD_W, CARD_H, S, S, S, S);
    const hi = this.add.nineslice(0, 0, TEX.cardHi, undefined, CARD_W, CARD_H, S, S, S, S).setVisible(false);
    this.cards.push({ bg, hi });
    const icon = ICONS[c.id];
    const isNew = c.levelText === 'NEW';
    const items = [
      bg,
      hi,
      this.add.text(-CARD_W / 2 + 18, -CARD_H / 2 + 16, `${i + 1}`, textStyle(18, PAL.cyan)),
      this.add.text(CARD_W / 2 - 18, -CARD_H / 2 + 20, c.kind, textStyle(11, '#7f93b8')).setOrigin(1, 0),
      this.add.image(0, -72, icon.key).setScale(icon.scale),
      this.add.text(0, 12, c.name, textStyle(24)).setOrigin(0.5),
      this.add.text(0, 46, c.levelText, textStyle(16, isNew ? PAL.green : PAL.cyan)).setOrigin(0.5),
      this.add
        .text(0, 96, c.effect, { ...textStyle(18, '#dbe7ff'), align: 'center', wordWrap: { width: CARD_W - 40 } })
        .setOrigin(0.5),
    ];
    return this.add.container(0, 0, items);
  }
}
