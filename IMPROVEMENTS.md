# プロジェクト改善点

このドキュメントは、侵略ゲームプロジェクトの改善点をカテゴリ別にまとめたものです。

## 目次

- [パフォーマンス関連](#パフォーマンス関連)
- [バグ・潜在的問題](#バグ潜在的問題)
- [アーキテクチャ・設計](#アーキテクチャ設計)
- [ユーザー体験](#ユーザー体験)
- [セキュリティ・バリデーション](#セキュリティバリデーション)
- [テスト・品質](#テスト品質)
- [その他](#その他)
- [優先度別まとめ](#優先度別まとめ)

---

## 🚀 パフォーマンス関連

### 1. 戦闘処理の非効率性

**場所**: `src/core/processBattle.ts:4`

**問題**:
```typescript
const cellStrength = new Array(maxCells).fill(0).map(() => Math.random());
```
毎ターン全セル分の乱数配列を生成しているが、実際に使われるのは境界セルのみ。大きなマップでは無駄が多い。

**改善案**:
- 必要な時だけ乱数を生成する遅延評価
- または、セルごとに乱数を生成する関数を渡す

**実装例**:
```typescript
// 遅延評価バージョン
export const processBattleCore = (previousMap: number[], width: number, height: number): number[] => {
  const currentMap = [...previousMap];
  const getCellStrength = (index: number) => Math.random(); // 必要な時だけ生成

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const baseIndex = y * width + x;
      if (previousMap[baseIndex] === 0) continue;

      let strongestTerritory = previousMap[baseIndex];
      let strongestValue = getCellStrength(baseIndex);

      // 隣接セルのチェック...
    }
  }
  return currentMap;
};
```

---

### 2. 全マップ再描画

**場所**: `src/core/GameEngine.ts:79`, `src/renderer/CanvasRenderer.ts:45`

**問題**:
```typescript
if (this.updateCallback) {
  this.updateCallback(hasChanges);
}
```
`hasChanges`フラグを渡しているが、実際には常に`renderAll()`を呼んでいる。`renderChanges()`メソッドは未使用。

**改善案**:
- 変更されたセルのインデックスを`Set<number>`で追跡
- `CanvasRenderer.renderChanges()`を実際に活用

**実装例**:
```typescript
// GameEngine.ts
private update(): void {
  const changedCells = new Set<number>();

  for (let i = 0; i < currentMap.length; i++) {
    if (previousMap[i] !== currentMap[i]) {
      changedCells.add(i);
      this.stateManager.updateMap(i, currentMap[i]);
    }
    // ...
  }

  if (this.updateCallback) {
    this.updateCallback(changedCells);
  }
}
```

---

### 3. 統計計算の二重ループ

**場所**: `src/core/GameEngine.ts:63-73`

**問題**:
セル更新と統計更新を同じループで行っているが、統計が不要な時も全セルを走査している。

**改善案**:
- 統計更新を別のメソッドに分離
- `updateStats`が`false`の時は統計計算をスキップ

**実装例**:
```typescript
private update(): void {
  // マップ更新
  for (let i = 0; i < currentMap.length; i++) {
    if (previousMap[i] !== currentMap[i]) {
      hasChanges = true;
      this.stateManager.updateMap(i, currentMap[i]);
    }
  }

  // 統計は必要な時だけ計算
  const state = this.stateManager.getState();
  if (state.updateStats) {
    this.updateStatistics(currentMap);
  }
}

private updateStatistics(map: number[]): void {
  this.stateManager.resetTerritoryCounts();
  for (let i = 0; i < map.length; i++) {
    this.stateManager.incrementTerritoryCount(map[i]);
  }
}
```

---

## 🐛 バグ・潜在的問題

### 4. コメントアウトされたコード

**場所**:
- `src/main.ts:69-72`
- `src/core/GameState.ts:51-53, 88-90`

**問題**:
使わないコードが残っている。混乱の元になる。

```typescript
// this.controlPanel.setToggleStatsCallback(() => {
//   const state = this.stateManager.getState();
//   this.stateManager.setUpdateStats(!state.updateStats);
// });
```

**改善案**:
- 不要なら削除
- 必要なら有効化して機能を完成させる

---

### 5. ゲーム終了時の通知なし

**場所**: `src/core/GameEngine.ts:86-88`

**問題**:
```typescript
if (activeTerritories.length <= 1) {
  this.stop();
}
```
ゲームが終了しても何も通知されない。ユーザーが気づかない可能性がある。

**改善案**:
コールバックで終了を通知し、勝者を表示する。

**実装例**:
```typescript
// GameEngine.ts
private onGameEnd?: (winner: Territory | null) => void;

setGameEndCallback(callback: (winner: Territory | null) => void): void {
  this.onGameEnd = callback;
}

private update(): void {
  // ...
  const activeTerritories = territories.filter((t, idx) => idx !== 0 && t.cellCount > 0);
  if (activeTerritories.length <= 1) {
    this.stop();
    if (this.onGameEnd) {
      this.onGameEnd(activeTerritories[0] || null);
    }
  }
}

// main.ts
this.gameEngine.setGameEndCallback((winner) => {
  if (winner) {
    alert(`🎉 ${winner.name} の勝利！`);
  } else {
    alert('ゲーム終了');
  }
});
```

---

### 6. エラーハンドリングの不足

**場所**: `src/ui/ControlPanel.ts:148-150`

**問題**:
```typescript
alert(`ステージのインポートに失敗しました:\n${error instanceof Error ? error.message : String(error)}`);
```
ファイル読み込みエラーを`alert`で表示するのみ。エラー詳細がユーザーに伝わらない。

**改善案**:
- トースト通知システムの導入
- より具体的なエラーメッセージ
- エラーログの保存

**実装例**:
```typescript
// utils/notifications.ts
export class NotificationManager {
  static showError(title: string, message: string): void {
    // トースト通知を表示
    const toast = document.createElement('div');
    toast.className = 'fixed top-4 right-4 bg-red-500 text-white px-6 py-4 rounded-lg shadow-lg z-50';
    toast.innerHTML = `
      <div class="font-bold">${title}</div>
      <div class="text-sm mt-1">${message}</div>
    `;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 5000);
  }
}
```

---

## 🏗️ アーキテクチャ・設計

### 7. 状態管理の不整合

**場所**: `src/core/GameState.ts`

**問題**:
```typescript
getState(): GameState {
  return { ...this.state };  // シャローコピーを返す
}

updateMap(index: number, value: number): void {
  this.state.previousMap[index] = this.state.currentMap[index];
  this.state.currentMap[index] = value;  // 直接変更
}
```
`getState()`は不変性を保証するかのように見えるが、シャローコピーなので配列は共有される。一貫性がない。

**改善案**:
- 完全にイミュータブルなパターン（Redux風）に統一
- または、ゲッターで常に元の状態を返す（パフォーマンス重視）

**実装例（イミュータブル版）**:
```typescript
getState(): Readonly<GameState> {
  return this.state;  // 読み取り専用として返す
}

// 更新は新しい状態を生成
private setState(updates: Partial<GameState>): void {
  this.state = { ...this.state, ...updates };
}
```

---

### 8. コンポーネントの再レンダリング

**場所**: `src/ui/ControlPanel.ts:184-204`

**問題**:
```typescript
stageSelect.innerHTML = `
  ${stageOptions}
  <option value="create">✨ 新規作成</option>
  <option value="import">📁 JSONファイルをインポート...</option>
`;
```
`updateStageSelect()`で全HTMLを再生成している。既存のイベントリスナーが重複登録される可能性がある。

**改善案**:
- オプションだけを動的に追加/削除
- イベントデリゲーションを使用

**実装例**:
```typescript
updateStageSelect(newStageIndex: number): void {
  const stageSelect = document.getElementById('stageSelect') as HTMLSelectElement;
  if (!stageSelect) return;

  // 既存のカスタムステージオプションのみを削除
  const options = Array.from(stageSelect.options);
  options.forEach(opt => {
    if (opt.value.match(/^\d+$/) && parseInt(opt.value) >= getBuiltinStagesCount()) {
      opt.remove();
    }
  });

  // 新しいカスタムステージを追加
  const builtinCount = getBuiltinStagesCount();
  stages.slice(builtinCount).forEach((stage, i) => {
    const option = new Option(`[カスタム] ${stage.stageName}`, (builtinCount + i).toString());
    stageSelect.add(option, stageSelect.options.length - 2); // "新規作成"の前に挿入
  });

  stageSelect.value = newStageIndex.toString();
  this.currentStageIndex = newStageIndex;
}
```

---

### 9. グローバル状態への依存

**場所**: `src/core/config.ts:14`

**問題**:
```typescript
export let stage: Stage = stages[0];
```
ミュータブルなエクスポートはバグの温床。どこからでも変更可能。

**改善案**:
- 状態管理クラスに統合
- getter/setterで制御
- または`const`で不変にしてステージ切り替えは別の仕組みで

**実装例**:
```typescript
// config.ts
class StageManager {
  private currentStageIndex: number = 0;

  getCurrentStage(): Stage {
    return stages[this.currentStageIndex];
  }

  setStageIndex(index: number): void {
    if (index >= 0 && index < stages.length) {
      this.currentStageIndex = index;
    }
  }

  addCustomStage(customStage: Stage): number {
    stages.push(customStage);
    return stages.length - 1;
  }
}

export const stageManager = new StageManager();
export { stages }; // 読み取り専用として公開
```

---

## 💅 ユーザー体験

### 10. カスタムステージの削除機能なし

**場所**: `src/utils/storageManager.ts:59`, `src/ui/ControlPanel.ts`

**問題**:
`StorageManager.removeCustomStage()`は実装されているが、UIから呼び出せない。

**改善案**:
- ControlPanelにステージ削除ボタンを追加
- 確認ダイアログを表示

**実装例**:
```typescript
// ControlPanel.ts
private render(): void {
  const stageOptions = stages.map((s, index) => {
    const prefix = index >= builtinCount ? '[カスタム] ' : '';
    const deleteBtn = index >= builtinCount ?
      `<button data-delete="${index}" class="text-red-500 hover:text-red-700 ml-2">🗑️</button>` : '';
    return `
      <option value="${index}">
        ${prefix}${s.stageName || `ステージ ${index + 1}`}
      </option>
    `;
  }).join('');

  // ...
}

private attachEventListeners(): void {
  // ...

  // ステージ削除ボタン
  this.container.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const deleteIndex = target.dataset.delete;

    if (deleteIndex) {
      const index = parseInt(deleteIndex);
      const stage = stages[index];

      if (confirm(`"${stage.stageName}" を削除しますか？`)) {
        // localStorageから削除
        const customStages = StorageManager.loadCustomStages();
        const customStage = customStages[index - getBuiltinStagesCount()];
        if (customStage) {
          StorageManager.removeCustomStage(customStage.id);
          // ページをリロード
          window.location.reload();
        }
      }
    }
  });
}
```

---

### 11. Undo/Redo機能なし

**場所**: `src/editor/` (エディター全般)

**問題**:
エディターで間違えたら最初からやり直し。使い勝手が悪い。

**改善案**:
- コマンドパターンでヒストリー管理
- Ctrl+Z / Ctrl+Yのサポート

**実装例**:
```typescript
// editor/CommandHistory.ts
interface Command {
  execute(): void;
  undo(): void;
}

class DrawCommand implements Command {
  constructor(
    private canvas: EditorCanvas,
    private index: number,
    private oldColor: number,
    private newColor: number
  ) {}

  execute(): void {
    this.canvas.setCell(this.index, this.newColor);
  }

  undo(): void {
    this.canvas.setCell(this.index, this.oldColor);
  }
}

export class CommandHistory {
  private history: Command[] = [];
  private currentIndex: number = -1;

  execute(command: Command): void {
    // 現在位置以降の履歴を削除
    this.history.splice(this.currentIndex + 1);

    command.execute();
    this.history.push(command);
    this.currentIndex++;
  }

  undo(): void {
    if (this.currentIndex >= 0) {
      this.history[this.currentIndex].undo();
      this.currentIndex--;
    }
  }

  redo(): void {
    if (this.currentIndex < this.history.length - 1) {
      this.currentIndex++;
      this.history[this.currentIndex].execute();
    }
  }
}

// キーボードショートカット
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 'z') {
    e.preventDefault();
    commandHistory.undo();
  }
  if (e.ctrlKey && e.key === 'y') {
    e.preventDefault();
    commandHistory.redo();
  }
});
```

---

### 12. ゲームのリセット機能がない

**場所**: `src/ui/ControlPanel.ts`, `src/main.ts`

**問題**:
「ストップ」を押すとゲームが止まるだけ。最初からやり直したい時に不便。

**改善案**:
- リセットボタンを追加
- または、ストップ状態で「スタート」を押したらリセット確認

**実装例**:
```typescript
// ControlPanel.ts
private render(): void {
  this.container.innerHTML = `
    <div class="bg-white rounded-lg shadow-md p-4">
      <div class="flex flex-col gap-4">
        <!-- ... -->
        <div class="flex gap-2">
          <button
            id="startStopBtn"
            class="flex-1 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors"
          >
            スタート
          </button>
          <button
            id="resetBtn"
            class="px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white font-semibold rounded-lg transition-colors"
            title="ゲームをリセット"
          >
            🔄
          </button>
        </div>
        <!-- ... -->
      </div>
    </div>
  `;
}

setResetCallback(callback: () => void): void {
  this.onReset = callback;
}

private attachEventListeners(): void {
  // ...
  const resetBtn = document.getElementById('resetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (confirm('ゲームをリセットしますか？')) {
        if (this.onReset) this.onReset();
      }
    });
  }
}

// main.ts
this.controlPanel.setResetCallback(() => {
  if (this.stateManager.getState().isRunning) {
    this.gameEngine.stop();
  }
  this.stateManager.resetGame();
  this.renderer.renderAll();
  this.updateStats();
  this.controlPanel.resetStartStopButton();
});
```

---

### 13. モバイル対応の不完全

**場所**: `src/editor/EditorCanvas.ts` (タッチイベント)

**問題**:
エディターでタッチ操作が考慮されていない可能性。

**改善案**:
- タッチイベント（touchstart, touchmove, touchend）のサポート
- ピンチズームの無効化または対応

**実装例**:
```typescript
// EditorCanvas.ts
private attachEventListeners(): void {
  // マウスイベント
  this.canvas.addEventListener('mousedown', this.handleStart.bind(this));
  this.canvas.addEventListener('mousemove', this.handleMove.bind(this));
  this.canvas.addEventListener('mouseup', this.handleEnd.bind(this));

  // タッチイベント
  this.canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    this.handleStart({
      offsetX: touch.clientX - this.canvas.offsetLeft,
      offsetY: touch.clientY - this.canvas.offsetTop
    });
  });

  this.canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    this.handleMove({
      offsetX: touch.clientX - this.canvas.offsetLeft,
      offsetY: touch.clientY - this.canvas.offsetTop
    });
  });

  this.canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    this.handleEnd();
  });
}

private handleStart(e: { offsetX: number; offsetY: number }): void {
  this.isDrawing = true;
  this.draw(e.offsetX, e.offsetY);
}

private handleMove(e: { offsetX: number; offsetY: number }): void {
  if (this.isDrawing) {
    this.draw(e.offsetX, e.offsetY);
  }
}

private handleEnd(): void {
  this.isDrawing = false;
}
```

---

## 🔒 セキュリティ・バリデーション

### 14. localStorage容量制限未考慮

**場所**: `src/utils/storageManager.ts:25`

**問題**:
```typescript
localStorage.setItem(STORAGE_KEY, JSON.stringify(customStages));
```
localStorageは約5MBの制限がある。大きなステージを大量に保存するとエラー。

**改善案**:
- try-catchでQuotaExceededErrorをキャッチ
- 古いステージを自動削除する機能
- 容量警告の表示

**実装例**:
```typescript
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
    const data = JSON.stringify(customStages);
    localStorage.setItem(STORAGE_KEY, data);
    return id;
  } catch (e) {
    if (e instanceof Error && e.name === 'QuotaExceededError') {
      // 容量不足の場合、最も古いステージを削除して再試行
      if (customStages.length > 1) {
        customStages.sort((a, b) => a.timestamp - b.timestamp);
        customStages.shift(); // 最も古いものを削除

        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(customStages));
          console.warn('古いステージを削除して保存しました');
          return id;
        } catch (retryError) {
          throw new Error('ストレージ容量が不足しています。不要なステージを削除してください。');
        }
      }
      throw new Error('ストレージ容量が不足しています。');
    }

    console.error('Failed to save custom stage:', e);
    throw new Error('カスタムステージの保存に失敗しました');
  }
}

static getStorageInfo(): { used: number; total: number; percentage: number } {
  let used = 0;
  for (let key in localStorage) {
    if (localStorage.hasOwnProperty(key)) {
      used += localStorage[key].length + key.length;
    }
  }

  const total = 5 * 1024 * 1024; // 約5MB
  return {
    used,
    total,
    percentage: (used / total) * 100
  };
}
```

---

### 15. XSSの可能性

**場所**: `src/ui/ControlPanel.ts:43`

**問題**:
```typescript
return `<option value="${index}">${prefix}${s.stageName || `ステージ ${index + 1}`}</option>`;
```
`stageName`がエスケープされていない。悪意あるJSONで攻撃可能性がある。

**改善案**:
HTMLエスケープ関数を使用

**実装例**:
```typescript
// utils/htmlHelpers.ts
export function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ControlPanel.ts
import { escapeHtml } from '../utils/htmlHelpers';

private render(): void {
  const stageOptions = stages.map((s, index) => {
    const prefix = index >= builtinCount ? '[カスタム] ' : '';
    const stageName = escapeHtml(s.stageName || `ステージ ${index + 1}`);
    return `<option value="${index}">${prefix}${stageName}</option>`;
  }).join('');
  // ...
}
```

---

### 16. サイズ検証の矛盾

**場所**: `editor.html:42`, `src/editor/editorMain.ts:38`

**問題**:
```html
<!-- editor.html -->
<input type="number" id="widthInput" value="16" min="4" max="200">
```

```typescript
// editorMain.ts
if (this.width > 513) {
  alert('サイズは4〜512の範囲で指定してください');
}
```

HTMLとTypeScriptで検証ルールが異なる。

**改善案**:
定数を共有化

**実装例**:
```typescript
// constants/editorConfig.ts
export const EDITOR_CONSTRAINTS = {
  MIN_SIZE: 4,
  MAX_SIZE: 512,
  MIN_GROUPS: 3,
  MAX_GROUPS: 16,
  DEFAULT_WIDTH: 16,
  DEFAULT_HEIGHT: 16
} as const;

// editor.html (Viteのグローバル定数として注入)
<input
  type="number"
  id="widthInput"
  value="16"
  min="4"
  max="512"
>

// editorMain.ts
import { EDITOR_CONSTRAINTS } from '../constants/editorConfig';

private initializeEditor(): void {
  // ...
  if (
    this.width < EDITOR_CONSTRAINTS.MIN_SIZE ||
    this.width > EDITOR_CONSTRAINTS.MAX_SIZE ||
    this.height < EDITOR_CONSTRAINTS.MIN_SIZE ||
    this.height > EDITOR_CONSTRAINTS.MAX_SIZE
  ) {
    alert(
      `サイズは${EDITOR_CONSTRAINTS.MIN_SIZE}〜${EDITOR_CONSTRAINTS.MAX_SIZE}の範囲で指定してください`
    );
    return;
  }
}
```

---

## 🧪 テスト・品質

### 17. テストコードがない

**問題**:
特に`processBattleCore`のような純粋関数はユニットテスト必須。バグの温床になる。

**改善案**:
- Vitestを導入
- コアロジックのユニットテストを追加
- CI/CDでテストを自動実行

**実装例**:
```bash
# インストール
npm install -D vitest @vitest/ui
```

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
  },
});

// src/core/__tests__/processBattle.test.ts
import { describe, it, expect } from 'vitest';
import { processBattleCore } from '../processBattle';

describe('processBattleCore', () => {
  it('壁セル(0)は変更されない', () => {
    const width = 3;
    const height = 3;
    const previousMap = [
      0, 0, 0,
      0, 1, 0,
      0, 0, 0
    ];

    const result = processBattleCore(previousMap, width, height);

    // 壁はすべて0のまま
    expect(result[0]).toBe(0);
    expect(result[2]).toBe(0);
    expect(result[6]).toBe(0);
  });

  it('隣接する4方向のセルと戦闘が発生する', () => {
    const width = 3;
    const height = 3;
    const previousMap = [
      1, 1, 1,
      1, 2, 1,
      1, 1, 1
    ];

    const result = processBattleCore(previousMap, width, height);

    // 中央のセル(index=4)は周りの1か自身の2のどちらかになる
    expect([1, 2]).toContain(result[4]);
  });

  it('マップサイズが正しく処理される', () => {
    const width = 5;
    const height = 5;
    const previousMap = new Array(25).fill(1);

    const result = processBattleCore(previousMap, width, height);

    expect(result.length).toBe(25);
  });
});

// package.json
{
  "scripts": {
    "test": "vitest",
    "test:ui": "vitest --ui",
    "test:coverage": "vitest --coverage"
  }
}
```

---

### 18. JSDocコメントがない

**場所**: すべての公開API

**問題**:
関数の使い方やパラメータの説明がない。IDEの補完で情報が得られない。

**改善案**:
主要な公開APIにJSDocを追加

**実装例**:
```typescript
/**
 * 戦闘処理のコア関数
 *
 * 各セルは隣接する4方向（上下左右）のセルとランダムな強さで戦闘を行い、
 * 最も強い勢力に塗り替えられる。値が0のセルは壁として扱われ、変更されない。
 *
 * @param previousMap - 前のターンのマップ状態（1次元配列）
 * @param width - マップの幅（セル数）
 * @param height - マップの高さ（セル数）
 * @returns 戦闘後の新しいマップ状態
 *
 * @example
 * ```typescript
 * const map = [0, 1, 2, 0, 1, 2, 0, 1, 2];
 * const newMap = processBattleCore(map, 3, 3);
 * ```
 */
export const processBattleCore = (
  previousMap: number[],
  width: number,
  height: number
): number[] => {
  // ...
}

/**
 * ゲーム状態を管理するクラス
 *
 * ゲームの全状態（マップ、勢力、ターン数など）を保持し、
 * 状態の取得・更新を提供する。
 */
export class GameStateManager {
  /**
   * 現在のゲーム状態のコピーを取得
   *
   * @returns ゲーム状態のシャローコピー
   */
  getState(): GameState {
    return { ...this.state };
  }

  /**
   * 指定されたセルの値を更新
   *
   * @param index - セルのインデックス（0 〜 width*height-1）
   * @param value - 新しい勢力ID
   */
  updateMap(index: number, value: number): void {
    // ...
  }
}
```

---

### 19. 型安全性の向上余地

**場所**: `src/types/game.ts:8`

**問題**:
```typescript
initialMap: number[];
```
1D配列だが、2D座標として扱う箇所が多い。型レベルで制約がない。

**改善案**:
- ブランド型で`MapData`として区別
- 座標計算をユーティリティ関数化
- 境界チェックを型で保証

**実装例**:
```typescript
// types/game.ts
export type MapIndex = number & { readonly __brand: 'MapIndex' };
export type Coordinate = { x: number; y: number };

export interface Stage {
  stageName?: string;
  width: number;
  height: number;
  groupsNum: number;
  colors: string[];
  groupNames: string[];
  initialMap: number[];
}

// utils/mapHelpers.ts
/**
 * 2D座標を1Dインデックスに変換
 */
export function coordToIndex(x: number, y: number, width: number): MapIndex {
  return (y * width + x) as MapIndex;
}

/**
 * 1Dインデックスを2D座標に変換
 */
export function indexToCoord(index: MapIndex, width: number): Coordinate {
  const x = (index as number) % width;
  const y = Math.floor((index as number) / width);
  return { x, y };
}

/**
 * 座標が範囲内かチェック
 */
export function isValidCoord(
  coord: Coordinate,
  width: number,
  height: number
): boolean {
  return coord.x >= 0 && coord.x < width && coord.y >= 0 && coord.y < height;
}

/**
 * 隣接する4方向の座標を取得
 */
export function getNeighbors(
  coord: Coordinate,
  width: number,
  height: number
): Coordinate[] {
  const directions = [
    { x: 0, y: -1 },  // 上
    { x: 0, y: 1 },   // 下
    { x: -1, y: 0 },  // 左
    { x: 1, y: 0 },   // 右
  ];

  return directions
    .map(d => ({ x: coord.x + d.x, y: coord.y + d.y }))
    .filter(c => isValidCoord(c, width, height));
}

// processBattle.ts（リファクタ版）
export const processBattleCore = (
  previousMap: number[],
  width: number,
  height: number
): number[] => {
  const currentMap = [...previousMap];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const coord: Coordinate = { x, y };
      const index = coordToIndex(x, y, width);

      if (previousMap[index] === 0) continue;

      const neighbors = getNeighbors(coord, width, height);
      // ... 戦闘処理
    }
  }

  return currentMap;
};
```

---

## 📦 その他

### 20. マジックナンバー

**場所**:
- `src/core/GameEngine.ts:43` - ゲーム速度の閾値
- `src/renderer/CanvasRenderer.ts:10` - セルサイズのデフォルト値
- `src/ui/ControlPanel.ts:74-75` - スライダーの最小・最大値

**問題**:
数値がハードコードされており、意味が分かりにくい。変更が困難。

**改善案**:
定数として名前付け

**実装例**:
```typescript
// constants/gameConfig.ts
export const GAME_CONFIG = {
  DEFAULT_GAME_SPEED: 20,
  MIN_GAME_SPEED: 10,
  MAX_GAME_SPEED: 200,
  DEFAULT_CELL_SIZE: 5,
  WALL_TERRITORY_ID: 0,
} as const;

// GameEngine.ts
import { GAME_CONFIG } from '../constants/gameConfig';

if (elapsed >= state.gameSpeed) {
  this.update();
  this.lastUpdateTime = currentTime;
}

// CanvasRenderer.ts
constructor(
  canvas: HTMLCanvasElement,
  stateManager: GameStateManager,
  cellSize: number = GAME_CONFIG.DEFAULT_CELL_SIZE
) {
  // ...
}

// ControlPanel.ts
<input
  type="range"
  id="speedSlider"
  min="${GAME_CONFIG.MIN_GAME_SPEED}"
  max="${GAME_CONFIG.MAX_GAME_SPEED}"
  value="${GAME_CONFIG.DEFAULT_GAME_SPEED}"
  class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
/>
```

---

### 21. アクセシビリティ

**場所**: HTML全般、特に`index.html`, `editor.html`

**問題**:
- `canvas`要素にaria-label なし
- フォーカス管理が不十分
- キーボードショートカットなし
- カラーコントラスト未検証

**改善案**:
- ARIAラベルの追加
- キーボードショートカット（スペースでポーズなど）
- フォーカストラップの実装
- WAI-ARIAガイドライン準拠

**実装例**:
```html
<!-- index.html -->
<canvas
  id="gameCanvas"
  class="max-w-full h-auto"
  role="img"
  aria-label="侵略ゲームのマップ表示"
  tabindex="0"
></canvas>

<!-- ControlPanel.ts -->
<button
  id="startStopBtn"
  class="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors"
  aria-label="ゲームを開始"
  aria-pressed="false"
>
  スタート
</button>
```

```typescript
// main.ts - キーボードショートカット
document.addEventListener('keydown', (e) => {
  // スペースキーでゲームの開始/停止
  if (e.code === 'Space' && !e.target?.['tagName']?.match(/INPUT|TEXTAREA/)) {
    e.preventDefault();
    const state = this.stateManager.getState();
    if (state.isRunning) {
      this.gameEngine.stop();
    } else {
      this.gameEngine.start();
    }
  }

  // Rキーでリセット
  if (e.code === 'KeyR' && !e.target?.['tagName']?.match(/INPUT|TEXTAREA/)) {
    e.preventDefault();
    if (confirm('ゲームをリセットしますか？')) {
      this.stateManager.resetGame();
      this.renderer.renderAll();
    }
  }
});

// aria-live領域で状態変化を通知
<div
  id="gameStatus"
  class="sr-only"
  role="status"
  aria-live="polite"
  aria-atomic="true"
></div>

// ゲーム状態変化時
const statusEl = document.getElementById('gameStatus');
if (statusEl) {
  statusEl.textContent = `ゲームが${state.isRunning ? '開始' : '停止'}されました。ターン数: ${state.turn}`;
}
```

---

### 22. i18n対応なし

**場所**: プロジェクト全体

**問題**:
日本語がハードコードされている。将来的な多言語対応が困難。

**改善案**:
- i18nライブラリの導入（i18next等）
- メッセージを外部化
- 言語切り替え機能

**実装例**:
```typescript
// locales/ja.json
{
  "game": {
    "title": "侵略シリーズ '25",
    "start": "スタート",
    "stop": "ストップ",
    "reset": "リセット",
    "gameSpeed": "ゲーム速度",
    "turn": "ターン",
    "winner": "{{name}} の勝利！"
  },
  "editor": {
    "title": "ステージエディタ",
    "width": "横幅",
    "height": "縦幅",
    "startEditor": "エディタを開始"
  }
}

// locales/en.json
{
  "game": {
    "title": "Invasion Series '25",
    "start": "Start",
    "stop": "Stop",
    "reset": "Reset",
    "gameSpeed": "Game Speed",
    "turn": "Turn",
    "winner": "{{name}} wins!"
  },
  "editor": {
    "title": "Stage Editor",
    "width": "Width",
    "height": "Height",
    "startEditor": "Start Editor"
  }
}

// utils/i18n.ts
type TranslationKey = string;
type Translations = Record<string, any>;

class I18n {
  private currentLocale: string = 'ja';
  private translations: Record<string, Translations> = {};

  async loadLocale(locale: string): Promise<void> {
    const module = await import(`../locales/${locale}.json`);
    this.translations[locale] = module.default;
    this.currentLocale = locale;
  }

  t(key: TranslationKey, params?: Record<string, string>): string {
    const keys = key.split('.');
    let value: any = this.translations[this.currentLocale];

    for (const k of keys) {
      value = value?.[k];
    }

    if (typeof value !== 'string') {
      return key;
    }

    // パラメータ置換
    if (params) {
      return value.replace(/\{\{(\w+)\}\}/g, (_, key) => params[key] || '');
    }

    return value;
  }

  setLocale(locale: string): void {
    this.loadLocale(locale);
  }
}

export const i18n = new I18n();

// 使用例
import { i18n } from './utils/i18n';

await i18n.loadLocale('ja');

// ControlPanel.ts
startStopBtn.textContent = i18n.t('game.start');

// ゲーム終了時
alert(i18n.t('game.winner', { name: winner.name }));
```

---

## 📊 優先度別まとめ

### 🔴 高優先度（機能・バグ）

すぐに対応すべき重要な問題。ユーザー体験や安全性に直結。

| # | 項目 | 理由 |
|---|------|------|
| 5 | ゲーム終了時の通知 | ユーザビリティの基本 |
| 4 | コメントアウトコードの削除 | コードの保守性 |
| 14 | localStorage容量エラー対応 | データロスの防止 |
| 15 | XSS対策 | セキュリティリスク |
| 6 | エラーハンドリング改善 | ユーザー体験の向上 |

### 🟡 中優先度（UX・品質）

ユーザー体験と開発効率を大きく改善する項目。

| # | 項目 | 理由 |
|---|------|------|
| 10 | カスタムステージ削除機能 | 基本機能の欠如 |
| 12 | リセット機能 | ユーザー要望が高い |
| 7 | 状態管理の一貫性 | バグの温床 |
| 17 | テストコード追加 | 品質保証 |
| 9 | グローバル状態への依存 | アーキテクチャの改善 |
| 16 | サイズ検証の矛盾 | バリデーションの一貫性 |

### 🟢 低優先度（最適化・機能追加）

あれば便利だが、現状でも動作する項目。時間があれば対応。

| # | 項目 | 理由 |
|---|------|------|
| 1 | 戦闘処理の非効率性 | パフォーマンス最適化 |
| 2 | 全マップ再描画 | パフォーマンス最適化 |
| 3 | 統計計算の二重ループ | パフォーマンス最適化 |
| 11 | Undo/Redo | エディターの利便性 |
| 13 | モバイル対応の完全化 | エディターのタッチ対応 |
| 18 | JSDoc追加 | 開発者体験の向上 |
| 19 | 型安全性の向上 | コードの堅牢性 |
| 20 | マジックナンバー | 可読性・保守性 |
| 21 | アクセシビリティ改善 | インクルーシブデザイン |
| 22 | i18n対応 | 国際化 |
| 8 | コンポーネントの再レンダリング | 軽微なパフォーマンス問題 |

---

## 🎯 推奨実装順序

段階的に改善を進める場合の推奨順序：

### フェーズ1: 緊急バグ修正（1-2日）
1. #4 コメントアウトコード削除
2. #15 XSS対策
3. #5 ゲーム終了通知
4. #14 localStorage容量エラー対応

### フェーズ2: 基本機能の完成（3-5日）
5. #10 カスタムステージ削除機能
6. #12 リセット機能
7. #6 エラーハンドリング改善
8. #16 サイズ検証の統一

### フェーズ3: アーキテクチャ改善（1週間）
9. #7 状態管理のリファクタリング
10. #9 グローバル状態の整理
11. #20 マジックナンバーの定数化
12. #18 JSDoc追加

### フェーズ4: 品質向上（1-2週間）
13. #17 テストコード追加
14. #19 型安全性の向上
15. #8 レンダリング最適化

### フェーズ5: UX向上（1週間）
16. #11 Undo/Redo機能
17. #13 モバイル対応完全化
18. #21 アクセシビリティ改善

### フェーズ6: パフォーマンス最適化（オプション）
19. #1 戦闘処理の最適化
20. #2 差分レンダリング
21. #3 統計計算の最適化

### フェーズ7: 将来対応（オプション）
22. #22 i18n対応

---

## 📝 実装時の注意点

1. **バックアップを取る**: 大きな変更の前にgitでコミットまたはブランチを作成
2. **1つずつ実装**: 複数の改善を同時に行わず、1つずつテストして確認
3. **破壊的変更の回避**: 既存のステージデータとの互換性を保つ
4. **パフォーマンス測定**: 最適化前後で実際に計測する
5. **ユーザーテスト**: 機能追加後は実際のユーザーフィードバックを得る

---

## 🔗 参考資料

- [TypeScript Best Practices](https://www.typescriptlang.org/docs/handbook/declaration-files/do-s-and-don-ts.html)
- [Web Accessibility Guidelines (WCAG)](https://www.w3.org/WAI/WCAG21/quickref/)
- [JavaScript Design Patterns](https://www.patterns.dev/)
- [Vitest Documentation](https://vitest.dev/)
- [Canvas API Performance Tips](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas)
