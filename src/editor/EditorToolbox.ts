import type { DrawMode } from './EditorCanvas';

export interface ToolboxCallbacks {
  onColorSelect: (colorIndex: number) => void;
  onModeChange: (mode: DrawMode) => void;
  onBackgroundUpload: (image: HTMLImageElement) => void;
  onBackgroundClear: () => void;
  onOpacityChange: (opacity: number) => void;
  onGroupNameChange: (index: number, name: string) => void;
  onColorChange: (index: number, color: string) => void;
  onDownloadJSON: () => void;
  onSaveAndNavigate: () => void;
}

export class EditorToolbox {
  private container: HTMLElement;
  private callbacks: ToolboxCallbacks;
  private colors: string[];
  private groupNames: string[];
  private currentColorIndex: number = 0;
  private stageName: string = 'カスタムステージ';
  private defaultColors = [
    '#FF6B6B', '#4ECDC4', '#FFD93D', '#95E1D3',
    '#F38181', '#AA96DA', '#FCBAD3', '#FFA07A',
    '#20B2AA', '#778899', '#FFB6C1', '#87CEEB',
    '#DDA0DD', '#F0E68C', '#98FB98'
  ];

  constructor(containerId: string, groupsNum: number, callbacks: ToolboxCallbacks) {
    const element = document.getElementById(containerId);
    if (!element) {
      throw new Error(`Container element with id "${containerId}" not found`);
    }

    this.container = element;
    this.callbacks = callbacks;

    // デフォルトの色（0は壁）
    this.colors = ['#FFFFFF'];
    this.groupNames = ['壁'];

    // 勢力の色と名前を初期化
    for (let i = 0; i < groupsNum; i++) {
      this.colors.push(this.defaultColors[i % this.defaultColors.length]);
      this.groupNames.push(`勢力 ${i + 1}`);
    }

    this.render();
  }

  private render(): void {
    const colorPaletteHTML = this.colors
      .map((color, index) => {
        const selectedClass = index === this.currentColorIndex ? 'ring-4 ring-blue-500' : 'ring-2 ring-gray-300';
        return `
          <div class="flex flex-col gap-1">
            <div
              data-color-index="${index}"
              class="w-12 h-12 rounded cursor-pointer hover:scale-110 transition-transform ${selectedClass}"
              style="background-color: ${color};"
            ></div>
            <span class="text-xs text-center text-gray-600 truncate">${this.groupNames[index]}</span>
          </div>
        `;
      })
      .join('');

    const groupInputsHTML = this.colors
      .map((color, index) => {
        return `
          <div class="flex items-center gap-2">
            <input
              type="color"
              data-color-input="${index}"
              value="${color}"
              class="w-10 h-10 rounded cursor-pointer"
            >
            <input
              type="text"
              data-name-input="${index}"
              value="${this.groupNames[index]}"
              class="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="勢力名"
            >
          </div>
        `;
      })
      .join('');

    this.container.innerHTML = `
      <!-- ステージ名 -->
      <div class="bg-white rounded-lg shadow-md p-4 mb-6">
        <h3 class="text-lg font-semibold text-gray-800 mb-3">ステージ名</h3>
        <input
          type="text"
          id="stageNameInput"
          value="${this.stageName}"
          maxlength="50"
          class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="ステージ名を入力"
        >
      </div>

      <!-- モード選択 -->
      <div class="bg-white rounded-lg shadow-md p-4 mb-6">
        <h3 class="text-lg font-semibold text-gray-800 mb-3">描画モード</h3>
        <div class="flex gap-2">
          <button
            id="drawModeBtn"
            class="flex-1 px-4 py-2 bg-blue-500 text-white font-semibold rounded-lg transition-colors hover:bg-blue-600"
          >
            ペイント
          </button>
          <button
            id="fillModeBtn"
            class="flex-1 px-4 py-2 bg-gray-300 text-gray-700 font-semibold rounded-lg transition-colors hover:bg-gray-400"
          >
            塗りつぶし
          </button>
        </div>
      </div>

      <!-- カラーパレット -->
      <div class="bg-white rounded-lg shadow-md p-4 mb-6">
        <h3 class="text-lg font-semibold text-gray-800 mb-3">カラーパレット</h3>
        <div class="grid grid-cols-4 gap-3 mb-3">
          ${colorPaletteHTML}
        </div>
        <div class="text-sm text-gray-600 text-center">
          選択中: ${this.groupNames[this.currentColorIndex]}
        </div>
      </div>

      <!-- 勢力設定 -->
      <div class="bg-white rounded-lg shadow-md p-4 mb-6">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-lg font-semibold text-gray-800">勢力設定</h3>
          <div class="flex gap-2">
            <button
              id="removeGroupBtn"
              class="w-8 h-8 flex items-center justify-center bg-red-500 hover:bg-red-600 text-white font-bold rounded transition-colors ${this.colors.length <= 3 ? 'hidden' : ''}"
              title="勢力を削除"
            >
              −
            </button>
            <button
              id="addGroupBtn"
              class="w-8 h-8 flex items-center justify-center bg-blue-500 hover:bg-blue-600 text-white font-bold rounded transition-colors ${this.colors.length >= 16 ? 'hidden' : ''}"
              title="勢力を追加"
            >
              +
            </button>
          </div>
        </div>
        <div class="space-y-2 max-h-64 overflow-y-auto">
          ${groupInputsHTML}
        </div>
      </div>

      <!-- 背景画像 -->
      <div class="bg-white rounded-lg shadow-md p-4 mb-6">
        <h3 class="text-lg font-semibold text-gray-800 mb-3">背景画像（参考用）</h3>
        <div class="space-y-2">
          <input type="file" id="bgFileInput" accept="image/*" class="hidden">
          <button
            id="bgUploadBtn"
            class="w-full px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg transition-colors"
          >
            画像を選択
          </button>
          <button
            id="bgClearBtn"
            class="w-full px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg transition-colors hidden"
          >
            背景をクリア
          </button>
          <div class="space-y-1">
            <label for="opacitySlider" class="text-sm font-medium text-gray-700">ビットマップ透明度</label>
            <input
              type="range"
              id="opacitySlider"
              min="0"
              max="100"
              value="100"
              class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
            >
            <div class="text-xs text-gray-600 text-center">
              <span id="opacityValue">100</span>%
            </div>
          </div>
        </div>
      </div>

      <!-- エクスポート -->
      <div class="bg-white rounded-lg shadow-md p-4">
        <h3 class="text-lg font-semibold text-gray-800 mb-3">エクスポート</h3>
        <div class="space-y-2">
          <button
            id="downloadJSONBtn"
            class="w-full px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors"
          >
            JSONをダウンロード
          </button>
          <button
            id="saveAndNavigateBtn"
            class="w-full px-4 py-2 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-lg transition-colors"
          >
            保存してゲームへ
          </button>
        </div>
      </div>
    `;

    this.attachEventListeners();
  }

