import { GameStateManager } from '../core/GameState';
import { stage } from '../core/config';

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cellSize: number;
  private stateManager: GameStateManager;

  constructor(canvas: HTMLCanvasElement, stateManager: GameStateManager, cellSize: number = 5) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D context not supported');
    }
    this.ctx = context;
    this.cellSize = cellSize;
    this.stateManager = stateManager;

    this.initializeCanvas();
  }

  initializeCanvas(): void {
    const { width, height } = stage;
    this.canvas.width = width * this.cellSize;
    this.canvas.height = height * this.cellSize;

    // 初期マップを描画
    this.renderAll();
  }

  renderAll(): void {
    const { width, height } = stage;
    const currentMap = this.stateManager.getCurrentMap();

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const index = y * width + x;
        const territoryId = currentMap[index];
        this.renderCell(x, y, territoryId);
      }
    }
  }

  renderChanges(changedCells: Set<number>): void {
    const { width } = stage;
    const currentMap = this.stateManager.getCurrentMap();

    changedCells.forEach(index => {
      const x = index % width;
      const y = Math.floor(index / width);
      const territoryId = currentMap[index];
      this.renderCell(x, y, territoryId);
    });
  }

  private renderCell(x: number, y: number, territoryId: number): void {
    this.ctx.fillStyle = stage.colors[territoryId];
    this.ctx.fillRect(
      x * this.cellSize,
      y * this.cellSize,
      this.cellSize,
      this.cellSize
    );
  }

  setCellSize(size: number): void {
    this.cellSize = size;
    const { width, height } = stage;
    this.canvas.width = width * this.cellSize;
    this.canvas.height = height * this.cellSize;
    this.renderAll();
  }

  clear(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
}
