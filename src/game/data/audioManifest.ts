export interface AudioTrackDefinition {
  url: string;
  volume: number;
  loop: boolean;
}

export const audioLoopManifest = {
  menu: {
    url: new URL('../../../sound/The_Cozy_Game_s_Unfolding.mp3', import.meta.url).href,
    volume: 0.42,
    loop: true
  },
  stageA: {
    url: new URL('../../../sound/Pixel_Bloom_Serenade.mp3', import.meta.url).href,
    volume: 0.48,
    loop: true
  },
  stageB: {
    url: new URL('../../../sound/Sunstone_Serenade.mp3', import.meta.url).href,
    volume: 0.48,
    loop: true
  },
  stageC: {
    url: new URL('../../../sound/Zenith_Bloom.mp3', import.meta.url).href,
    volume: 0.48,
    loop: true
  },
  danger: {
    url: new URL('../../../sound/Final_Countdown_Bloom.mp3', import.meta.url).href,
    volume: 0.4,
    loop: true
  }
} as const satisfies Record<string, AudioTrackDefinition>;

export const audioCueManifest = {
  resultClear: {
    url: new URL('../../../sound/Sparkling_Resolution.mp3', import.meta.url).href,
    volume: 0.64,
    loop: false
  },
  resultFail: {
    url: new URL('../../../sound/Second_Chances_Bloom.mp3', import.meta.url).href,
    volume: 0.56,
    loop: false
  },
  continue: {
    url: new URL('../../../sound/sting_continue_recover.wav', import.meta.url).href,
    volume: 0.72,
    loop: false
  }
} as const satisfies Record<string, AudioTrackDefinition>;

export type LoopTrackKey = keyof typeof audioLoopManifest;
export type CueTrackKey = keyof typeof audioCueManifest;

const gameplayLoopOrder: LoopTrackKey[] = ['stageA', 'stageB', 'stageC'];

export function getGameplayLoopKey(stageIndex: number): LoopTrackKey {
  return gameplayLoopOrder[((stageIndex % gameplayLoopOrder.length) + gameplayLoopOrder.length) % gameplayLoopOrder.length];
}
