import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { CARD_SLICE, PAL, TEX } from '../art/textures';
import { SFX, playSfx } from '../audio/sfx';
import { MAX_RANK, META_IDS, META_STATS, type MetaId } from '../data/meta';
import { buyRank, nextPrice } from '../systems/meta';
import { loadSave, updateSave } from '../systems/save';
import { coinTotal, menuBackdrop } from '../ui/backdrop';
import { type Focusable, focusList, makeButton } from '../ui/menu';
import { textStyle } from './UIScene';

const ICONS: Record<MetaId, string> = {
  maxHp: TEX.iconHull,
  damage: TEX.iconPowerCore,
  moveSpeed: TEX.iconThrusters,
  pickupRadius: TEX.iconTractorField,
  xpGain: TEX.iconUplink,
};

const CARD_W = 214;
const CARD_H = 320;
const CARD_STEP = 234;
const PIP_W = 22;
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Permanent upgrades bought with banked coins. Back (or Esc) returns to the title. */
export class ShopScene extends Phaser.Scene {
  private refreshCoins!: () => void;

  constructor() {
    super('Shop');
  }

  create() {
    const W = GAME_WIDTH;
    const H = GAME_HEIGHT;
    menuBackdrop(this);

    this.add.text(W / 2, 70, 'SHOP', textStyle(44, PAL.cyan)).setOrigin(0.5).setShadow(0, 0, PAL.cyan, 14, false, true);
    this.add.text(W / 2, 112, 'Permanent upgrades for every run', textStyle(16, '#9fb3d9')).setOrigin(0.5);
    this.refreshCoins = coinTotal(this, W / 2, 150, 22);

    const items: Focusable[] = META_IDS.map((id, i) => this.makeCard(id, W / 2 + (i - 2) * CARD_STEP, 372));
    const back = makeButton(this, W / 2, H - 110, 'BACK', () => this.scene.start('Menu'), 200);
    items.push(back.item);
    focusList(this, items);
    this.input.keyboard!.on('keydown-ESC', () => back.item.action());

    this.add.text(W / 2, H - 40, 'Click a card or press Enter to buy  ·  ← → choose  ·  Esc back', textStyle(14, '#7f93b8')).setOrigin(0.5);
  }

  private makeCard(id: MetaId, x: number, y: number): Focusable {
    const S = CARD_SLICE;
    const stat = META_STATS[id];
    const bg = this.add.nineslice(0, 0, TEX.card, undefined, CARD_W, CARD_H, S, S, S, S);
    const hi = this.add.nineslice(0, 0, TEX.cardHi, undefined, CARD_W, CARD_H, S, S, S, S).setVisible(false);
    const pips = Array.from({ length: MAX_RANK }, (_, k) =>
      this.add.rectangle((k - (MAX_RANK - 1) / 2) * (PIP_W + 6), 34, PIP_W, 8).setStrokeStyle(1.5, 0x38f2ff),
    );
    const total = this.add.text(0, 62, '', textStyle(14, '#9fb3d9')).setOrigin(0.5);
    const priceIcon = this.add.image(0, 118, TEX.coin);
    const price = this.add.text(0, 118, '', textStyle(20)).setOrigin(0, 0.5);
    const card = this.add.container(x, y, [
      bg,
      hi,
      this.add.image(0, -96, ICONS[id]).setScale(1.6),
      this.add.text(0, -34, stat.name, textStyle(20)).setOrigin(0.5),
      this.add.text(0, -6, `+${pct(stat.perRank)} ${stat.text}`, textStyle(15, '#dbe7ff')).setOrigin(0.5),
      ...pips,
      total,
      priceIcon,
      price,
    ]);

    const refresh = () => {
      const s = loadSave();
      const rank = s.ranks[id];
      pips.forEach((p, k) => p.setFillStyle(0x38f2ff, k < rank ? 1 : 0.08));
      total.setText(rank > 0 ? `Now +${pct(stat.perRank * rank)}` : 'Not owned');
      const cost = nextPrice(rank);
      priceIcon.setVisible(cost !== null);
      if (cost === null) {
        price.setText('MAXED').setColor(PAL.green).setOrigin(0.5).setX(0);
      } else {
        price.setText(`${cost}`).setColor(s.coins >= cost ? PAL.white : '#ff6b8e').setOrigin(0, 0.5);
        const w = 18 + 6 + price.width; // coin disc + gap + digits, centred together
        priceIcon.setX(-w / 2 + 9);
        price.setX(-w / 2 + 24);
      }
    };
    refresh();

    let shake: Phaser.Tweens.Tween | undefined;
    let lift: Phaser.Tweens.Tween | undefined;
    const buy = () => {
      const s = loadSave();
      const bought = buyRank(s.coins, s.ranks, id);
      if (!bought) {
        playSfx(SFX.deny);
        shake?.stop();
        card.x = x;
        shake = this.tweens.add({ targets: card, x: x + 6, duration: 45, yoyo: true, repeat: 2 });
        return;
      }
      updateSave(() => bought);
      playSfx(SFX.purchase);
      const pip = pips[bought.ranks[id] - 1];
      this.tweens.add({ targets: pip, scaleX: 1.35, scaleY: 1.8, duration: 90, yoyo: true });
      this.refreshCoins();
      this.events.emit('purchase'); // other cards re-check affordability
    };
    this.events.on('purchase', refresh);

    return {
      hit: bg,
      action: buy,
      setFocus: (on) => {
        hi.setVisible(on);
        lift?.stop();
        lift = this.tweens.add({ targets: card, y: on ? y - 8 : y, duration: 120, ease: 'Quad.Out' });
      },
    };
  }
}
