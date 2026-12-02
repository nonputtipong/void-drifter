import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { BAR_SLICE, PAL, TEX } from '../art/textures';
import { SFX, isMuted, playSfx, toggleMute } from '../audio/sfx';
import { updateSave } from '../systems/save';
import { focusList, makeButton } from '../ui/menu';
import type { GameScene } from './GameScene';

const FONT = 'ui-monospace, Menlo, Consolas, monospace';

type HudElement = Phaser.GameObjects.Text | Phaser.GameObjects.NineSlice | Phaser.GameObjects.Image;

export function textStyle(size: number, color: string = PAL.white): Phaser.Types.GameObjects.Text.TextStyle {
  return { fontFamily: FONT, fontSize: `${size}px`, color, stroke: '#05040c', strokeThickness: 4 };
}

/** Neon glow on a text. Padding gives the blur room; without it Phaser clips the glow to a hard rectangle. */
export function glowText(text: Phaser.GameObjects.Text, color: string, blur: number) {
  return text.setPadding(Math.ceil(blur * 1.5)).setShadow(0, 0, color, blur, false, true);
}

export function formatRunTime(ms: number) {
  const secs = Math.floor(ms / 1000);
  return `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
}

/** HUD drawn on top of the Game scene. Also owns pause (Esc) and mute (M), since a paused scene gets no input. */
export class UIScene extends Phaser.Scene {
  private timer!: Phaser.GameObjects.Text;
  private hpText!: Phaser.GameObjects.Text;
  private setHp!: (ratio: number) => void;
  private setXp!: (ratio: number) => void;
  private levelText!: Phaser.GameObjects.Text;
  private bossName!: Phaser.GameObjects.Text;
  private bossBar!: Phaser.GameObjects.NineSlice[];
  private setBossHp!: (ratio: number) => void;
  private banner!: Phaser.GameObjects.Text;
  private mutedTag!: Phaser.GameObjects.Text;
  private coinText!: Phaser.GameObjects.Text;
  private pauseLayer: Phaser.GameObjects.Container | null = null;
  private pauseMenu: { destroy: () => void } | null = null;
  private hud: HudElement[] = [];

  constructor() {
    super('UI');
  }

  /**
   * True if a screen point is over a visible HUD element; the Game scene ignores those clicks.
   * A bounds check, not interactive objects: Phaser's cross-scene capture also swallows the
   * click after the pointer leaves a HUD element (the "out" event counts as captured).
   */
  isOverHud(x: number, y: number) {
    return this.hud.some((o) => o.visible && o.alpha > 0 && o.getBounds().contains(x, y));
  }

  create() {
    const W = GAME_WIDTH;

    // XP bar across the top.
    this.setXp = this.makeBar(16, 12, W - 32, PAL.xp);
    this.levelText = this.add.text(W - 24, 22, '', textStyle(12)).setOrigin(1, 0.5);

    this.setHp = this.makeBar(16, 40, 220, PAL.hp);
    this.hpText = this.add.text(26, 50, '', textStyle(12)).setOrigin(0, 0.5);

    // Coins counted this run, banked when it ends.
    this.add.image(26, 76, TEX.coin);
    this.coinText = this.add.text(42, 76, '0', textStyle(14, PAL.yellow)).setOrigin(0, 0.5);

    this.timer = this.add.text(W / 2, 58, '00:00', textStyle(30)).setOrigin(0.5);
    glowText(this.timer, PAL.cyan, 10);

    this.mutedTag = this.add.text(W - 16, 50, 'MUTED', textStyle(12, PAL.magenta)).setOrigin(1, 0.5);
    this.mutedTag.setVisible(isMuted());

    const hint = this.add
      .text(W / 2, GAME_HEIGHT - 28, 'Click or WASD / Arrows move  ·  Esc pause  ·  M mute', textStyle(14, '#9fb3d9'))
      .setOrigin(0.5);
    this.tweens.add({ targets: hint, alpha: 0, delay: 6000, duration: 1200 });

    // Boss HP bar under the timer, only while a boss is alive.
    const bossW = 460;
    const before = this.children.list.length;
    this.setBossHp = this.makeBar((W - bossW) / 2, 100, bossW, 0xff3d8a);
    this.bossBar = this.children.list.slice(before) as Phaser.GameObjects.NineSlice[];
    this.bossName = this.add.text(W / 2, 92, '', textStyle(13, '#ffb3d9')).setOrigin(0.5, 1);

    this.hud = this.children.list.slice() as HudElement[];

    // Event banners (boss arrivals, swarm): fade in, hold, fade out. Not part of the HUD hit area.
    this.banner = this.add.text(W / 2, 168, '', textStyle(34)).setOrigin(0.5).setAlpha(0);
    this.game.events.on('banner', this.showBanner, this);
    this.events.once('shutdown', () => this.game.events.off('banner', this.showBanner, this));

    this.pauseLayer = null;
    this.pauseMenu = null;

    const kb = this.input.keyboard!;
    kb.on('keydown-ESC', () => {
      if (!this.isOverlayOpen()) this.togglePause();
    });
    kb.on('keydown-M', () => {
      const muted = toggleMute();
      this.mutedTag.setVisible(muted);
      updateSave(() => ({ muted }));
      playSfx(SFX.uiClick); // audible only when unmuting
    });
    if (import.meta.env.DEV) {
      kb.on('keydown-G', () => {
        if (this.isOverlayOpen()) return;
        if (!this.scene.isPaused('Game')) this.togglePause();
        this.scene.launch('Preview');
      });
    }
  }

  update() {
    this.timer.setText(formatRunTime(this.registry.get('runTimeMs') as number));

    const hp = this.registry.get('hp') as number;
    const maxHp = this.registry.get('maxHp') as number;
    this.setHp(hp / maxHp);
    this.hpText.setText(`HP ${hp}/${maxHp}`);

    this.setXp((this.registry.get('xp') as number) / (this.registry.get('xpNext') as number));
    this.levelText.setText(`LV ${this.registry.get('level')}`);
    this.coinText.setText(`${this.registry.get('coins')}`);

    const boss = this.registry.get('boss') as { name: string; hp: number; maxHp: number } | null;
    this.bossName.setVisible(!!boss);
    this.bossBar.forEach((b) => b.setVisible(!!boss));
    if (boss) {
      this.bossName.setText(boss.name);
      this.setBossHp(boss.hp / boss.maxHp);
    }
  }

  private showBanner(text: string, color: string) {
    this.tweens.killTweensOf(this.banner);
    glowText(this.banner.setText(text).setColor(color), color, 14).setAlpha(0).setScale(0.9);
    this.tweens.chain({
      targets: this.banner,
      tweens: [
        { alpha: 1, scale: 1, duration: 260, ease: 'Back.Out' },
        { alpha: 1, duration: 1700 },
        { alpha: 0, duration: 500 },
      ],
    });
  }

  /** Esc pause and the dev gallery stay out of the way of these overlays (which pause Game themselves). */
  private isOverlayOpen() {
    return ['Preview', 'GameOver', 'LevelUp'].some((k) => this.scene.isActive(k));
  }

  private togglePause() {
    if (this.scene.isPaused('Game')) {
      this.scene.resume('Game');
      // Built per pause and destroyed after, so no hidden interactive objects sit over the game.
      this.pauseMenu?.destroy();
      this.pauseLayer?.destroy();
      this.pauseLayer = this.pauseMenu = null;
      playSfx(SFX.uiClick);
      return;
    }
    this.scene.pause('Game');
    playSfx(SFX.uiClick);
    const W = GAME_WIDTH;
    const H = GAME_HEIGHT;
    const resume = makeButton(this, W / 2, H / 2 + 20, 'RESUME', () => this.togglePause());
    const quit = makeButton(this, W / 2, H / 2 + 88, 'QUIT TO MENU', () => (this.scene.get('Game') as GameScene).quitToMenu());
    this.pauseLayer = this.add.container(0, 0, [
      this.add.rectangle(0, 0, W, H, 0x04030a, 0.6).setOrigin(0),
      glowText(this.add.text(W / 2, H / 2 - 70, 'PAUSED', textStyle(48, PAL.cyan)).setOrigin(0.5), PAL.cyan, 14),
      resume.container,
      quit.container,
      this.add.text(W / 2, H / 2 + 150, 'Quitting keeps the coins from this run', textStyle(14, '#7f93b8')).setOrigin(0.5),
    ]);
    this.pauseMenu = focusList(this, [resume.item, quit.item]);
  }

  /** A frame + tinted fill; returns a setter taking a 0..1 ratio. */
  private makeBar(x: number, y: number, width: number, tint: number) {
    const S = BAR_SLICE;
    this.add.nineslice(x, y, TEX.barFrame, undefined, width, 20, S, S, S, S).setOrigin(0);
    const inner = width - 6;
    const fill = this.add.nineslice(x + 3, y + 3, TEX.barFill, undefined, inner, 14, S, S, S, S).setOrigin(0).setTint(tint);
    return (ratio: number) => {
      const w = Math.round(inner * Phaser.Math.Clamp(ratio, 0, 1));
      fill.setVisible(w >= 2 * S); // nine-slice can't shrink below its two corners
      if (w >= 2 * S) fill.setSize(w, 14);
    };
  }
}
