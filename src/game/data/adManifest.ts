export const AD_UNIT_KEYS = [
  'app_open_launch',
  'banner_meta_menu',
  'interstitial_stage_break',
  'native_offer_card',
  'rewarded_continue',
  'rewarded_daily_bonus',
  'rewarded_extra_moves',
  'rewarded_hint',
  'rewarded_interstitial_transition'
] as const;

export type AdUnitKey = typeof AD_UNIT_KEYS[number];

interface AdUnitDefinition {
  id: string;
  format: 'app-open' | 'banner' | 'interstitial' | 'native' | 'rewarded' | 'rewarded-interstitial';
  placement: string;
}

export const adMobManifest: {
  appId: string;
  units: Record<AdUnitKey, AdUnitDefinition>;
} = {
  appId: 'ca-app-pub-4402708884038037~3332300646',
  units: {
    app_open_launch: {
      id: 'ca-app-pub-4402708884038037/9402618072',
      format: 'app-open',
      placement: 'App launch'
    },
    banner_meta_menu: {
      id: 'ca-app-pub-4402708884038037/6429237270',
      format: 'banner',
      placement: 'Menu banner'
    },
    interstitial_stage_break: {
      id: 'ca-app-pub-4402708884038037/3028781418',
      format: 'interstitial',
      placement: 'Stage break'
    },
    native_offer_card: {
      id: 'ca-app-pub-4402708884038037/7961543896',
      format: 'native',
      placement: 'Menu offer card'
    },
    rewarded_continue: {
      id: 'ca-app-pub-4402708884038037/8277505563',
      format: 'rewarded',
      placement: 'Continue'
    },
    rewarded_daily_bonus: {
      id: 'ca-app-pub-4402708884038037/7742318948',
      format: 'rewarded',
      placement: 'Daily bonus'
    },
    rewarded_extra_moves: {
      id: 'ca-app-pub-4402708884038037/4189819842',
      format: 'rewarded',
      placement: 'Extra moves'
    },
    rewarded_hint: {
      id: 'ca-app-pub-4402708884038037/2238443922',
      format: 'rewarded',
      placement: 'Hint refill'
    },
    rewarded_interstitial_transition: {
      id: 'ca-app-pub-4402708884038037/6648462224',
      format: 'rewarded-interstitial',
      placement: 'Clear reward transition'
    }
  }
};
