import { Capacitor } from '@capacitor/core';
import { audioCueManifest, audioLoopManifest, CueTrackKey, getGameplayLoopKey, LoopTrackKey } from './data/audioManifest';

const AUDIO_STORAGE_KEY = 'layer-sweep-audio-enabled-v1';

interface AudioDebugTrackState {
  duration: number | null;
  readyState: number;
}

export interface AudioDebugState {
  enabled: boolean;
  userActivated: boolean;
  desiredLoopTrack: string | null;
  activeLoopTrack: string | null;
  activeCue: string | null;
  tracks: Record<string, AudioDebugTrackState>;
}

export class AudioManager {
  private readonly loopTracks: Record<LoopTrackKey, HTMLAudioElement>;
  private readonly cueTracks: Record<CueTrackKey, HTMLAudioElement>;
  private enabled: boolean;
  private userActivated = false;
  private desiredLoopTrack: LoopTrackKey | null = null;
  private activeLoopTrack: LoopTrackKey | null = null;
  private activeCueName: CueTrackKey | null = null;
  private activeCueAudio: HTMLAudioElement | null = null;
  private readonly eagerPreloadEnabled = !(Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android');

  constructor() {
    this.enabled = this.loadEnabled();
    this.loopTracks = this.createAudioMap(audioLoopManifest);
    this.cueTracks = this.createAudioMap(audioCueManifest);
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  handleUserGesture(): void {
    if (!this.userActivated) {
      this.userActivated = true;
    }

    void this.syncLoopTrack();
  }

  toggleEnabled(): boolean {
    this.enabled = !this.enabled;
    this.saveEnabled();

    if (!this.enabled) {
      this.stopCue();
      this.pauseAllLoops();
    } else {
      void this.syncLoopTrack();
    }

    return this.enabled;
  }

  enterMenu(): void {
    this.stopCue();
    this.setDesiredLoopTrack('menu');
  }

  enterStage(stageIndex: number, urgent: boolean): void {
    this.stopCue();
    this.setDesiredLoopTrack(urgent ? 'danger' : getGameplayLoopKey(stageIndex));
  }

  syncStageLoop(stageIndex: number, urgent: boolean): void {
    this.setDesiredLoopTrack(urgent ? 'danger' : getGameplayLoopKey(stageIndex));
  }

  enterResultClear(): void {
    this.stopCue();
    this.setDesiredLoopTrack(null);
    this.playCue('resultClear');
  }

  enterResultFail(): void {
    this.stopCue();
    this.setDesiredLoopTrack(null);
    this.playCue('resultFail');
  }

  playContinueAndResume(stageIndex: number, urgent: boolean): void {
    this.playCue('continue');
    this.setDesiredLoopTrack(urgent ? 'danger' : getGameplayLoopKey(stageIndex));
  }

  getDebugState(): AudioDebugState {
    const tracks: Record<string, AudioDebugTrackState> = {};

    for (const [key, audio] of Object.entries(this.loopTracks)) {
      tracks[key] = {
        duration: Number.isFinite(audio.duration) ? Number(audio.duration.toFixed(2)) : null,
        readyState: audio.readyState
      };
    }

    for (const [key, audio] of Object.entries(this.cueTracks)) {
      tracks[key] = {
        duration: Number.isFinite(audio.duration) ? Number(audio.duration.toFixed(2)) : null,
        readyState: audio.readyState
      };
    }

    return {
      enabled: this.enabled,
      userActivated: this.userActivated,
      desiredLoopTrack: this.desiredLoopTrack,
      activeLoopTrack: this.activeLoopTrack,
      activeCue: this.activeCueName,
      tracks
    };
  }

  private createAudioMap<T extends string>(manifest: Record<T, { url: string; volume: number; loop: boolean }>): Record<T, HTMLAudioElement> {
    const result = {} as Record<T, HTMLAudioElement>;

    for (const key of Object.keys(manifest) as T[]) {
      const definition = manifest[key];
      const audio = new Audio(definition.url);
      audio.preload = this.eagerPreloadEnabled ? 'auto' : 'none';
      audio.loop = definition.loop;
      audio.volume = definition.volume;
      if (this.eagerPreloadEnabled) {
        audio.load();
      }
      result[key] = audio;
    }

    return result;
  }

  private loadEnabled(): boolean {
    if (typeof window === 'undefined' || !window.localStorage) {
      return true;
    }

    try {
      const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
      return raw === null ? true : raw !== '0';
    } catch {
      return true;
    }
  }

  private saveEnabled(): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }

    try {
      window.localStorage.setItem(AUDIO_STORAGE_KEY, this.enabled ? '1' : '0');
    } catch {
      // Ignore storage failures and keep runtime state only.
    }
  }

  private setDesiredLoopTrack(track: LoopTrackKey | null): void {
    if (this.desiredLoopTrack === track) {
      return;
    }

    this.desiredLoopTrack = track;
    void this.syncLoopTrack();
  }

  private async syncLoopTrack(): Promise<void> {
    if (!this.enabled || !this.userActivated || !this.desiredLoopTrack) {
      this.pauseAllLoops();
      return;
    }

    const targetKey = this.desiredLoopTrack;
    const targetAudio = this.loopTracks[targetKey];

    for (const [key, audio] of Object.entries(this.loopTracks) as Array<[LoopTrackKey, HTMLAudioElement]>) {
      if (key === targetKey) {
        continue;
      }

      if (!audio.paused) {
        audio.pause();
      }
    }

    if (this.activeLoopTrack !== targetKey) {
      targetAudio.currentTime = 0;
    }

    this.activeLoopTrack = targetKey;

    try {
      await targetAudio.play();
    } catch {
      // Browser autoplay or decode issues should not break gameplay.
    }
  }

  private playCue(key: CueTrackKey): void {
    if (!this.enabled || !this.userActivated) {
      return;
    }

    this.stopCue();

    const source = this.cueTracks[key];
    const cue = source.cloneNode(true) as HTMLAudioElement;
    cue.volume = source.volume;
    cue.preload = 'auto';
    this.activeCueName = key;
    this.activeCueAudio = cue;
    cue.addEventListener(
      'ended',
      () => {
        if (this.activeCueAudio === cue) {
          this.activeCueAudio = null;
          this.activeCueName = null;
        }
      },
      { once: true }
    );

    void cue.play().catch(() => {
      if (this.activeCueAudio === cue) {
        this.activeCueAudio = null;
        this.activeCueName = null;
      }
    });
  }

  private stopCue(): void {
    if (!this.activeCueAudio) {
      this.activeCueName = null;
      return;
    }

    this.activeCueAudio.pause();
    this.activeCueAudio.currentTime = 0;
    this.activeCueAudio = null;
    this.activeCueName = null;
  }

  private pauseAllLoops(): void {
    for (const audio of Object.values(this.loopTracks)) {
      if (!audio.paused) {
        audio.pause();
      }
    }

    this.activeLoopTrack = null;
  }
}

