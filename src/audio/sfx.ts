import Phaser from 'phaser';
import { SFX, renderSfx, type SfxKey } from './synth';

export { SFX, type SfxKey };

/**
 * All game audio goes through this module: one place for volume and mute.
 * Sounds are baked into the audio cache under their SFX key, so a real audio
 * file loaded under the same key in BootScene.preload() replaces them.
 */
let sound: Phaser.Sound.BaseSoundManager | undefined;

export function registerSfx(game: Phaser.Game) {
  sound = game.sound;
  // shortcut: procedural sounds need Web Audio; on HTML5-audio-only browsers the game is silent
  if (!(game.sound instanceof Phaser.Sound.WebAudioSoundManager)) return;
  const ctx = game.sound.context;
  for (const key of Object.values(SFX)) {
    if (game.cache.audio.exists(key)) continue;
    const data = renderSfx(key, ctx.sampleRate);
    const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buffer.copyToChannel(data, 0);
    game.cache.audio.add(key, buffer);
  }
}

/** Minimum gap between two plays of the same sound, so dozens of hits in one frame don't stack into a roar. */
const MIN_GAP_MS: Partial<Record<SfxKey, number>> = {
  [SFX.hit]: 45,
  [SFX.death]: 35,
  [SFX.pickup]: 30,
  [SFX.zap]: 50,
  [SFX.uiClick]: 30, // a button that also toggles pause would otherwise click twice
};
const lastPlayedAt = new Map<SfxKey, number>();

/** Plays a sound with slight random pitch so repeats don't sound robotic. */
export function playSfx(key: SfxKey, detune = Phaser.Math.Between(-40, 40)) {
  if (!sound || !sound.game.cache.audio.exists(key)) return;
  const now = performance.now();
  if (now - (lastPlayedAt.get(key) ?? -Infinity) < (MIN_GAP_MS[key] ?? 0)) return;
  lastPlayedAt.set(key, now);
  sound.play(key, { detune });
}

export function setVolume(volume: number) {
  if (sound) sound.volume = Phaser.Math.Clamp(volume, 0, 1);
}

// Kept here, not read back from Phaser: its Web Audio mute getter lags the setter (gain is scheduled on the audio thread).
let muted = false;

export function isMuted() {
  return muted;
}

export function setMuted(on: boolean) {
  muted = on;
  if (sound) sound.mute = on;
}

export function toggleMute() {
  setMuted(!muted);
  return muted;
}
