import { StageData } from './core/types';
import { stageManifest } from './data/stageManifest';

export class StageManager {
  async loadStage(index: number): Promise<StageData> {
    const manifest = stageManifest[index];

    if (!manifest) {
      throw new Error(`Missing stage manifest entry for index ${index}.`);
    }

    const response = await fetch(manifest.path);

    if (!response.ok) {
      throw new Error(`Failed to load stage data: ${manifest.path}`);
    }

    return (await response.json()) as StageData;
  }

  getStageCount(): number {
    return stageManifest.length;
  }

  getStageLabel(index: number): string {
    const manifest = stageManifest[index];
    return manifest ? manifest.title : `Stage ${index + 1}`;
  }

  getStageFlavor(index: number): string {
    const manifest = stageManifest[index];
    return manifest ? manifest.flavor : '';
  }
}