  private attachEventListeners(): void {
    // ステージ名
    const stageNameInput = document.getElementById('stageNameInput') as HTMLInputElement;
    if (stageNameInput) {
      stageNameInput.addEventListener('input', (e) => {
        this.stageName = (e.target as HTMLInputElement).value;
      });
    }

    // モード切り替え
    const drawModeBtn = document.getElementById('drawModeBtn');
    const fillModeBtn = document.getElementById('fillModeBtn');

    if (drawModeBtn && fillModeBtn) {
      drawModeBtn.addEventListener('click', () => {
        this.setMode('draw');
        this.callbacks.onModeChange('draw');
      });

      fillModeBtn.addEventListener('click', () => {
        this.setMode('fill');
        this.callbacks.onModeChange('fill');
      });
    }

    // カラーパレット
    this.container.querySelectorAll('[data-color-index]').forEach((element) => {
      element.addEventListener('click', () => {
        const index = parseInt((element as HTMLElement).dataset.colorIndex || '0');
        this.selectColor(index);
      });
    });

    // 勢力名入力
    this.container.querySelectorAll('[data-name-input]').forEach((element) => {
      element.addEventListener('input', (e) => {
        const index = parseInt((element as HTMLElement).dataset.nameInput || '0');
        const value = (e.target as HTMLInputElement).value;
        this.groupNames[index] = value;
        this.callbacks.onGroupNameChange(index, value);
        this.updateColorPalette();
      });
    });

    // 色変更
    this.container.querySelectorAll('[data-color-input]').forEach((element) => {
      element.addEventListener('input', (e) => {
        const index = parseInt((element as HTMLElement).dataset.colorInput || '0');
        const value = (e.target as HTMLInputElement).value;
        this.colors[index] = value;
        this.callbacks.onColorChange(index, value);
        this.updateColorPalette();
      });
    });

    // 背景画像
    const bgFileInput = document.getElementById('bgFileInput') as HTMLInputElement;
    const bgUploadBtn = document.getElementById('bgUploadBtn');
    const bgClearBtn = document.getElementById('bgClearBtn');

    if (bgUploadBtn && bgFileInput) {
      bgUploadBtn.addEventListener('click', () => {
        bgFileInput.click();
      });

      bgFileInput.addEventListener('change', (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
          const img = new Image();
          img.onload = () => {
            this.callbacks.onBackgroundUpload(img);
            if (bgClearBtn) {
              bgClearBtn.classList.remove('hidden');
            }
          };
          img.src = event.target?.result as string;
        };
        reader.readAsDataURL(file);
      });
    }

    if (bgClearBtn) {
      bgClearBtn.addEventListener('click', () => {
        this.callbacks.onBackgroundClear();
        bgClearBtn.classList.add('hidden');
        if (bgFileInput) {
          bgFileInput.value = '';
        }
      });
    }

