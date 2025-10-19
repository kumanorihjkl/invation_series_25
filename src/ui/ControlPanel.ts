import { stages, getBuiltinStagesCount } from '../core/config';
import { StorageManager } from '../utils/storageManager';
import type { Stage } from '../types/game';

export class ControlPanel {
  private container: HTMLElement;
  private onStartStop?: () => void;
  private onSpeedChange?: (speed: number) => void;
  private onStageChange?: (stageIndex: number) => void;
  private onImportStage?: (stage: Stage) => void;
  private isRunning: boolean = false;
  private currentStageIndex: number = 0;

  constructor(containerId: string) {
    const element = document.getElementById(containerId);
    if (!element) {
      throw new Error(`Container element with id "${containerId}" not found`);
    }
    this.container = element;
    this.render();
  }

  setStartStopCallback(callback: () => void): void {
    this.onStartStop = callback;
  }

  setSpeedChangeCallback(callback: (speed: number) => void): void {
    this.onSpeedChange = callback;
  }

  setStageChangeCallback(callback: (stageIndex: number) => void): void {
    this.onStageChange = callback;
  }

  setImportStageCallback(callback: (stage: Stage) => void): void {
    this.onImportStage = callback;
  }

  private render(): void {
    const builtinCount = getBuiltinStagesCount();
    const stageOptions = stages.map((s, index) => {
      const prefix = index >= builtinCount ? '[カスタム] ' : '';
      return `<option value="${index}">${prefix}${s.stageName || `ステージ ${index + 1}`}</option>`;
    }).join('');

    this.container.innerHTML = `
      <div class="bg-white rounded-lg shadow-md p-4">
        <div class="flex flex-col gap-4">
          <div class="space-y-2">
            <label for="stageSelect" class="text-sm font-medium block">マップ選択</label>
            <select
              id="stageSelect"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              ${stageOptions}
              <option value="import">📁 JSONファイルをインポート...</option>
              <option value="create">✨ 新規作成</option>
            </select>
          </div>
          <input type="file" id="stageFileInput" accept=".json" class="hidden" />

          <button
            id="startStopBtn"
            class="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors"
          >
            スタート
          </button>

          <div class="space-y-2">
            <label for="speedSlider" class="text-sm font-medium block">ゲーム速度</label>
            <input
              type="range"
              id="speedSlider"
              min="10"
              max="200"
              value="20"
              class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            />
            <div class="text-xs text-gray-600 text-center">
              <span id="speedValue">20</span> ms
            </div>
          </div>
        </div>
      </div>
    `;

    this.attachEventListeners();
  }

  private attachEventListeners(): void {
    const stageSelect = document.getElementById('stageSelect') as HTMLSelectElement;
    const stageFileInput = document.getElementById('stageFileInput') as HTMLInputElement;
    const startStopBtn = document.getElementById('startStopBtn');
    const speedSlider = document.getElementById('speedSlider') as HTMLInputElement;
    const speedValue = document.getElementById('speedValue');

    if (stageSelect) {
      stageSelect.addEventListener('change', () => {
        const value = stageSelect.value;

        // 新規作成が選択された場合
        if (value === 'create') {
          window.location.href = '/editor.html';
          return;
        }

        // JSONインポートが選択された場合
        if (value === 'import') {
          if (stageFileInput) {
            stageFileInput.click();
          }
          // セレクトボックスを元の値に戻す
          stageSelect.value = this.currentStageIndex.toString();
          return;
        }

        const stageIndex = parseInt(value);
        this.currentStageIndex = stageIndex;

        if (this.onStageChange) {
          this.onStageChange(stageIndex);
        }
        // ステージ変更時にボタンをリセット
        if (this.isRunning && startStopBtn) {
          this.isRunning = false;
          startStopBtn.textContent = 'スタート';
          startStopBtn.className = 'px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors';
        }
      });
    }

    if (stageFileInput) {
      stageFileInput.addEventListener('change', async (e) => {
        const target = e.target as HTMLInputElement;
        const file = target.files?.[0];
        if (!file) return;

        try {
          const stage = await StorageManager.importStageFromFile(file);

          // コールバックを呼び出してステージをインポート
          if (this.onImportStage) {
            this.onImportStage(stage);
          }

          // ファイル入力をリセット
          target.value = '';
        } catch (error) {
          alert(`ステージのインポートに失敗しました:\n${error instanceof Error ? error.message : String(error)}`);
          target.value = '';
        }
      });
    }

    if (startStopBtn) {
      startStopBtn.addEventListener('click', () => {
        this.isRunning = !this.isRunning;
        startStopBtn.textContent = this.isRunning ? 'ストップ' : 'スタート';
        startStopBtn.className = this.isRunning
          ? 'px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg transition-colors'
          : 'px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors';
        if (this.onStartStop) this.onStartStop();
      });
    }

    if (speedSlider && speedValue) {
      speedSlider.addEventListener('input', () => {
        const value = parseInt(speedSlider.value);
        speedValue.textContent = value.toString();
        if (this.onSpeedChange) this.onSpeedChange(value);
      });
    }
  }

  resetStartStopButton(): void {
    const startStopBtn = document.getElementById('startStopBtn');
    if (startStopBtn) {
      this.isRunning = false;
      startStopBtn.textContent = 'スタート';
      startStopBtn.className = 'px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors';
    }
  }

  updateStageSelect(newStageIndex: number): void {
    const stageSelect = document.getElementById('stageSelect') as HTMLSelectElement;
    if (!stageSelect) return;

    const builtinCount = getBuiltinStagesCount();
    const stageOptions = stages.map((s, index) => {
      const prefix = index >= builtinCount ? '[カスタム] ' : '';
      return `<option value="${index}">${prefix}${s.stageName || `ステージ ${index + 1}`}</option>`;
    }).join('');

    // オプションを更新
    stageSelect.innerHTML = `
      ${stageOptions}
      <option value="create">✨ 新規作成</option>
      <option value="import">📁 JSONファイルをインポート...</option>
    `;

    // 新しいステージを選択
    stageSelect.value = newStageIndex.toString();
    this.currentStageIndex = newStageIndex;
  }
}
