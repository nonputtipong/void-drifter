import Phaser from 'phaser';

/**
 * Every sprite in the game is looked up by one of these keys.
 * To swap in real art, load a file under the same key in BootScene.preload():
 * generateTextures() skips any key that already exists.
 */
export const TEX = {
  player: 'player',
  drifter: 'enemy_drifter',
  swarmer: 'enemy_swarmer',
  brute: 'enemy_brute',
  bolt: 'proj_bolt',
  gem: 'xp_gem',
  spark: 'fx_spark',
  ground: 'ground_tile',
  barFrame: 'ui_bar_frame',
  barFill: 'ui_bar_fill',
  card: 'ui_card',
  cardHi: 'ui_card_highlight',
  iconPowerCore: 'icon_power_core',
  iconThrusters: 'icon_thrusters',
  iconOverclock: 'icon_overclock',
  iconTractorField: 'icon_tractor_field',
  slash: 'fx_slash',
  drone: 'weapon_drone',
  ring: 'fx_ring',
  iconPlasmaBolt: 'icon_plasma_bolt',
  iconArcSlash: 'icon_arc_slash',
  iconOrbitDrones: 'icon_orbit_drones',
  iconNovaPulse: 'icon_nova_pulse',
  spitter: 'enemy_spitter',
  warden: 'boss_warden',
  voidHeart: 'boss_void_heart',
  spit: 'proj_spit',
  orb: 'proj_orb',
  lane: 'fx_lane',
  coin: 'ui_coin',
  med: 'pickup_med',
  iconHull: 'icon_hull_plating',
  iconUplink: 'icon_data_uplink',
} as const;

/** Friendly things are cool colours (cyan/green), hostile things are warm (magenta/orange/red). */
export const PAL = {
  bg: '#07060f',
  cyan: '#38f2ff',
  white: '#eaf6ff',
  green: '#2bff88',
  magenta: '#ff4fd8',
  orange: '#ff8a2f',
  red: '#ff2e4d',
  yellow: '#ffd34d',
  violet: '#b07bff',
  amber: '#ffb02e',
  ember: '#ff5a2f',
  hotPink: '#ff3d8a',
  ice: '#dff9ff',
  blue: '#4d8bff',
  iceHex: 0xbdf3ff,
  blueHex: 0x4d8bff,
  violetHex: 0xb07bff,
  hp: 0xff4f7a,
  xp: 0x38f2ff,
  cyanHex: 0x38f2ff,
} as const;

/** Slice size (px) of the bar textures, for nineslice. */
export const BAR_SLICE = 6;
/** Slice size (px) of the level-up card textures. */
export const CARD_SLICE = 16;
/** Outer radius (px) the slash and ring textures are drawn at; weapons scale by radius / this. */
export const SLASH_TEX_RADIUS = 114;
export const RING_TEX_RADIUS = 112;

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

/** `pad` adds transparent margin on every side so glows fade out instead of being clipped at the edge. */
function canvasTex(scene: Phaser.Scene, key: string, w: number, h: number, draw: Draw, pad = 8) {
  if (scene.textures.exists(key)) return; // real art loaded under this key wins
  const tex = scene.textures.createCanvas(key, w + pad * 2, h + pad * 2)!;
  const ctx = tex.getContext();
  ctx.translate(pad, pad);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  draw(ctx, w, h);
  tex.refresh();
}

function glow(ctx: CanvasRenderingContext2D, color: string, blur: number) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function noGlow(ctx: CanvasRenderingContext2D) {
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
}

