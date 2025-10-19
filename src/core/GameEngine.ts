import { GameStateManager } from './GameState';
import { stage } from './config';
import { processBattleCore } from './processBattle';

export class GameEngine {
  private stateManager: GameStateManager;
  private updateCallback?: (needsRender: boolean) => void;
  private animationId: number | null = null;
  private lastUpdateTime: number = 0;

  constructor(stateManager: GameStateManager) {
    this.stateManager = stateManager;
  }

  setUpdateCallback(callback: (needsRender: boolean) => void): void {
    this.updateCallback = callback;
  }

  start(): void {
    const state = this.stateManager.getState();
    if (!state.isRunning) {
      this.stateManager.setRunning(true);
      this.lastUpdateTime = performance.now();
      this.gameLoop();
    }
  }

  stop(): void {
    this.stateManager.setRunning(false);
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  private gameLoop = (): void => {
    const state = this.stateManager.getState();
    if (!state.isRunning) return;

    const currentTime = performance.now();
    const elapsed = currentTime - this.lastUpdateTime;

    if (elapsed >= state.gameSpeed) {
      this.update();
      this.lastUpdateTime = currentTime;
    }

    this.animationId = requestAnimationFrame(this.gameLoop);
  };

  private update(): void {
    const state = this.stateManager.getState();
    const { width, height } = stage;

    this.stateManager.copyCurrentToPrevious();
    const previousMap = this.stateManager.getPreviousMap();
    const currentMap = processBattleCore(previousMap, width, height);

    // 前回の状態を保存し、統計をリセット
    this.stateManager.resetTerritoryCounts();
    // TODO: 一括更新に変更
    let hasChanges = false;
    for (let i = 0; i < currentMap.length; i++) {
      // セルを更新
      if (previousMap[i] !== currentMap[i]) {
        hasChanges = true;
        this.stateManager.updateMap(i, currentMap[i]);
      }
      // 統計を更新
      if (state.updateStats) {
        this.stateManager.incrementTerritoryCount(currentMap[i]);
      }
    }

    // ターン数を増加
    this.stateManager.incrementTurn();

    // コールバックを呼び出し
    if (this.updateCallback) {
      this.updateCallback(hasChanges);
    }

    // ゲーム終了判定（1つの勢力のみが残っている場合）
    const territories = this.stateManager.getTerritories();
    const activeTerritories = territories.filter((t, idx) => idx !== 0 && t.cellCount > 0);
    if (activeTerritories.length <= 1) {
      this.stop();
    }
  }
}