    // 透明度
    const opacitySlider = document.getElementById('opacitySlider') as HTMLInputElement;
    const opacityValue = document.getElementById('opacityValue');

    if (opacitySlider && opacityValue) {
      opacitySlider.addEventListener('input', () => {
        const value = parseInt(opacitySlider.value);
        opacityValue.textContent = value.toString();
        this.callbacks.onOpacityChange(value);
      });
    }

    // エクスポート
    const downloadJSONBtn = document.getElementById('downloadJSONBtn');
    const saveAndNavigateBtn = document.getElementById('saveAndNavigateBtn');

    if (downloadJSONBtn) {
      downloadJSONBtn.addEventListener('click', () => {
        this.callbacks.onDownloadJSON();
      });
    }

    if (saveAndNavigateBtn) {
      saveAndNavigateBtn.addEventListener('click', () => {
        this.callbacks.onSaveAndNavigate();
      });
    }

    // 勢力の追加/削除
    const addGroupBtn = document.getElementById('addGroupBtn');
    const removeGroupBtn = document.getElementById('removeGroupBtn');

    if (addGroupBtn) {
      addGroupBtn.addEventListener('click', () => {
        this.addGroup();
      });
    }

    if (removeGroupBtn) {
      removeGroupBtn.addEventListener('click', () => {
        this.removeGroup();
      });
    }
  }

  private setMode(mode: DrawMode): void {
    const drawModeBtn = document.getElementById('drawModeBtn');
    const fillModeBtn = document.getElementById('fillModeBtn');

    if (mode === 'draw') {
      drawModeBtn?.classList.add('bg-blue-500', 'text-white');
      drawModeBtn?.classList.remove('bg-gray-300', 'text-gray-700');
      fillModeBtn?.classList.add('bg-gray-300', 'text-gray-700');
      fillModeBtn?.classList.remove('bg-blue-500', 'text-white');
    } else {
      fillModeBtn?.classList.add('bg-blue-500', 'text-white');
      fillModeBtn?.classList.remove('bg-gray-300', 'text-gray-700');
      drawModeBtn?.classList.add('bg-gray-300', 'text-gray-700');
      drawModeBtn?.classList.remove('bg-blue-500', 'text-white');
    }
  }

  private selectColor(index: number): void {
    this.currentColorIndex = index;
    this.callbacks.onColorSelect(index);
    this.updateColorPalette();
  }

  private updateColorPalette(): void {
    // カラーパレットを再描画
    this.container.querySelectorAll('[data-color-index]').forEach((element) => {
      const index = parseInt((element as HTMLElement).dataset.colorIndex || '0');
      const colorElement = element as HTMLElement;

      if (index === this.currentColorIndex) {
        colorElement.className = 'w-12 h-12 rounded cursor-pointer hover:scale-110 transition-transform ring-4 ring-blue-500';
      } else {
        colorElement.className = 'w-12 h-12 rounded cursor-pointer hover:scale-110 transition-transform ring-2 ring-gray-300';
      }

      colorElement.style.backgroundColor = this.colors[index];
      const label = colorElement.nextElementSibling;
      if (label) {
        label.textContent = this.groupNames[index];
      }
    });
  }

  private addGroup(): void {
    // 最大15勢力まで（壁を含めて16）
    if (this.colors.length >= 16) {
      return;
    }

    // 次の勢力番号
    const nextGroupNum = this.colors.length; // 壁は0なので、勢力数は length - 1 + 1

    // 新しい色を追加
    const newColor = this.defaultColors[(nextGroupNum - 1) % this.defaultColors.length];
    this.colors.push(newColor);
    this.groupNames.push(`勢力 ${nextGroupNum}`);

    // 再描画
    this.render();

    // キャンバスのカラーパレットを更新
    this.callbacks.onColorChange(this.colors.length - 1, newColor);
  }

  private removeGroup(): void {
    // 最小2勢力（壁を含めて3）
    if (this.colors.length <= 3) {
      return;
    }

    // 最後の勢力を削除
    this.colors.pop();
    this.groupNames.pop();

    // 削除した勢力が選択されていた場合、壁を選択
    if (this.currentColorIndex >= this.colors.length) {
      this.currentColorIndex = 0;
      this.callbacks.onColorSelect(0);
    }

    // 再描画
    this.render();

    // キャンバスのカラーパレットを更新
    this.callbacks.onColorChange(0, this.colors[0]);
  }

  getColors(): string[] {
    return [...this.colors];
  }

  getGroupNames(): string[] {
    return [...this.groupNames];
  }

  getGroupsNum(): number {
    return this.colors.length - 1; // 壁を除く
  }

  getStageName(): string {
    return this.stageName || 'カスタムステージ';
  }
}