function softDot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, `${color}00`); // fade to the same colour at zero alpha, not to black (avoids dark fringes)
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Deterministic RNG so the ground looks the same every run. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateTextures(scene: Phaser.Scene) {
  // Player: astronaut seen from the side, facing right (flipX for left).
  canvasTex(scene, TEX.player, 56, 56, (ctx) => {
    softDot(ctx, 28, 30, 26, PAL.cyan, 0.22);
    // backpack
    glow(ctx, PAL.cyan, 4);
    ctx.fillStyle = '#16264a';
    ctx.strokeStyle = PAL.cyan;
    ctx.lineWidth = 1.5;
    roundRect(ctx, 11, 22, 10, 18, 3);
    ctx.fill();
    ctx.stroke();
    // suit body
    ctx.fillStyle = '#cfdcf5';
    roundRect(ctx, 17, 29, 20, 16, 6);
    ctx.fill();
    ctx.stroke();
    // boots
    noGlow(ctx);
    ctx.fillStyle = '#7d8db3';
    roundRect(ctx, 19, 42, 7, 5, 2);
    ctx.fill();
    roundRect(ctx, 29, 42, 7, 5, 2);
    ctx.fill();
    // helmet
    glow(ctx, PAL.cyan, 8);
    ctx.fillStyle = '#eef4ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(28, 22, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // visor
    noGlow(ctx);
    const v = ctx.createLinearGradient(28, 14, 40, 30);
    v.addColorStop(0, '#0c1c40');
    v.addColorStop(1, '#1a5a9e');
    ctx.fillStyle = v;
    roundRect(ctx, 27, 15, 12, 13, 5);
    ctx.fill();
    // visor highlight
    ctx.strokeStyle = 'rgba(180,250,255,0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(31, 18);
    ctx.lineTo(35, 18);
    ctx.stroke();
  });

  // Drifter: slow ghost-like blob, magenta, one eye.
  canvasTex(scene, TEX.drifter, 34, 34, (ctx) => {
    const cx = 17;
    const top = 17;
    ctx.beginPath();
    ctx.arc(cx, top, 11, Math.PI, 0);
    ctx.lineTo(cx + 11, 27);
    // wavy bottom edge: three bumps
    for (let i = 0; i < 3; i++) {
      const x0 = cx + 11 - (i * 22) / 3;
      ctx.quadraticCurveTo(x0 - 22 / 6, 31, x0 - 22 / 3, 27);
    }
    ctx.closePath();
    const f = ctx.createRadialGradient(cx, 16, 2, cx, 18, 14);
    f.addColorStop(0, '#6a1475');
    f.addColorStop(1, '#2a0733');
    ctx.fillStyle = f;
    glow(ctx, PAL.magenta, 6);
    ctx.strokeStyle = PAL.magenta;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    noGlow(ctx);
    // eye
    glow(ctx, '#ffd0f4', 4);
    ctx.fillStyle = '#ffe3f8';
    ctx.beginPath();
    ctx.arc(cx + 3, 17, 3.6, 0, Math.PI * 2);
    ctx.fill();
    noGlow(ctx);
    ctx.fillStyle = '#2a0733';
    ctx.beginPath();
    ctx.arc(cx + 4, 17, 1.6, 0, Math.PI * 2);
    ctx.fill();
  });

  // Swarmer: small fast arrowhead pointing right (rotate to its velocity).
  canvasTex(scene, TEX.swarmer, 26, 26, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(22, 13);
    ctx.lineTo(5, 5);
    ctx.lineTo(9, 13);
    ctx.lineTo(5, 21);
    ctx.closePath();
    ctx.fillStyle = '#3d1004';
    glow(ctx, PAL.orange, 6);
    ctx.strokeStyle = PAL.orange;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    noGlow(ctx);
    glow(ctx, '#ffe066', 4);
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(15, 13, 2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Brute: big armoured octagon, red, two eyes.
  canvasTex(scene, TEX.brute, 50, 50, (ctx) => {
    const oct = (r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = Math.PI / 8 + (i * Math.PI) / 4;
        const x = 25 + Math.cos(a) * r;
        const y = 25 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    };
    oct(19);
    const f = ctx.createRadialGradient(25, 22, 3, 25, 25, 20);
    f.addColorStop(0, '#5a0d1c');
    f.addColorStop(1, '#22040b');
    ctx.fillStyle = f;
    glow(ctx, PAL.red, 7);
    ctx.strokeStyle = PAL.red;
    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();
    noGlow(ctx);
    oct(12);
    ctx.strokeStyle = 'rgba(255,46,77,0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    glow(ctx, '#ffb43a', 5);
    ctx.fillStyle = '#ffcf5a';
    for (const x of [20, 30]) {
      ctx.beginPath();
      ctx.arc(x, 23, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Plasma bolt: white-hot capsule with cyan glow, pointing right.
  canvasTex(scene, TEX.bolt, 26, 14, (ctx) => {
    glow(ctx, PAL.cyan, 7);
    ctx.fillStyle = PAL.cyan;
    roundRect(ctx, 4, 4, 18, 6, 3);
    ctx.fill();
    noGlow(ctx);
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, 9, 5.5, 12, 3, 1.5);
    ctx.fill();
  });

  // XP gem: green diamond with a lighter facet.
  canvasTex(scene, TEX.gem, 18, 20, (ctx) => {
    const g = ctx.createLinearGradient(4, 2, 14, 18);
    g.addColorStop(0, '#9dffc8');
    g.addColorStop(0.5, PAL.green);
    g.addColorStop(1, '#0a8f4a');
    ctx.beginPath();
    ctx.moveTo(9, 2);
    ctx.lineTo(15, 10);
    ctx.lineTo(9, 18);
    ctx.lineTo(3, 10);
    ctx.closePath();
    ctx.fillStyle = g;
    glow(ctx, PAL.green, 6);
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = '#d9ffe9';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.moveTo(9, 4);
    ctx.lineTo(12, 9);
    ctx.lineTo(9, 10);
    ctx.closePath();
    ctx.fill();
  });

  // Spark: soft white dot, tinted at use (trails, hit sparks, death bursts).
  canvasTex(scene, TEX.spark, 16, 16, (ctx) => softDot(ctx, 8, 8, 8, '#ffffff', 1));

  // Ground: seamless 512px tile (large, so the repeat isn't obvious), deliberately low contrast so entities pop.
  canvasTex(scene, TEX.ground, 512, 512, (ctx, w, h) => {
    const rand = mulberry32(7);
    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, w, h);
    // soft colour patches, drawn at wrapped offsets so the tile seams match
    for (let i = 0; i < 12; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 50 + rand() * 90;
      const col = i % 2 ? '#1a1240' : '#0f1a3a';
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) softDot(ctx, x + dx, y + dy, r, col, 0.55);
    }
    // dust specks
    for (let i = 0; i < 3600; i++) {
      ctx.fillStyle = `rgba(150,140,255,${0.04 + rand() * 0.08})`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 1, 1);
    }
    // craters, kept away from the edges so they never get cut by the seam
    for (let i = 0; i < 7; i++) {
      const x = 40 + rand() * (w - 80);
      const y = 40 + rand() * (h - 80);
      const r = 5 + rand() * 14;
      ctx.fillStyle = 'rgba(3,2,10,0.55)';
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(70,60,140,0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(x, y + 1, r, r * 0.7, 0, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    }
    // grid crosses every 64px: a faint sense of motion when the camera scrolls
    ctx.strokeStyle = 'rgba(90,80,180,0.28)';
    ctx.lineWidth = 1;
    for (let x = 32; x < w; x += 64) {
      for (let y = 32; y < h; y += 64) {
        ctx.beginPath();
        ctx.moveTo(x - 3, y + 0.5);
        ctx.lineTo(x + 4, y + 0.5);
        ctx.moveTo(x + 0.5, y - 3);
        ctx.lineTo(x + 0.5, y + 4);
        ctx.stroke();
      }
    }
    // a few glowing mineral glints
    for (let i = 0; i < 9; i++) {
      const x = 12 + rand() * (w - 24);
      const y = 12 + rand() * (h - 24);
      const col = i % 2 ? '#c06bff' : '#5ef0ff';
      softDot(ctx, x, y, 5, col, 0.35);
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.7;
      ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
      ctx.globalAlpha = 1;
    }
  }, 0);

  // UI bars: small nine-slice textures; the fill is white so it can be tinted per bar.
  canvasTex(scene, TEX.barFrame, 32, 20, (ctx) => {
    ctx.fillStyle = 'rgba(8,6,22,0.85)';
    ctx.strokeStyle = 'rgba(190,210,255,0.55)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, 1, 1, 30, 18, 6);
    ctx.fill();
    ctx.stroke();
  }, 0);
  canvasTex(scene, TEX.barFill, 32, 14, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 14);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#a8a8a8');
    ctx.fillStyle = g;
    roundRect(ctx, 0, 0, 32, 14, 5);
    ctx.fill();
  }, 0);

  // Level-up cards: nine-slice panels, normal and highlighted (selected / hovered).
  canvasTex(scene, TEX.card, 64, 64, (ctx) => {
    ctx.fillStyle = 'rgba(12,10,32,0.94)';
    ctx.strokeStyle = 'rgba(120,200,255,0.4)';
    ctx.lineWidth = 2;
    roundRect(ctx, 4, 4, 56, 56, 12);
    ctx.fill();
    ctx.stroke();
  }, 0);
  canvasTex(scene, TEX.cardHi, 64, 64, (ctx) => {
    ctx.fillStyle = 'rgba(16,26,56,0.97)';
    roundRect(ctx, 4, 4, 56, 56, 12);
    ctx.fill();
    glow(ctx, PAL.cyan, 6);
    ctx.strokeStyle = PAL.cyan;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }, 0);

  // Passive icons, 40px, one colour each so cards read at a glance.
  canvasTex(scene, TEX.iconPowerCore, 40, 40, (ctx) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 6 + (i * Math.PI) / 3;
      ctx.lineTo(20 + Math.cos(a) * 17, 20 + Math.sin(a) * 17);
    }
    ctx.closePath();
    ctx.fillStyle = '#2a2208';
    glow(ctx, PAL.yellow, 6);
    ctx.strokeStyle = PAL.yellow;
    ctx.lineWidth = 2.5;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.moveTo(23, 7);
    ctx.lineTo(13, 22);
    ctx.lineTo(19, 22);
    ctx.lineTo(16, 33);
    ctx.lineTo(27, 17);
    ctx.lineTo(21, 17);
    ctx.closePath();
    ctx.fill();
  });
  canvasTex(scene, TEX.iconThrusters, 40, 40, (ctx) => {
    glow(ctx, PAL.cyan, 6);
    ctx.strokeStyle = PAL.cyan;
    ctx.lineWidth = 3.5;
    [10, 19, 28].forEach((y, i) => {
      ctx.globalAlpha = 1 - i * 0.3;
      ctx.beginPath();
      ctx.moveTo(8, y + 8);
      ctx.lineTo(20, y);
      ctx.lineTo(32, y + 8);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  });
  canvasTex(scene, TEX.iconOverclock, 40, 40, (ctx) => {
    ctx.fillStyle = '#1d1233';
    glow(ctx, PAL.violet, 6);
    ctx.strokeStyle = PAL.violet;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(20, 20, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    noGlow(ctx);
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(20 + Math.cos(a) * 11, 20 + Math.sin(a) * 11);
      ctx.lineTo(20 + Math.cos(a) * 14, 20 + Math.sin(a) * 14);
      ctx.stroke();
    }
    ctx.strokeStyle = '#efe4ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(20, 20);
    ctx.lineTo(27, 11);
    ctx.stroke();
    ctx.fillStyle = '#efe4ff';
    ctx.beginPath();
    ctx.arc(20, 20, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });
  canvasTex(scene, TEX.iconTractorField, 40, 40, (ctx) => {
    // field lines above the magnet
    ctx.strokeStyle = PAL.green;
    ctx.lineWidth = 1.5;
    [6, 11].forEach((r, i) => {
      ctx.globalAlpha = 0.8 - i * 0.35;
      ctx.beginPath();
      ctx.arc(20, 12, r, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    // U magnet, opening upward
    glow(ctx, PAL.green, 6);
    ctx.lineCap = 'butt';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(10, 14);
    ctx.lineTo(10, 24);
    ctx.arc(20, 24, 10, Math.PI, 0, true);
    ctx.lineTo(30, 14);
    ctx.stroke();
    noGlow(ctx);
    ctx.strokeStyle = '#eafff2';
    ctx.beginPath();
    ctx.moveTo(10, 14);
    ctx.lineTo(10, 18);
    ctx.moveTo(30, 14);
    ctx.lineTo(30, 18);
    ctx.stroke();
  });

  // Arc Slash crescent, pointing right, white so it can be tinted. Outer edge spans ±70°; the inner edge
  // is a larger, offset circle, so the blade is thickest in the middle and tapers to points.
  canvasTex(scene, TEX.slash, 256, 256, (ctx) => {
    ctx.translate(128, 128);
    crescent(ctx, SLASH_TEX_RADIUS, 0.3);
    const g = ctx.createRadialGradient(0, 0, SLASH_TEX_RADIUS * 0.62, 0, 0, SLASH_TEX_RADIUS);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.38)');
    g.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = g;
    glow(ctx, '#ffffff', 8);
    ctx.fill();
    noGlow(ctx);
    // crisp leading edge
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, SLASH_TEX_RADIUS - 1, -1.15, 1.15);
    ctx.stroke();
  }, 0);

  // Orbit drone: a four-bladed spinner, electric blue with a white hub.
  canvasTex(scene, TEX.drone, 28, 28, (ctx) => {
    ctx.translate(14, 14);
    glow(ctx, PAL.blue, 6);
    for (let k = 0; k < 4; k++) {
      ctx.save();
      ctx.rotate((k * Math.PI) / 2);
      ctx.beginPath();
      ctx.moveTo(0, -2.5);
      ctx.quadraticCurveTo(7, -6, 13, -1);
      ctx.lineTo(11, 2.5);
      ctx.quadraticCurveTo(6, 0.5, 0, 2.5);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, 0, 13, 0);
      g.addColorStop(0, '#cfe0ff');
      g.addColorStop(1, PAL.blue);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
    }
    noGlow(ctx);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PAL.blue;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  });

  // Shockwave ring (Nova Pulse, and the faint Orbit Drones path), white so it can be tinted.
  canvasTex(scene, TEX.ring, 256, 256, (ctx) => {
    ctx.translate(128, 128);
    const fill = ctx.createRadialGradient(0, 0, RING_TEX_RADIUS * 0.45, 0, 0, RING_TEX_RADIUS);
    fill.addColorStop(0, 'rgba(255,255,255,0)');
    fill.addColorStop(1, 'rgba(255,255,255,0.22)');
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(0, 0, RING_TEX_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    glow(ctx, '#ffffff', 9);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
  }, 0);

  // Weapon card icons, in the passive-icon style: 40px, one colour per weapon.
  canvasTex(scene, TEX.iconPlasmaBolt, 40, 40, (ctx) => {
    ctx.translate(20, 20);
    ctx.rotate(-Math.PI / 6);
    ctx.strokeStyle = PAL.cyan;
    ctx.lineWidth = 2;
    [-6, 0, 6].forEach((y, i) => {
      ctx.globalAlpha = i === 1 ? 0.7 : 0.4;
      ctx.beginPath();
      ctx.moveTo(-17, y);
      ctx.lineTo(-7 + (i === 1 ? 2 : 0), y);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    glow(ctx, PAL.cyan, 7);
    ctx.fillStyle = PAL.cyan;
    roundRect(ctx, -5, -4.5, 21, 9, 4.5);
    ctx.fill();
    noGlow(ctx);
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, 0, -2, 14, 4, 2);
    ctx.fill();
  });
  canvasTex(scene, TEX.iconArcSlash, 40, 40, (ctx) => {
    // The crescent spans x = 0.34R..R from its centre, so shift it left to sit optically centred.
    ctx.translate(20 - 24 * 0.67, 20);
    crescent(ctx, 24, 0.38);
    const g = ctx.createRadialGradient(0, 0, 12, 0, 0, 24);
    g.addColorStop(0, 'rgba(223,249,255,0.35)');
    g.addColorStop(1, PAL.ice);
    ctx.fillStyle = g;
    glow(ctx, PAL.cyan, 5);
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 23.3, -1.1, 1.1);
    ctx.stroke();
  });
  canvasTex(scene, TEX.iconOrbitDrones, 40, 40, (ctx) => {
    ctx.translate(20, 20);
    ctx.strokeStyle = PAL.blue;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#cfe0ff';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    glow(ctx, PAL.blue, 6);
    for (let k = 0; k < 3; k++) {
      const a = -Math.PI / 2 + (k * Math.PI * 2) / 3;
      ctx.save();
      ctx.translate(Math.cos(a) * 13, Math.sin(a) * 13);
      ctx.rotate(a + Math.PI / 4);
      ctx.fillStyle = PAL.blue;
      ctx.fillRect(-4, -4, 8, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.5, -1.5, 3, 3);
      ctx.restore();
    }
  });
  canvasTex(scene, TEX.iconNovaPulse, 40, 40, (ctx) => {
    ctx.translate(20, 20);
    glow(ctx, PAL.violet, 6);
    ctx.strokeStyle = PAL.violet;
    [17, 11.5].forEach((r, i) => {
      ctx.globalAlpha = i === 0 ? 0.55 : 0.9;
      ctx.lineWidth = i === 0 ? 2 : 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    // four-point star at the centre
    ctx.fillStyle = '#f1eaff';
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const r = k % 2 === 0 ? 6.5 : 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  });
}

/** Hostile art for M4: spitter, both bosses, their projectiles and the Warden's charge lane. */
export function generateHostileTextures(scene: Phaser.Scene) {
  // Spitter: amber orb with a glowing mouth, facing right (rotated toward the player).
  canvasTex(scene, TEX.spitter, 34, 34, (ctx) => {
    ctx.translate(17, 17);
    // two little fins at the back
    ctx.fillStyle = '#3a2203';
    ctx.strokeStyle = PAL.amber;
    ctx.lineWidth = 1.5;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-8, s * 6);
      ctx.lineTo(-16, s * 11);
      ctx.lineTo(-11, s * 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    const f = ctx.createRadialGradient(-3, -3, 2, 0, 0, 12);
    f.addColorStop(0, '#6b3e06');
    f.addColorStop(1, '#2a1702');
    ctx.fillStyle = f;
    glow(ctx, PAL.amber, 6);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // mouth: a glowing ring with a dark throat
    glow(ctx, '#ffe08a', 6);
    ctx.fillStyle = '#ffd36b';
    ctx.beginPath();
    ctx.arc(5, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    noGlow(ctx);
    ctx.fillStyle = '#2a1702';
    ctx.beginPath();
    ctx.arc(6, 0, 2.4, 0, Math.PI * 2);
    ctx.fill();
  });

  // Warden (mini-boss): an armoured wedge pointing right, the way it charges, with one big eye.
  canvasTex(scene, TEX.warden, 80, 80, (ctx) => {
    ctx.translate(40, 40);
    const hull = () => {
      ctx.beginPath();
      ctx.moveTo(34, 0); // prow
      ctx.lineTo(10, -26);
      ctx.lineTo(-22, -30);
      ctx.lineTo(-32, -14);
      ctx.lineTo(-26, 0);
      ctx.lineTo(-32, 14);
      ctx.lineTo(-22, 30);
      ctx.lineTo(10, 26);
      ctx.closePath();
    };
    hull();
    const f = ctx.createLinearGradient(-30, 0, 34, 0);
    f.addColorStop(0, '#1f0603');
    f.addColorStop(1, '#5a1407');
    ctx.fillStyle = f;
    glow(ctx, PAL.ember, 10);
    ctx.strokeStyle = PAL.ember;
    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();
    noGlow(ctx);
    // armour seams
    ctx.strokeStyle = 'rgba(255,90,47,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-14, -26);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-14, 26);
    ctx.moveTo(10, -26);
    ctx.lineTo(18, -9);
    ctx.moveTo(10, 26);
    ctx.lineTo(18, 9);
    ctx.stroke();
    // eye
    glow(ctx, '#ffcf5a', 10);
    ctx.fillStyle = '#ffcf5a';
    ctx.beginPath();
    ctx.ellipse(10, 0, 9, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    noGlow(ctx);
    ctx.fillStyle = '#3a0c02';
    ctx.beginPath();
    ctx.ellipse(12, 0, 2.6, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Void Heart (final boss): a spiked magenta corona around a dark shell and a red core with a slit eye.
  canvasTex(scene, TEX.voidHeart, 120, 120, (ctx) => {
    ctx.translate(60, 60);
    const spikes = 14;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i * Math.PI) / spikes;
      const r = i % 2 === 0 ? 54 : 42;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = '#2a0630';
    glow(ctx, PAL.magenta, 12);
    ctx.strokeStyle = PAL.magenta;
    ctx.lineWidth = 2.5;
    ctx.fill();
    ctx.stroke();
    noGlow(ctx);
    // shell
    ctx.fillStyle = '#12020f';
    ctx.strokeStyle = 'rgba(255,79,216,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // core
    const core = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    core.addColorStop(0, '#ffd1dc');
    core.addColorStop(0.35, PAL.red);
    core.addColorStop(1, '#4a0614');
    glow(ctx, PAL.red, 14);
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    noGlow(ctx);
    // slit pupil
    ctx.fillStyle = '#16010a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.2, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Spitter glob: amber blob with a hot core.
  canvasTex(scene, TEX.spit, 20, 20, (ctx) => {
    softDot(ctx, 10, 10, 10, PAL.amber, 0.95);
    ctx.fillStyle = '#fff1c4';
    ctx.beginPath();
    ctx.arc(10, 10, 3.8, 0, Math.PI * 2);
    ctx.fill();
  });

  // Boss orb: hot-pink ring with a white centre, readable against magenta enemies.
  canvasTex(scene, TEX.orb, 18, 18, (ctx) => {
    softDot(ctx, 9, 9, 9, PAL.hotPink, 0.85);
    glow(ctx, PAL.hotPink, 4);
    ctx.strokeStyle = '#ffd0e2';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(9, 9, 5, 0, Math.PI * 2);
    ctx.stroke();
    noGlow(ctx);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(9, 9, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Charge lane: white, tinted at use; strongest near the attacker, with bright edges. Origin at its left end.
  canvasTex(scene, TEX.lane, 64, 16, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0.12)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 2, 64, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(0, 1, 64, 1.5);
    ctx.fillRect(0, 13.5, 64, 1.5);
  }, 0);
}

/** The Arc Slash crescent outline at outer radius R, pointing right, centred on the origin. */
function crescent(ctx: CanvasRenderingContext2D, R: number, thickness: number) {
  const outer = (70 * Math.PI) / 180;
  // Inner edge: a circle through both tips and through (R - thickness·R, 0), so the blade is thickest mid-arc.
  const tipX = R * Math.cos(outer);
  const tipY = R * Math.sin(outer);
  const midX = R * (1 - thickness);
  const cx = (tipX * tipX + tipY * tipY - midX * midX) / (2 * (tipX - midX));
  const r = midX - cx;
  const inner = Math.atan2(tipY, tipX - cx);
  ctx.beginPath();
  ctx.arc(0, 0, R, -outer, outer);
  ctx.arc(cx, 0, r, inner, -inner, true);
  ctx.closePath();
}

/** M5 meta art: the coin, the medkit, and Shop icons for the two stats that have no passive icon to share. */
export function generateMetaTextures(scene: Phaser.Scene) {
  // Medkit: a small ice-white case with an HP-pink cross, so it reads as health (and never as a green XP gem).
  canvasTex(scene, TEX.med, 20, 20, (ctx) => {
    const hp = '#ff4f7a';
    const body = ctx.createLinearGradient(0, 2, 0, 18);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(1, '#c9d9ee');
    glow(ctx, hp, 7);
    ctx.fillStyle = body;
    roundRect(ctx, 2, 3, 16, 15, 4);
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = hp;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // handle on top
    ctx.strokeStyle = '#ffd6e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(7, 3);
    ctx.lineTo(7, 1);
    ctx.lineTo(13, 1);
    ctx.lineTo(13, 3);
    ctx.stroke();
    ctx.fillStyle = hp;
    ctx.fillRect(8.5, 6, 3, 9);
    ctx.fillRect(5.5, 9, 9, 3);
  });

  // Coin: a gold disc with a hexagonal inner rim, a crisp edge and a small highlight.
  canvasTex(scene, TEX.coin, 20, 20, (ctx) => {
    ctx.translate(10, 10);
    const g = ctx.createLinearGradient(-8, -8, 8, 8);
    g.addColorStop(0, '#fff0a8');
    g.addColorStop(0.5, PAL.yellow);
    g.addColorStop(1, '#c77a12');
    glow(ctx, PAL.amber, 5);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = '#7a4306';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 6 + (i * Math.PI) / 3;
      ctx.lineTo(Math.cos(a) * 5, Math.sin(a) * 5);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(-3, -3.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }, 6);

  // Hull Plating: a shield in HP pink with a plus.
  canvasTex(scene, TEX.iconHull, 40, 40, (ctx) => {
    const hp = '#ff4f7a';
    ctx.beginPath();
    ctx.moveTo(20, 4);
    ctx.lineTo(33, 9);
    ctx.quadraticCurveTo(33, 27, 20, 36);
    ctx.quadraticCurveTo(7, 27, 7, 9);
    ctx.closePath();
    ctx.fillStyle = '#2e0c18';
    glow(ctx, hp, 6);
    ctx.strokeStyle = hp;
    ctx.lineWidth = 2.5;
    ctx.fill();
    ctx.stroke();
    noGlow(ctx);
    ctx.fillStyle = '#ffe1ea';
    ctx.fillRect(18, 12, 4, 15);
    ctx.fillRect(12.5, 17.5, 15, 4);
  });

  // Data Uplink: an XP-cyan diamond with a rising chevron above it.
  canvasTex(scene, TEX.iconUplink, 40, 40, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(20, 13);
    ctx.lineTo(30, 24);
    ctx.lineTo(20, 35);
    ctx.lineTo(10, 24);
    ctx.closePath();
    ctx.fillStyle = '#082a33';
    glow(ctx, PAL.cyan, 6);
    ctx.strokeStyle = PAL.cyan;
    ctx.lineWidth = 2.5;
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(13, 9);
    ctx.lineTo(20, 4);
    ctx.lineTo(27, 9);
    ctx.stroke();
    noGlow(ctx);
    ctx.fillStyle = '#e6fdff';
    ctx.beginPath();
    ctx.moveTo(20, 18);
    ctx.lineTo(25, 24);
    ctx.lineTo(20, 30);
    ctx.lineTo(15, 24);
    ctx.closePath();
    ctx.fill();
  });
}
