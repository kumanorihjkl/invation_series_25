# 侵略ゲーム - Modern Edition

領土拡大シミュレーションゲームを、最新の技術スタックで再実装しました。

## 概要

このゲームは、地図上の各勢力（関東地方の都道府県）がランダムに領土を拡大し合う様子を眺めるシミュレーションです。ライフゲームのようにセルの色が次のターンで周りに伝播していきますが、勝敗はランダムで決まります。

## 技術スタック

- **TypeScript** - 型安全な開発環境
- **Vite** - 高速なビルドツール
- **Tailwind CSS** - モダンなスタイリング
- **Canvas API** - ゲーム描画

## 特徴

- ✨ モダンでシンプルなデザイン
- 📱 レスポンシブデザイン（モバイル対応）
- ⚡ 高速な描画とスムーズなアニメーション
- 🎮 直感的なコントロールパネル
- 📊 リアルタイム統計表示

## セットアップ

### 依存関係のインストール

```bash
npm install
```

### 開発サーバーの起動

```bash
npm run dev
```

ブラウザで `http://localhost:5173` を開いてゲームをプレイできます。

### 本番ビルド

```bash
npm run build
```

ビルドされたファイルは `dist` ディレクトリに生成されます。

### プレビュー

```bash
npm run preview
```

## 操作方法

1. **スタート/ストップボタン** - ゲームの開始/停止
2. **統計更新チェックボックス** - 統計表示の更新ON/OFF
3. **ゲーム速度スライダー** - ゲームの進行速度を調整（10-200ms）

## プロジェクト構造

```
/
├── index.html          # メインHTMLファイル
├── package.json        # npm設定
├── tsconfig.json       # TypeScript設定
├── vite.config.ts      # Vite設定
├── tailwind.config.js  # Tailwind CSS設定
└── src/
    ├── main.ts         # エントリーポイント
    ├── style.css       # メインCSS
    ├── types/
    │   └── game.ts     # 型定義
    ├── core/
    │   ├── config.ts       # ゲーム設定
    │   ├── mapData.ts      # マップデータ
    │   ├── GameState.ts    # ゲーム状態管理
    │   └── GameEngine.ts   # ゲームロジック
    ├── renderer/
    │   └── CanvasRenderer.ts  # Canvas描画
    └── ui/
        ├── ControlPanel.ts    # コントロールパネル
        └── StatsDisplay.ts    # 統計表示
```

## 元のゲームについて

このゲームは「【誰でも作れる】侵略シリーズ【コピペで遊べる】」をベースに、最新の技術で再実装したものです。

元のゲーム: [ニコニコ動画](http://www.nicovideo.jp/watch/sm3058430)

## ライセンス

このプロジェクトはオリジナルのゲームを最新技術で再実装したものです。
