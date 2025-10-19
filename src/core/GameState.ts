import type { GameState, Territory } from '../types/game';
import { stage } from './config';

export class GameStateManager {
  private state: GameState;

  constructor() {
    const maxCells = stage.width * stage.height;

    this.state = {
      turn: 0,
      territories: this.initializeTerritories(),
      currentMap: [...stage.initialMap],
      previousMap: [...stage.initialMap],
      cellStrength: new Array(maxCells).fill(0).map(() => Math.random()),
      isRunning: false,
      updateStats: true,
      gameSpeed: 20,
    };
  }

  private initializeTerritories(): Territory[] {
    return stage.groupNames.map((name, id) => ({
      id,
      name,
      color: stage.colors[id],
      cellCount: 0,
    }));
  }

  getState(): GameState {
    return { ...this.state };
  }

  setRunning(isRunning: boolean): void {
    this.state.isRunning = isRunning;
  }

  setUpdateStats(updateStats: boolean): void {
    this.state.updateStats = updateStats;
  }

  setGameSpeed(speed: number): void {
    this.state.gameSpeed = speed;
  }

  incrementTurn(): void {
    this.state.turn++;
  }

  // updateCellStrength(index: number, value: number): void {
  //   this.state.cellStrength[index] = value;
  // }

  updateMap(index: number, value: number): void {
    this.state.previousMap[index] = this.state.currentMap[index];
    this.state.currentMap[index] = value;
  }

  copyCurrentToPrevious(): void {
    this.state.previousMap = [...this.state.currentMap];
  }

  updateTerritoryCount(territoryId: number, count: number): void {
    this.state.territories[territoryId].cellCount = count;
  }

  resetTerritoryCounts(): void {
    this.state.territories.forEach(t => t.cellCount = 0);
  }

  incrementTerritoryCount(territoryId: number): void {
    this.state.territories[territoryId].cellCount++;
  }

  getTerritories(): Territory[] {
    return this.state.territories;
  }

  getCurrentMap(): number[] {
    return this.state.currentMap;
  }

  getPreviousMap(): number[] {
    return this.state.previousMap;
  }

  // getCellStrength(): number[] {
  //   return this.state.cellStrength;
  // }

  resetGame(): void {
    const maxCells = stage.width * stage.height;
    this.state = {
      turn: 0,
      territories: this.initializeTerritories(),
      currentMap: [...stage.initialMap],
      previousMap: [...stage.initialMap],
      cellStrength: new Array(maxCells).fill(0).map(() => Math.random()),
      isRunning: false,
      updateStats: true,
      gameSpeed: this.state.gameSpeed, // 速度設定は保持
    };
  }
}
