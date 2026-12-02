import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, MAX_ENEMIES, PLAYER_INVULN_MS, PLAYER_MAX_HP, RECYCLE_DIST } from '../config';
import { PAL, TEX } from '../art/textures';
import { SFX, type SfxKey, playSfx } from '../audio/sfx';
import { BOSS_NAMES, type EnemyKind } from '../data/enemies';
import { SWARM_SIZE, type WaveEvent } from '../data/waves';
import { moveVector, seekVector } from '../systems/movement';
import { type Enemy, EnemyPool } from '../systems/enemies';
import { type Bolt, PlasmaBolt } from '../systems/plasmaBolt';
import { ArcSlash } from '../systems/arcSlash';
import { OrbitDrones } from '../systems/orbitDrones';
import { NovaPulse } from '../systems/novaPulse';
import type { WeaponContext } from '../systems/weaponContext';
import { spawnPoint } from '../systems/spawner';
import { eventsBetween, hpScaleAt, phaseAt, pickKind } from '../systems/waves';
import type { AIContext } from '../systems/enemyAI';
import { EnemyShots, type Shot } from '../systems/enemyShots';
import { PickupPool } from '../systems/pickups';
import { GEM_MAX_ON_GROUND, MED_MAX_ON_GROUND, healedHp } from '../systems/heal';
import { type Levels, type Stats, type UpgradeId, computeStats, describeUpgrade, rollChoices, startingLevels } from '../systems/upgrades';
import { xpToNext } from '../systems/xp';
import { COIN_VALUE, WIN_BONUS } from '../data/meta';
import { type MetaBonus, metaBonus } from '../systems/meta';
import { loadSave, updateSave } from '../systems/save';
import type { GameOverData } from './GameOverScene';
import type { LevelUpData } from './LevelUpScene';
import type { UIScene } from './UIScene';

type MoveKeys = Record<'W' | 'A' | 'S' | 'D' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT', Phaser.Input.Keyboard.Key>;

