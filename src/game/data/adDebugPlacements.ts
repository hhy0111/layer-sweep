export const AD_PLACEMENT_DEBUG_ACTIONS = [
  'app_open_launch',
  'rewarded_hint',
  'rewarded_continue',
  'rewarded_extra_moves',
  'rewarded_daily_bonus',
  'interstitial_stage_break',
  'rewarded_interstitial_transition'
] as const;

export type AdPlacementDebugAction = typeof AD_PLACEMENT_DEBUG_ACTIONS[number];

export const AD_PLACEMENT_DEBUG_LABELS: Record<AdPlacementDebugAction, string> = {
  app_open_launch: 'App Open',
  rewarded_hint: 'Reward Hint',
  rewarded_continue: 'Reward Continue',
  rewarded_extra_moves: 'Reward Extra',
  rewarded_daily_bonus: 'Reward Daily',
  interstitial_stage_break: 'Interstitial',
  rewarded_interstitial_transition: 'Reward Interstitial'
};
