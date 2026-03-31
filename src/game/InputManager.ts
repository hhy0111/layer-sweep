import { AD_PLACEMENT_DEBUG_ACTIONS, type AdPlacementDebugAction } from './data/adDebugPlacements';
import { ENABLE_AD_TESTING_TOOLS, ENABLE_INTERNAL_DEBUG_TOOLS } from './runtimeConfig';

interface InputCallbacks {
  onUserGesture: () => void;
  onToggleDebug: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onHint: () => void;
  onToggleAudio: () => void;
  onManagePrivacyOptions: () => void;
  onFullscreen: () => void;
  onRunAdPlacementTest: (action: AdPlacementDebugAction) => void;
  isAdPlacementTestInputEnabled: () => boolean;
}

export class InputManager {
  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const key = event.key.toLowerCase();
    this.callbacks.onUserGesture();

    if (key === 'd' && ENABLE_INTERNAL_DEBUG_TOOLS) {
      this.callbacks.onToggleDebug();
    } else if (key === 'r') {
      this.callbacks.onRestart();
    } else if (key === 'm') {
      this.callbacks.onMenu();
    } else if (key === 'h') {
      this.callbacks.onHint();
    } else if (key === 'p' && ENABLE_INTERNAL_DEBUG_TOOLS) {
      this.callbacks.onManagePrivacyOptions();
    } else if (key === 's') {
      this.callbacks.onToggleAudio();
    } else if (key === 'f') {
      this.callbacks.onFullscreen();
    } else if (ENABLE_AD_TESTING_TOOLS && this.callbacks.isAdPlacementTestInputEnabled()) {
      const action = this.getAdPlacementActionForKey(key);
      if (action) {
        this.callbacks.onRunAdPlacementTest(action);
      }
    } else if (key === 'escape' && document.fullscreenElement) {
      void document.exitFullscreen();
    }
  };

  constructor(private readonly callbacks: InputCallbacks) {
    window.addEventListener('keydown', this.onKeyDown);
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKeyDown);
  }

  private getAdPlacementActionForKey(key: string): AdPlacementDebugAction | null {
    const index = Number.parseInt(key, 10) - 1;
    if (!Number.isInteger(index) || index < 0 || index >= AD_PLACEMENT_DEBUG_ACTIONS.length) {
      return null;
    }

    return AD_PLACEMENT_DEBUG_ACTIONS[index];
  }
}
