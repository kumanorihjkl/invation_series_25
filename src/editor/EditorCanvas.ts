export type DrawMode = 'draw' | 'fill';

export class EditorCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private backgroundCanvas: HTMLCanvasElement;
  private backgroundCtx: CanvasRenderingContext2D;
  private width: number;
  private height: number;
  private pixelSize: number = 16;
  private currentColor: number = 0;
  private mode: DrawMode = 'draw';
  private isDrawing: boolean = false;
  private mapData: number[];
  private backgroundImage: HTMLImageElement | null = null;

  constructor(
    canvasId: string,
    backgroundCanvasId: string,
    width: number,
    height: number
  ) {
    this.width = width;
    this.height = height;

    const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    const backgroundCanvas = document.getElementById(backgroundCanvasId) as HTMLCanvasElement;

    if (!canvas || !backgroundCanvas) {
      throw new Error('Canvas elements not found');
    }

    this.canvas = canvas;
    this.backgroundCanvas = backgroundCanvas;

    const ctx = canvas.getContext('2d');
    const backgroundCtx = backgroundCanvas.getContext('2d');

    if (!ctx || !backgroundCtx) {
      throw new Error('Could not get canvas context');
    }

    this.ctx = ctx;
    this.backgroundCtx = backgroundCtx;

    // マップデータを初期化（壁で埋める）
    this.mapData = new Array(width * height).fill(0);

    this.initializeCanvas();
    this.attachEventListeners();
  }

  private initializeCanvas(): void {
    // 実際のキャンバスサイズ（ピクセル単位）
    this.canvas.width = this.width;
    this.canvas.height = this.height;

    // 親要素のサイズを取得して、pixelSizeを動的に計算
    // canvasContainer -> bg-white div -> lg:col-span-2 div の順に親を辿る
    const container = this.canvas.parentElement?.parentElement?.parentElement;
    if (container) {
      // 親要素の利用可能なサイズ（横幅はいっぱいまで、高さは制限）
      const maxWidth = container.clientWidth - 80; // パディングとマージンを考慮
      const maxHeight = Math.min(800, window.innerHeight - 250);

      // キャンバスが収まるpixelSizeを計算
      const maxPixelSizeByWidth = Math.floor(maxWidth / this.width);
      const maxPixelSizeByHeight = Math.floor(maxHeight / this.height);
      this.pixelSize = Math.max(1, Math.min(16, maxPixelSizeByWidth, maxPixelSizeByHeight));
    }

    // 表示サイズ
    const displayWidth = this.width * this.pixelSize;
    const displayHeight = this.height * this.pixelSize;

    this.canvas.style.width = `${displayWidth}px`;
    this.canvas.style.height = `${displayHeight}px`;
    this.canvas.style.imageRendering = 'pixelated';

    // 背景キャンバス
    this.backgroundCanvas.width = displayWidth;
    this.backgroundCanvas.height = displayHeight;
    this.backgroundCanvas.style.width = `${displayWidth}px`;
    this.backgroundCanvas.style.height = `${displayHeight}px`;

    // 初期描画（白で塗りつぶし）
    this.ctx.fillStyle = '#FFFFFF';
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  private attachEventListeners(): void {
    this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
    this.canvas.addEventListener('mousemove', this.handleMouseMove.bind(this));
    this.canvas.addEventListener('mouseup', this.handleMouseUp.bind(this));
    this.canvas.addEventListener('mouseleave', this.handleMouseUp.bind(this));

    // ウィンドウリサイズ時にキャンバスサイズを調整
    let resizeTimeout: number;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = window.setTimeout(() => {
        this.updateCanvasSize();
      }, 250);
    });
  }

  private getPixelCoords(e: MouseEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const x = Math.floor((e.clientX - rect.left) * scaleX);
    const y = Math.floor((e.clientY - rect.top) * scaleY);
    return { x, y };
  }

  private handleMouseDown(e: MouseEvent): void {
    const { x, y } = this.getPixelCoords(e);

    if (this.mode === 'draw') {
      this.isDrawing = true;
      this.paintPixel(x, y);
    } else if (this.mode === 'fill') {
      this.floodFill(x, y);
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (this.isDrawing && this.mode === 'draw') {
      const { x, y } = this.getPixelCoords(e);
      this.paintPixel(x, y);
    }
  }

  private handleMouseUp(): void {
    this.isDrawing = false;
  }

  private paintPixel(x: number, y: number): void {
    if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
      const index = y * this.width + x;
      this.mapData[index] = this.currentColor;
      this.ctx.fillStyle = this.getColorForIndexWithPalette(this.currentColor);
      this.ctx.fillRect(x, y, 1, 1);
    }
  }

  private floodFill(startX: number, startY: number): void {
    if (startX < 0 || startX >= this.width || startY < 0 || startY >= this.height) {
      return;
    }

    const startIndex = startY * this.width + startX;
    const targetColor = this.mapData[startIndex];
    const fillColor = this.currentColor;

    if (targetColor === fillColor) {
      return;
    }

    const stack: [number, number][] = [[startX, startY]];
    const visited = new Set<string>();

    while (stack.length > 0) {
      const [x, y] = stack.pop()!;
      const key = `${x},${y}`;

      if (visited.has(key)) continue;
      if (x < 0 || x >= this.width || y < 0 || y >= this.height) continue;

      const index = y * this.width + x;
      if (this.mapData[index] !== targetColor) continue;

      visited.add(key);
      this.mapData[index] = fillColor;

      // 隣接ピクセルをスタックに追加
      stack.push([x + 1, y]);
      stack.push([x - 1, y]);
      stack.push([x, y + 1]);
      stack.push([x, y - 1]);
    }

    // キャンバスを再描画
    this.redrawCanvas();
  }

  private redrawCanvas(): void {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const index = y * this.width + x;
        const color = this.getColorForIndexWithPalette(this.mapData[index]);
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  private getColorForIndex(index: number): string {
    // デフォルトの色（パレットが設定されていない場合）
    const defaultColors = [
      '#FFFFFF', '#FF6B6B', '#4ECDC4', '#FFD93D', '#95E1D3',
      '#F38181', '#AA96DA', '#FCBAD3', '#FFA07A', '#20B2AA',
      '#778899', '#FFB6C1', '#87CEEB', '#DDA0DD', '#F0E68C', '#98FB98'
    ];
    return defaultColors[index % defaultColors.length];
  }

  private getColorForIndexWithPalette(index: number): string {
    if (this.colorPalette.length > 0 && index < this.colorPalette.length) {
      return this.colorPalette[index];
    }
    return this.getColorForIndex(index);
  }

  setColor(colorIndex: number): void {
    this.currentColor = colorIndex;
  }

  setMode(mode: DrawMode): void {
    this.mode = mode;
    const container = document.getElementById('canvasContainer');
    if (container) {
      if (mode === 'fill') {
        container.style.cursor = 'pointer';
      } else {
        container.style.cursor = 'crosshair';
      }
    }
  }

  setBackgroundImage(image: HTMLImageElement): void {
    this.backgroundImage = image;
    this.drawBackgroundImage();
  }

  clearBackground(): void {
    this.backgroundImage = null;
    const displayWidth = this.width * this.pixelSize;
    const displayHeight = this.height * this.pixelSize;
    this.backgroundCtx.clearRect(0, 0, displayWidth, displayHeight);
  }

  private drawBackgroundImage(): void {
    if (!this.backgroundImage) return;

    const displayWidth = this.width * this.pixelSize;
    const displayHeight = this.height * this.pixelSize;

    this.backgroundCtx.clearRect(0, 0, displayWidth, displayHeight);

    const imgAspect = this.backgroundImage.width / this.backgroundImage.height;
    const canvasAspect = displayWidth / displayHeight;

    let drawWidth: number, drawHeight: number, offsetX: number, offsetY: number;

    if (imgAspect > canvasAspect) {
      drawWidth = displayWidth;
      drawHeight = displayWidth / imgAspect;
      offsetX = 0;
      offsetY = (displayHeight - drawHeight) / 2;
    } else {
      drawWidth = displayHeight * imgAspect;
      drawHeight = displayHeight;
      offsetX = (displayWidth - drawWidth) / 2;
      offsetY = 0;
    }

    this.backgroundCtx.drawImage(
      this.backgroundImage,
      offsetX,
      offsetY,
      drawWidth,
      drawHeight
    );
  }

  setOpacity(opacity: number): void {
    this.canvas.style.opacity = (opacity / 100).toString();
  }

  getMapData(): number[] {
    return [...this.mapData];
  }

  // 色パレットを外部から設定するためのメソッド
  private colorPalette: string[] = [];

  setColorPalette(colors: string[]): void {
    this.colorPalette = colors;
    this.redrawCanvas();
  }

  updateColors(colors: string[]): void {
    // 色が更新されたらキャンバスを再描画
    this.setColorPalette(colors);
  }

  private updateCanvasSize(): void {
    // 親要素のサイズを再取得してpixelSizeを再計算
    const container = this.canvas.parentElement?.parentElement?.parentElement;
    if (container) {
      const maxWidth = container.clientWidth - 80;
      const maxHeight = Math.min(800, window.innerHeight - 250);

      const maxPixelSizeByWidth = Math.floor(maxWidth / this.width);
      const maxPixelSizeByHeight = Math.floor(maxHeight / this.height);
      this.pixelSize = Math.max(1, Math.min(16, maxPixelSizeByWidth, maxPixelSizeByHeight));
    }

    // 表示サイズを更新
    const displayWidth = this.width * this.pixelSize;
    const displayHeight = this.height * this.pixelSize;

    this.canvas.style.width = `${displayWidth}px`;
    this.canvas.style.height = `${displayHeight}px`;

    // 背景キャンバスのサイズも更新
    this.backgroundCanvas.width = displayWidth;
    this.backgroundCanvas.height = displayHeight;
    this.backgroundCanvas.style.width = `${displayWidth}px`;
    this.backgroundCanvas.style.height = `${displayHeight}px`;

    // 既存の描画内容を再描画
    this.redrawCanvas();

    // 背景画像も再描画
    if (this.backgroundImage) {
      this.drawBackgroundImage();
    }
  }
}
