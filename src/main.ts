import './style.css';
import { GameStateManager } from './core/GameState';
import { GameEngine } from './core/GameEngine';
import { CanvasRenderer } from './renderer/CanvasRenderer';
import { ControlPanel } from './ui/ControlPanel';
import { StatsDisplay } from './ui/StatsDisplay';
import { setStage, addCustomStage, reloadStages } from './core/config';
import { StorageManager } from './utils/storageManager';
import type { Stage } from './types/game';

class InvasionGame {
  private stateManager: GameStateManager;
  private gameEngine: GameEngine;
  private renderer: CanvasRenderer;
  private controlPanel: ControlPanel;
  private statsDisplay: StatsDisplay;

  constructor() {
    // localStorageからカスタムステージを読み込む
    this.loadCustomStages();

    // キャンバス要素を取得
    const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
    if (!canvas) {
      throw new Error('Canvas element not found');
    }

    // 各コンポーネントを初期化
    this.stateManager = new GameStateManager();
    this.gameEngine = new GameEngine(this.stateManager);
    this.renderer = new CanvasRenderer(canvas, this.stateManager);
    this.controlPanel = new ControlPanel('controlPanel');
    this.statsDisplay = new StatsDisplay('statsDisplay');

    // コールバックを設定
    this.setupCallbacks();

    // 初期統計を表示
    this.updateStats();
  }

  private loadCustomStages(): void {
    const customStages = StorageManager.loadCustomStages();
    if (customStages.length > 0) {
      const stages = customStages.map(cs => cs.stage);
      reloadStages(stages);
    }
  }

  private setupCallbacks(): void {
    // ゲームエンジンの更新コールバック
    this.gameEngine.setUpdateCallback((hasChanges: boolean) => {
      if (hasChanges) {
        this.renderer.renderAll();
      }
      this.updateStats();
    });

    // コントロールパネルのコールバック
    this.controlPanel.setStartStopCallback(() => {
      const state = this.stateManager.getState();
      if (state.isRunning) {
        this.gameEngine.stop();
      } else {
        this.gameEngine.start();
      }
    });

    // this.controlPanel.setToggleStatsCallback(() => {
    //   const state = this.stateManager.getState();
    //   this.stateManager.setUpdateStats(!state.updateStats);
    // });

    this.controlPanel.setSpeedChangeCallback((speed: number) => {
      this.stateManager.setGameSpeed(speed);
    });

    this.controlPanel.setStageChangeCallback((stageIndex: number) => {
      // ゲームを停止
      const state = this.stateManager.getState();
      if (state.isRunning) {
        this.gameEngine.stop();
      }

      // ステージを変更
      setStage(stageIndex);

      // ゲームをリセット
      this.stateManager.resetGame();

      // キャンバスを再初期化して描画
      this.renderer.initializeCanvas();

      // 統計を更新
      this.updateStats();

      // ボタンをリセット
      this.controlPanel.resetStartStopButton();
    });

    this.controlPanel.setImportStageCallback((stage: Stage) => {
      try {
        // ゲームを停止
        const state = this.stateManager.getState();
        if (state.isRunning) {
          this.gameEngine.stop();
        }

        // localStorageに保存
        StorageManager.saveCustomStage(stage);

        // ステージリストに追加
        const newStageIndex = addCustomStage(stage);

        // ステージを選択
        setStage(newStageIndex);

        // ゲームをリセット
        this.stateManager.resetGame();

        // キャンバスを再初期化して描画
        this.renderer.initializeCanvas();

        // 統計を更新
        this.updateStats();

        // ボタンをリセット
        this.controlPanel.resetStartStopButton();

        // セレクトボックスを更新
        this.controlPanel.updateStageSelect(newStageIndex);

        // 成功メッセージ
        const stageName = stage.stageName || 'カスタムステージ';
        alert(`✓ ${stageName}をインポートしました!\n\n【注意】\n・マップ内の0の勢力は壁として扱われます\n・壁の色は #FFFFFF（白）を推奨\n・マップの外周は 0（壁）にすることを推奨`);
      } catch (error) {
        alert(`ステージの保存に失敗しました:\n${error instanceof Error ? error.message : String(error)}`);
      }
    });
  }

  private updateStats(): void {
    const state = this.stateManager.getState();
    if (state.updateStats) {
      this.statsDisplay.update(state.turn, state.territories);
    }
  }
}

// アプリケーションを起動
document.addEventListener('DOMContentLoaded', () => {
  new InvasionGame();
});