export class GameScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Image;
  private ground!: Phaser.GameObjects.TileSprite;
  private trail!: Phaser.GameObjects.Particles.ParticleEmitter;
  private keys!: MoveKeys;
  private elapsedMs = 0;
  private moveTarget: Phaser.Math.Vector2 | null = null;
  private enemies!: EnemyPool;
  private plasmaBolt!: PlasmaBolt;
  private arcSlash!: ArcSlash;
  private orbitDrones!: OrbitDrones;
  private novaPulse!: NovaPulse;
  private weaponCtx!: WeaponContext;
  private facing = 0; // radians; last move direction, starts facing right
  private deathBurst!: Phaser.GameObjects.Particles.ParticleEmitter;
  private hitSparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  private shots!: EnemyShots;
  private aiCtx!: AIContext;
  private lanes!: Phaser.GameObjects.Image[];
  private bosses: Enemy[] = [];
  private spawnTimerMs = 0;
  private invulnUntil = 0;
  private kills = 0;
  private dead = false;
  private gems!: PickupPool;
  private meds!: PickupPool;
  private healFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  private levels!: Levels;
  private stats!: Stats;
  private xp = 0;
  private level = 1;
  private pendingLevelUps = 0;
  private bonus!: MetaBonus;
  private coins = 0;
  private banked = false;

  constructor() {
    super('Game');
  }

  create() {
    // Class field initialisers only run once; a retry re-runs create(), so reset run state here.
    this.elapsedMs = 0;
    this.spawnTimerMs = 0;
    this.invulnUntil = 0;
    this.kills = 0;
    this.dead = false;
    this.xp = 0;
    this.level = 1;
    this.pendingLevelUps = 0;
    this.facing = 0;
    this.bosses = [];
    this.coins = 0;
    this.banked = false;
    this.bonus = metaBonus(loadSave().ranks);
    const maxHp = Math.round(PLAYER_MAX_HP * (1 + this.bonus.maxHp));
    this.registry.set({ runTimeMs: 0, hp: maxHp, maxHp, xp: 0, xpNext: xpToNext(1), level: 1, boss: null, coins: 0 });

    // Endless floor: a screen-sized tile sprite pinned to the camera, scrolled with it.
    this.ground = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, TEX.ground).setOrigin(0).setScrollFactor(0);

    this.player = this.physics.add.image(0, 0, TEX.player).setDepth(10);
    const r = 14; // hitbox centred on the texture, whatever its size
    this.player.setCircle(r, this.player.width / 2 - r, this.player.height / 2 - r);

    this.trail = this.add.particles(0, 0, TEX.spark, {
      follow: this.player,
      lifespan: 380,
      speed: { min: 5, max: 25 },
      scale: { start: 0.55, end: 0 },
      alpha: { start: 0.55, end: 0 },
      tint: PAL.cyanHex,
      blendMode: Phaser.BlendModes.ADD,
      frequency: 35,
      emitting: false,
    });
    this.trail.setDepth(9);

    this.cameras.main.startFollow(this.player, true, 0.15, 0.15);

    this.enemies = new EnemyPool(this, MAX_ENEMIES);
    this.plasmaBolt = new PlasmaBolt(this);
    this.arcSlash = new ArcSlash(this);
    this.orbitDrones = new OrbitDrones(this);
    this.novaPulse = new NovaPulse(this);
    this.weaponCtx = {
      x: 0,
      y: 0,
      facing: 0,
      enemies: this.enemies,
      hit: (e, damage, fromX, fromY, sfx) => this.hitEnemy(e, damage, fromX, fromY, sfx),
    };
    this.gems = new PickupPool(this, GEM_MAX_ON_GROUND, TEX.gem, true);
    this.meds = new PickupPool(this, MED_MAX_ON_GROUND, TEX.med, false);
    // Pink motes rising around the body (from the centre they'd vanish against the bright suit).
    this.healFx = this.add.particles(0, 0, TEX.spark, {
      emitZone: { type: 'random', source: new Phaser.Geom.Circle(0, 0, 22) } as Phaser.Types.GameObjects.Particles.EmitZoneData,
      lifespan: 700,
      speedY: { min: -70, max: -25 },
      speedX: { min: -12, max: 12 },
      scale: { start: 0.9, end: 0 },
      alpha: { start: 0.9, end: 0 },
      tint: [0xff4f7a, 0xffd6e1],
      blendMode: Phaser.BlendModes.ADD,
      emitting: false,
    });
    this.healFx.setDepth(11);
    this.levels = startingLevels();
    this.applyStats();
    this.deathBurst = this.add.particles(0, 0, TEX.spark, {
      lifespan: 420,
      speed: { min: 40, max: 170 },
      scale: { start: 0.7, end: 0 },
      alpha: { start: 0.9, end: 0 },
      tint: [0xff4fd8, 0xffe3f8],
      blendMode: Phaser.BlendModes.ADD,
      emitting: false,
    });
    this.deathBurst.setDepth(7);
    this.hitSparks = this.add.particles(0, 0, TEX.spark, {
      lifespan: 220,
      speed: { min: 60, max: 180 },
      scale: { start: 0.45, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [0xffffff, 0xbfefff],
      blendMode: Phaser.BlendModes.ADD,
      emitting: false,
    });
    this.hitSparks.setDepth(12);

    this.shots = new EnemyShots(this);
    this.lanes = [0, 1].map(() => this.add.image(0, 0, TEX.lane).setOrigin(0, 0.5).setVisible(false).setDepth(4).setTint(0xff4a2f));
    this.aiCtx = {
      px: 0,
      py: 0,
      shoot: (x, y, angle, speed, damage, kind) => this.shots.fire(x, y, angle, speed, damage, kind),
      summon: (kind, x, y) => this.enemies.spawn(kind, x, y, hpScaleAt(this.elapsedMs / 1000)),
      lane: (x, y, angle, length, width, ms) => this.showLane(x, y, angle, length, width, ms),
      sfx: (key) => playSfx(key),
      announce: (text, color) => this.game.events.emit('banner', text, color),
    };

    this.physics.add.overlap(this.plasmaBolt.bolts, this.enemies.group, (b, e) => this.onBoltHit(b as Bolt, e as Enemy));
    this.physics.add.overlap(this.player, this.enemies.group, (_p, e) => this.hurtPlayer((e as Enemy).stats.contactDamage));
    this.physics.add.overlap(this.player, this.shots.group, (_p, s) => this.onShotHit(s as Shot));

    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as MoveKeys;

    // Click/tap-to-move. Paused scenes get no input, so clicks during Esc pause are ignored.
    this.moveTarget = null;
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.button !== 0) return; // left click or touch only
      if ((this.scene.get('UI') as UIScene).isOverHud(pointer.x, pointer.y)) return;
      this.moveTarget = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    });

    this.scene.launch('UI');
  }

  update(_time: number, delta: number) {
    if (this.dead) return;
    this.elapsedMs += delta;
    this.registry.set('runTimeMs', this.elapsedMs);

    const k = this.keys;
    let v = moveVector(k.A.isDown || k.LEFT.isDown, k.D.isDown || k.RIGHT.isDown, k.W.isDown || k.UP.isDown, k.S.isDown || k.DOWN.isDown);
    if (v.x !== 0 || v.y !== 0) {
      this.moveTarget = null; // keyboard overrides and cancels a click target
    } else if (this.moveTarget) {
      const t = this.moveTarget;
      const stepPx = (this.stats.moveSpeed * Math.max(delta, 1000 / 60)) / 1000;
      v = seekVector(this.player.x, this.player.y, t.x, t.y, stepPx);
      if (v.x === 0 && v.y === 0) {
        (this.player.body as Phaser.Physics.Arcade.Body).reset(t.x, t.y); // land exactly on it, velocity zeroed
        this.moveTarget = null;
      }
    }
    this.player.setVelocity(v.x * this.stats.moveSpeed, v.y * this.stats.moveSpeed);
    if (v.x !== 0) this.player.setFlipX(v.x < 0);
    if (v.x !== 0 || v.y !== 0) this.facing = Math.atan2(v.y, v.x);

    // Lean into horizontal movement; thruster puffs trail from the backpack.
    this.player.rotation = Phaser.Math.Linear(this.player.rotation, v.x * 0.12, 0.2);
    const moving = v.x !== 0 || v.y !== 0;
    this.trail.emitting = moving;
    this.trail.followOffset.set(this.player.flipX ? 12 : -12, 4);

    const cam = this.cameras.main;
    this.ground.setTilePosition(cam.scrollX, cam.scrollY);

    // Wave timeline: one-off events as their time passes, then steady spawns from the current phase.
    const tSec = this.elapsedMs / 1000;
    for (const ev of eventsBetween((this.elapsedMs - delta) / 1000, tSec)) this.runEvent(ev);
    const phase = phaseAt(tSec);
    this.spawnTimerMs += delta;
    while (this.spawnTimerMs >= phase.intervalMs) {
      this.spawnTimerMs -= phase.intervalMs;
      const p = this.offscreenPoint();
      this.enemies.spawn(pickKind(phase.mix, Math.random), p.x, p.y, hpScaleAt(tSec)); // null when the pool is full: skip
    }
    this.enemies.recycleFar(this.player.x, this.player.y, RECYCLE_DIST, () => this.offscreenPoint());
    this.aiCtx.px = this.player.x;
    this.aiCtx.py = this.player.y;
    this.enemies.update(delta, this.aiCtx);
    this.shots.update(delta);
    const ctx = this.weaponCtx;
    ctx.x = this.player.x;
    ctx.y = this.player.y;
    ctx.facing = this.facing;
    this.plasmaBolt.update(delta, ctx);
    this.arcSlash.update(delta, ctx);
    this.orbitDrones.update(delta, ctx);
    this.novaPulse.update(delta, ctx);

    const collected = this.gems.update(delta, this.player.x, this.player.y, this.stats.pickupRadius);
    if (collected > 0) {
      playSfx(SFX.pickup);
      this.gainXp(collected * (1 + this.bonus.xpGain));
    }
    // Medkits wait on the ground while HP is full, so none are wasted.
    const hp = this.registry.get('hp') as number;
    const maxHp = this.registry.get('maxHp') as number;
    const meds = this.meds.update(delta, this.player.x, this.player.y, this.stats.pickupRadius, hp < maxHp);
    if (meds > 0) {
      this.registry.set('hp', healedHp(hp, maxHp, meds));
      playSfx(SFX.heal);
      this.healFx.explode(18, this.player.x, this.player.y);
    }
    if (this.pendingLevelUps > 0) this.openLevelUp();

    const boss = this.bosses.find((b) => b.active && b.stats.boss);
    this.registry.set('boss', boss ? { name: BOSS_NAMES[boss.kind], hp: Math.max(0, boss.hp), maxHp: boss.maxHp } : null);
  }

  private offscreenPoint() {
    const cam = this.cameras.main;
    return spawnPoint(cam.midPoint.x, cam.midPoint.y, GAME_WIDTH, GAME_HEIGHT, Math.random() * Math.PI * 2);
  }

  private runEvent(ev: WaveEvent) {
    const t = hpScaleAt(this.elapsedMs / 1000);
    if (ev.kind === 'swarm') {
      // A full ring of swarmers just off-screen, all closing in at once.
      const cam = this.cameras.main;
      for (let i = 0; i < SWARM_SIZE; i++) {
        const p = spawnPoint(cam.midPoint.x, cam.midPoint.y, GAME_WIDTH, GAME_HEIGHT, (i * Math.PI * 2) / SWARM_SIZE);
        this.enemies.spawn('swarmer', p.x, p.y, t);
      }
      this.game.events.emit('banner', 'SWARM INCOMING', '#ff8a2f');
      playSfx(SFX.charge);
      return;
    }
    this.spawnBoss(ev.kind);
  }

  private spawnBoss(kind: EnemyKind) {
    // Bosses always get a slot: make room by retiring the farthest normal enemy if the pool is full.
    if (this.enemies.list.filter((e) => e.active).length >= MAX_ENEMIES) {
      const far = this.enemies.list
        .filter((e) => e.active && !e.stats.boss)
        .sort((a, b) => Phaser.Math.Distance.Between(b.x, b.y, this.player.x, this.player.y) - Phaser.Math.Distance.Between(a.x, a.y, this.player.x, this.player.y))[0];
      far?.disableBody(true, true);
    }
    const p = this.offscreenPoint();
    const boss = this.enemies.spawn(kind, p.x, p.y);
    if (!boss) return;
    this.bosses.push(boss);
    const text = kind === 'warden' ? 'A WARDEN APPROACHES' : 'THE VOID HEART AWAKENS';
    this.game.events.emit('banner', text, kind === 'warden' ? '#ff5a2f' : '#ff4fd8');
    playSfx(SFX.roar);
    this.cameras.main.shake(260, 0.004);
  }

  private showLane(x: number, y: number, angle: number, length: number, width: number, ms: number) {
    const lane = this.lanes.find((l) => !l.visible) ?? this.lanes[0];
    this.tweens.killTweensOf(lane);
    lane.setPosition(x, y).setRotation(angle).setDisplaySize(length, width).setVisible(true).setAlpha(0.25);
    this.tweens.add({ targets: lane, alpha: 0.85, duration: ms / 4, yoyo: true, repeat: 1, onComplete: () => lane.setVisible(false) });
  }

  private gainXp(amount: number) {
    this.xp += amount;
    while (this.xp >= xpToNext(this.level)) {
      this.xp -= xpToNext(this.level);
      this.level++;
      this.pendingLevelUps++; // several at once open back to back, one popup per frame
    }
    this.registry.set({ xp: this.xp, xpNext: xpToNext(this.level), level: this.level });
  }

  private openLevelUp() {
    const choices = rollChoices(this.levels, Math.random);
    if (choices.length === 0) {
      this.pendingLevelUps = 0; // everything is maxed
      return;
    }
    const data: LevelUpData = {
      level: this.level - this.pendingLevelUps + 1,
      choices: choices.map((id) => ({ id, ...describeUpgrade(id, this.levels, this.bonus) })),
      pick: (id) => this.applyUpgrade(id),
    };
    this.pendingLevelUps--;
    this.scene.launch('LevelUp', data);
    this.scene.pause();
  }

  private applyUpgrade(id: UpgradeId) {
    this.levels[id]++;
    this.applyStats();
  }

  private applyStats() {
    this.stats = computeStats(this.levels, this.bonus);
    this.plasmaBolt.stats = this.stats.plasmaBolt;
    this.arcSlash.stats = this.stats.arcSlash;
    this.orbitDrones.stats = this.stats.orbitDrones;
    this.novaPulse.stats = this.stats.novaPulse;
  }

  private onBoltHit(bolt: Bolt, enemy: Enemy) {
    if (!bolt.active || !enemy.active) return; // one bolt, one hit
    bolt.disableBody(true, true);
    this.hitEnemy(enemy, bolt.damage, bolt.x, bolt.y, SFX.hit);
  }

  /** The one place every weapon's damage lands: kills, XP gems, sparks and sounds. */
  private hitEnemy(enemy: Enemy, damage: number, fromX: number, fromY: number, sfx: SfxKey) {
    if (this.dead) return false;
    const killed = this.enemies.damage(enemy, damage, fromX, fromY);
    if (killed) {
      this.kills++;
      this.addCoins(COIN_VALUE[enemy.kind]);
      const boss = enemy.stats.boss;
      this.deathBurst.explode(boss ? 60 : 10, enemy.x, enemy.y);
      this.gems.dropBurst(enemy.x, enemy.y, enemy.stats.gems, boss ? 70 : 10);
      if (Math.random() < enemy.stats.medChance) this.meds.drop(enemy.x, enemy.y);
      playSfx(SFX.death);
      if (boss) {
        this.cameras.main.shake(300, 0.008);
        // The pool reuses this object for ordinary enemies, so it must leave the boss list now.
        this.bosses = this.bosses.filter((b) => b !== enemy);
      }
      if (enemy.kind === 'voidHeart') this.win();
      else if (enemy.kind === 'warden') this.game.events.emit('banner', 'WARDEN DOWN', '#38f2ff');
    } else {
      this.hitSparks.explode(4, enemy.x, enemy.y);
      playSfx(sfx);
    }
    return killed;
  }

  private onShotHit(shot: Shot) {
    if (!shot.active) return;
    shot.disableBody(true, true);
    this.hurtPlayer(shot.damage);
  }

  /** Contact and projectile damage share one i-frame window. */
  private hurtPlayer(damage: number) {
    if (this.dead || this.time.now < this.invulnUntil) return;
    this.invulnUntil = this.time.now + PLAYER_INVULN_MS;
    const hp = Math.max(0, (this.registry.get('hp') as number) - damage);
    this.registry.set('hp', hp);
    playSfx(SFX.hurt);
    this.cameras.main.shake(90, 0.004);
    this.player.setTint(0xff6b8e);
    this.tweens.add({
      targets: this.player,
      alpha: 0.35,
      duration: 75,
      yoyo: true,
      repeat: Math.floor(PLAYER_INVULN_MS / 150) - 1,
      onComplete: () => {
        if (!this.dead) this.player.clearTint().setAlpha(1);
      },
    });
    if (hp <= 0) this.die();
  }

  private die() {
    this.dead = true;
    this.player.setVelocity(0, 0).setTint(0xff2e4d);
    this.endRun(false);
  }

  private win() {
    this.dead = true; // the run is over either way: stop updates, keep the final frame on screen
    this.player.setVelocity(0, 0);
    playSfx(SFX.victory);
    this.addCoins(WIN_BONUS);
    this.endRun(true);
  }

  private addCoins(n: number) {
    this.coins += n;
    this.registry.set('coins', this.coins);
  }

  /** Adds this run's coins to the save, once, however the run ends. Returns the new banked total. */
  private bank() {
    if (!this.banked) {
      this.banked = true;
      return updateSave((s) => ({ coins: s.coins + this.coins })).coins;
    }
    return loadSave().coins;
  }

  /** Pause menu's Quit: the run's coins still count. */
  quitToMenu() {
    this.bank();
    this.scene.stop('UI');
    this.scene.start('Menu'); // stops this scene
  }

  private endRun(won: boolean) {
    this.trail.emitting = false;
    this.registry.set('boss', null);
    const data: GameOverData = { won, timeMs: this.elapsedMs, kills: this.kills, coins: this.coins, totalCoins: this.bank() };
    this.scene.launch('GameOver', data);
    this.scene.pause();
  }
}
