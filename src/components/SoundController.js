import { useEffect, useRef } from 'react';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useStudy } from '../state/StudyContext';
import { getEndSound, getFocusSound, playEndSound } from '../lib/sounds';

// 画面には何も出さない。集中しているあいだ環境音を流し、時間になったらチャイムを鳴らす
export default function SoundController() {
  const { timer, stopwatch, settings, timerEndedAt } = useStudy();
  const player = useRef(null);
  const playerId = useRef(null);

  useEffect(() => {
    // マナーモードでも鳴らす・ほかのアプリの音楽とまぜられる・画面を消しても流れつづける
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers', shouldPlayInBackground: true }).catch(() => {});
    return () => {
      player.current?.remove();
    };
  }, []);

  const focusing =
    (settings.timerStyle === 'stopwatch' && stopwatch.status === 'running') ||
    (settings.timerStyle !== 'stopwatch' && timer.status === 'running' && (timer.mode === 'work' || settings.soundInBreak));
  const sound = getFocusSound(settings.focusSound);
  const volume = settings.soundVolume ?? 0.6;

  useEffect(() => {
    try {
      if (!focusing || !sound.source) {
        player.current?.pause();
        return;
      }
      if (playerId.current !== sound.id) {
        player.current?.remove();
        player.current = createAudioPlayer(sound.source);
        player.current.loop = true;
        playerId.current = sound.id;
      }
      player.current.volume = volume;
      player.current.play();
    } catch {
      // 音が出せなくてもタイマーはそのまま動かす
    }
  }, [focusing, sound.id, sound.source, volume]);

  // タイマーが終わったら、設定でえらんだ音を鳴らす
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!timerEndedAt) return;
    playEndSound(getEndSound(settings), settings.endRepeat ?? 1);
    // 時間になったときだけ鳴らす（設定を変えただけでは鳴らさない）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerEndedAt]);

  return null;
}
