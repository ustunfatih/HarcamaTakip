import { createUISFX, type PlayOptions, type UISFXPlayer, type CueName } from 'uisfx';

const SOUND_ENABLED_KEY = 'harcama-takip:sound-enabled';
const SOUND_PACK = 'minimal' as const;
const SOUND_VOLUME = 0.28;

let player: UISFXPlayer | null = null;
let audioUnlocked = false;

const readStoredSoundPreference = (): boolean => {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(SOUND_ENABLED_KEY) !== 'false';
  } catch {
    return true;
  }
};

const getPlayer = (): UISFXPlayer | null => {
  if (typeof window === 'undefined') return null;
  if (!player) {
    player = createUISFX({
      pack: SOUND_PACK,
      volume: SOUND_VOLUME,
      enabled: readStoredSoundPreference(),
      maxVoices: 4,
    });
  }
  return player;
};

export const getUISoundEnabled = (): boolean => readStoredSoundPreference();

export const setUISoundEnabled = (enabled: boolean): void => {
  try {
    window.localStorage.setItem(SOUND_ENABLED_KEY, String(enabled));
  } catch {
    // Audio should remain usable when storage is unavailable.
  }

  const currentPlayer = getPlayer();
  if (!currentPlayer) return;
  if (!enabled) currentPlayer.stopAll();
  currentPlayer.setEnabled(enabled);
};

/**
 * Play a semantic cue from a trusted interaction handler. The first call is
 * synchronous so mobile browsers can unlock Web Audio without autoplay.
 */
export const playUISound = (cue: CueName, options?: PlayOptions) => {
  const currentPlayer = getPlayer();
  if (!currentPlayer || !currentPlayer.isEnabled()) return null;

  const playback = currentPlayer.play(cue, options);
  if (playback) {
    audioUnlocked = true;
  } else if (!audioUnlocked) {
    void currentPlayer.unlock().then((unlocked) => {
      audioUnlocked = unlocked;
    });
  }
  return playback;
};

export const disposeUISounds = async (): Promise<void> => {
  if (!player) return;
  const currentPlayer = player;
  player = null;
  audioUnlocked = false;
  await currentPlayer.destroy();
};
