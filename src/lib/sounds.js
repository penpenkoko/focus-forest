import { createAudioPlayer } from 'expo-audio';
import { t } from './i18n';

// 集中中に流す環境音（assets/sounds の音はスクリプトで作ったもの。くり返してもつなぎ目が出ない）
export const FOCUS_SOUNDS = [
  { id: 'none', icon: 'volume-mute-outline', get name() { return t('なし', 'Off'); } },
  { id: 'rain', icon: 'rainy-outline', get name() { return t('雨', 'Rain'); }, source: require('../../assets/sounds/rain.wav') },
  { id: 'waves', icon: 'boat-outline', get name() { return t('波', 'Waves'); }, source: require('../../assets/sounds/waves.wav') },
  { id: 'stream', icon: 'water-outline', get name() { return t('小川', 'Stream'); }, source: require('../../assets/sounds/stream.wav') },
  { id: 'fire', icon: 'flame-outline', get name() { return t('焚き火', 'Campfire'); }, source: require('../../assets/sounds/fire.wav') },
  { id: 'white', icon: 'radio-outline', get name() { return t('ホワイトノイズ', 'White noise'); }, source: require('../../assets/sounds/white.wav') },
];

export function getFocusSound(id) {
  return FOCUS_SOUNDS.find((s) => s.id === id) ?? FOCUS_SOUNDS[0];
}

// タイマーが終わったときの音。seconds は1回分の長さ（くり返すときの間かく）
export const END_SOUNDS = [
  { id: 'off', icon: 'notifications-off-outline', get name() { return t('鳴らさない', 'Off'); } },
  { id: 'chime', icon: 'notifications-outline', get name() { return t('チャイム', 'Chime'); }, seconds: 1.8, source: require('../../assets/sounds/alarm-chime.wav') },
  { id: 'marimba', icon: 'musical-notes-outline', get name() { return t('マリンバ', 'Marimba'); }, seconds: 1.6, source: require('../../assets/sounds/alarm-marimba.wav') },
  { id: 'kalimba', icon: 'musical-note-outline', get name() { return t('カリンバ', 'Kalimba'); }, seconds: 2.0, source: require('../../assets/sounds/alarm-kalimba.wav') },
  { id: 'bell', icon: 'aperture-outline', get name() { return t('鐘', 'Temple bell'); }, seconds: 3.2, source: require('../../assets/sounds/alarm-bell.wav') },
  { id: 'birds', icon: 'leaf-outline', get name() { return t('小鳥', 'Birds'); }, seconds: 2.0, source: require('../../assets/sounds/alarm-birds.wav') },
  { id: 'digital', icon: 'alarm-outline', get name() { return t('デジタル', 'Digital'); }, seconds: 1.5, source: require('../../assets/sounds/alarm-digital.wav') },
];

// 設定から終わりの音をえらぶ（前の版の「チャイムを鳴らす」オフも引きつぐ）
export function getEndSound(settings) {
  const id = settings.endSound ?? (settings.endChime === false ? 'off' : 'chime');
  return END_SOUNDS.find((s) => s.id === id) ?? END_SOUNDS[1];
}

// 終わりの音を鳴らす。times 回くり返す
let endPlayer = null;
let endPlayerId = null;
let repeatTimers = [];
export function playEndSound(sound, times = 1, volume = 0.9) {
  stopEndSound();
  if (!sound?.source) return;
  try {
    if (endPlayerId !== sound.id) {
      endPlayer?.remove();
      endPlayer = createAudioPlayer(sound.source);
      endPlayerId = sound.id;
    }
    endPlayer.volume = volume;
    for (let i = 0; i < times; i++) {
      repeatTimers.push(
        setTimeout(() => {
          try {
            endPlayer.seekTo(0).catch(() => {});
            endPlayer.play();
          } catch {
            // 何もしない
          }
        }, i * sound.seconds * 1000)
      );
    }
  } catch {
    // 音が出せなくてもタイマーはそのまま動かす
  }
}

export function stopEndSound() {
  repeatTimers.forEach(clearTimeout);
  repeatTimers = [];
  try {
    endPlayer?.pause();
  } catch {
    // 何もしない
  }
}
