import type { Stage } from '../types/game';
import { parseStageFromJSON } from './stageValidator';

const STORAGE_KEY = 'invasion_game_custom_stages';

export interface CustomStage {
  id: string;
  stage: Stage;
  timestamp: number;
}

export class StorageManager {
  static saveCustomStage(stage: Stage): string {
    const customStages = this.loadCustomStages();
    const id = `custom_${Date.now()}`;
    const customStage: CustomStage = {
      id,
      stage,
      timestamp: Date.now()
    };

    customStages.push(customStage);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customStages));
      return id;
    } catch (e) {
      console.error('Failed to save custom stage:', e);
      throw new Error('カスタムステージの保存に失敗しました');
    }
  }

  static loadCustomStages(): CustomStage[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (!data) {
        return [];
      }

      const parsed = JSON.parse(data);
      if (!Array.isArray(parsed)) {
        return [];
      }

      // 各カスタムステージを検証
      return parsed.filter(item => {
        if (typeof item !== 'object' || !item) return false;
        if (typeof item.id !== 'string') return false;
        if (typeof item.timestamp !== 'number') return false;
        if (!item.stage) return false;
        return true;
      }) as CustomStage[];
    } catch (e) {
      console.error('Failed to load custom stages:', e);
      return [];
    }
  }

  static removeCustomStage(id: string): void {
    const customStages = this.loadCustomStages();
    const filtered = customStages.filter(cs => cs.id !== id);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    } catch (e) {
      console.error('Failed to remove custom stage:', e);
      throw new Error('カスタムステージの削除に失敗しました');
    }
  }

  static clearAllCustomStages(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error('Failed to clear custom stages:', e);
    }
  }

  static importStageFromFile(file: File): Promise<Stage> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        const content = e.target?.result;
        if (typeof content !== 'string') {
          reject(new Error('ファイルの読み込みに失敗しました'));
          return;
        }

        const result = parseStageFromJSON(content);
        if (result.error) {
          reject(new Error(result.error));
          return;
        }

        if (!result.stage) {
          reject(new Error('ステージデータが取得できませんでした'));
          return;
        }

        resolve(result.stage);
      };

      reader.onerror = () => {
        reject(new Error('ファイルの読み込みに失敗しました'));
      };

      reader.readAsText(file);
    });
  }
}
