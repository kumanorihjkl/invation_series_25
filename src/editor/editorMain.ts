import '../style.css';
import { EditorCanvas } from './EditorCanvas';
import { EditorToolbox, type ToolboxCallbacks } from './EditorToolbox';
import { StorageManager } from '../utils/storageManager';
import type { Stage } from '../types/game';

class StageEditor {
  private canvas?: EditorCanvas;
  private toolbox?: EditorToolbox;
  private width: number = 0;
  private height: number = 0;
  private groupsNum: number = 0;

  constructor() {
    this.setupInitialPanel();
  }

  private setupInitialPanel(): void {
    const initBtn = document.getElementById('initCanvasBtn');
    if (initBtn) {
      initBtn.addEventListener('click', () => this.initializeEditor());
    }
  }

  private initializeEditor(): void {
    const widthInput = document.getElementById('widthInput') as HTMLInputElement;
    const heightInput = document.getElementById('heightInput') as HTMLInputElement;

    this.width = parseInt(widthInput.value);
    this.height = parseInt(heightInput.value);
    this.groupsNum = 3; // デフォルトで3勢力

    // バリデーション
    if (
      this.width < 4 ||
      this.width > 513 ||
      this.height < 4 ||
      this.height > 513
    ) {
      alert(
        'サイズは4〜512の範囲で指定してください'
      );
      return;
    }

    // パネルを切り替え
    const setupPanel = document.getElementById('setupPanel');
    const editorPanel = document.getElementById('editorPanel');

    if (setupPanel && editorPanel) {
      setupPanel.classList.add('hidden');
      editorPanel.classList.remove('hidden');
    }

    // エディタを初期化
    this.canvas = new EditorCanvas(
      'editorCanvas',
      'backgroundCanvas',
      this.width,
      this.height
    );

    const callbacks: ToolboxCallbacks = {
      onColorSelect: (colorIndex: number) => {
        this.canvas?.setColor(colorIndex);
      },
      onModeChange: (mode) => {
        this.canvas?.setMode(mode);
      },
      onBackgroundUpload: (image: HTMLImageElement) => {
        this.canvas?.setBackgroundImage(image);
      },
      onBackgroundClear: () => {
        this.canvas?.clearBackground();
      },
      onOpacityChange: (opacity: number) => {
        this.canvas?.setOpacity(opacity);
      },
      onGroupNameChange: (_index: number, _name: string) => {
        // 名前が変更されたら何もしない（既に内部で管理されている）
      },
      onColorChange: (_index: number, _color: string) => {
        // 色が変更されたらキャンバスを更新
        if (this.toolbox) {
          const colors = this.toolbox.getColors();
          this.canvas?.setColorPalette(colors);
        }
      },
      onDownloadJSON: () => {
        this.downloadJSON();
      },
      onSaveAndNavigate: () => {
        this.saveAndNavigate();
      },
    };

    this.toolbox = new EditorToolbox('toolbox', this.groupsNum, callbacks);

    // 初期カラーパレットを設定
    this.canvas.setColorPalette(this.toolbox.getColors());
  }

  private createStageData(): Stage {
    if (!this.canvas || !this.toolbox) {
      throw new Error('Editor not initialized');
    }

    const mapData = this.canvas.getMapData();
    const colors = this.toolbox.getColors();
    const groupNames = this.toolbox.getGroupNames();
    const stageName = this.toolbox.getStageName();

    return {
      stageName: stageName,
      width: this.width,
      height: this.height,
      groupsNum: colors.length, // 壁を含む実際の勢力数
      colors: colors,
      groupNames: groupNames,
      initialMap: mapData,
    };
  }

  private downloadJSON(): void {
    try {
      const stage = this.createStageData();

      const json = JSON.stringify(stage, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const now = new Date();
      const timestamp = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0'),
        String(now.getHours()).padStart(2, '0'),
        String(now.getMinutes()).padStart(2, '0'),
        String(now.getSeconds()).padStart(2, '0'),
      ].join('');

      const link = document.createElement('a');
      link.href = url;
      link.download = `stage-${timestamp}.json`;
      link.click();

      URL.revokeObjectURL(url);

      alert('JSONファイルをダウンロードしました');
    } catch (error) {
      alert(
        `エクスポートに失敗しました:\n${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  private saveAndNavigate(): void {
    try {
      const stage = this.createStageData();

      // バリデーション
      if (!this.validateStage(stage)) {
        return;
      }

      // localStorageに保存
      StorageManager.saveCustomStage(stage);

      alert(
        `✓ ${stage.stageName}を保存しました!\n\nゲーム画面に移動します。`
      );

      // ゲーム画面に遷移
      window.location.href = '/index.html';
    } catch (error) {
      alert(
        `保存に失敗しました:\n${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  private validateStage(stage: Stage): boolean {
    // 基本的なバリデーション
    if (stage.width < 4 || stage.width > 513) {
      alert('幅は4〜512の範囲で指定してください');
      return false;
    }

    if (stage.height < 4 || stage.height > 513) {
      alert('高さは4〜512の範囲で指定してください');
      return false;
    }

    if (stage.groupsNum < 3 || stage.groupsNum > 16) {
      alert('勢力数（壁を含む）は3〜16の範囲で指定してください');
      return false;
    }

    if (stage.colors.length !== stage.groupsNum) {
      alert('色の数が勢力数と一致しません');
      return false;
    }

    if (stage.groupNames.length !== stage.groupsNum) {
      alert('勢力名の数が勢力数と一致しません');
      return false;
    }

    if (stage.initialMap.length !== stage.width * stage.height) {
      alert('マップデータのサイズが正しくありません');
      return false;
    }

    // マップデータの値が範囲内かチェック
    for (let i = 0; i < stage.initialMap.length; i++) {
      const value = stage.initialMap[i];
      if (value < 0 || value >= stage.groupsNum) {
        alert(
          `マップデータに不正な値が含まれています (位置: ${i}, 値: ${value})`
        );
        return false;
      }
    }

    return true;
  }
}

// アプリケーションを起動
document.addEventListener('DOMContentLoaded', () => {
  new StageEditor();
});
