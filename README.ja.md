<p align="center">
  <img src="public/brand/logo-icon.png" width="112" height="112" alt="Custom Case Studio logo" />
</p>

# Custom Case Studio — 3D スマホケースデザイナー

[![CI](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml/badge.svg)](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml)

**ライブデモ:** [custom3dcase.vercel.app](https://custom3dcase.vercel.app/)

[English](README.md) · [Bahasa Indonesia](README.id.md) · [中文（简体）](README.zh.md) · **日本語** · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md)

3D モデル上でスマホケースをカスタムデザインする Web アプリ：ケース背面に
模様を描いたり、画像・テキストを追加したり、機種やケース素材を選んだりして、
デザインや 3D レンダーをダウンロードできます。

Next.js 16、React 19、TypeScript、Tailwind CSS 4、
Three.js / @react-three/fiber / @react-three/drei で構築。

## プレビュー

![アニメーションデモ：Custom Case Studio でネオンサンセット風スマホケースをデザイン](docs/assets/preview.gif)

[高画質のデモ動画（MP4、9.2 秒）を見る](docs/assets/preview.mp4)

### スクリーンショット

**デスクトップエディター — ダークテーマ**

![3D スマホケースにネオンサンセットのカスタムデザインを表示したデスクトップエディター](docs/assets/desktop-editor.png)

**デスクトップエディター — ライトテーマ**

![同じカスタムスマホケースデザインをライトテーマで表示したデスクトップエディター](docs/assets/desktop-editor-light.png)

**モバイルエディター**

<p align="center">
  <img src="docs/assets/mobile-editor.png" alt="ボトムナビゲーションと 3D ケースプレビューを備えたレスポンシブなモバイルエディター" width="320" />
</p>

## インターフェース

- **状況に応じたチュートリアル**：初回は 3D ワークスペースをスポットライトで説明し、その後ツールの選択、レイヤー追加、エクスポートを開いたときなどに短いヒントが段階的に表示されます。ヒントは選択中の表示言語に従い、表示済み状態は `localStorage` に保存されます。

エディターのレイアウトは Adobe Photoshop の構成に倣っています：

- **上部ツールバー**（`src/components/PaintToolbar.tsx`）：すべての描画ツール
  （移動、ブラシ、スプレー、指先、ぼかし、消しゴム、領域塗りつぶし、スポイト、
  直線、矩形、楕円）、対称、シェイプモード、ブラシサイズ、不透明度、
  レイヤー/画像/テキスト追加ボタン。
- **ペイントレイヤー**（`src/components/LayerPanel.tsx`、`src/lib/paint-engine.ts`）：
  ツールバーまたはレイヤーパネルから Photoshop 風のペイントレイヤーをいくつでも
  追加できます。各ペイントレイヤーは独自のラスターキャンバスを持ち、ブラシ、
  消しゴム、塗りつぶし、シェイプ、対称は選択中のペイントレイヤーだけに作用し、
  レイヤー順で画像・テキストとの重なりが決まります。ペイントレイヤーは選択、
  名前変更、並べ替え、複製、非表示、ロック、削除が可能（最後の 1 つは削除不可）
  で、選択中のペイントレイヤーが非表示またはロックされている場合はメッセージ付きで
  描画がブロックされます。
- **3D ケース上で直接画像・テキストを編集**（`src/components/TransformGizmo.tsx`、
  `src/components/PainterOverlay.tsx`、`src/lib/layer-transform.ts`）：
  **画像**（または **テキスト** / ステッカー）を押すと、レイヤーが直接ケース上に
  表示され、**移動 (V)** ツールが自動で有効になります。3D ケース表面で：
  画像をドラッグして移動、角のハンドルをドラッグしてサイズ変更（画像の縦横比は
  固定）、上部のハンドルをドラッグして回転。変更は 2D のレイヤー & 印刷エリア
  パネルに即時同期され、元に戻す/やり直しの履歴に保存されます。ギズモは 3D
  レンダー PNG にはエクスポートされません。
- **キャンバスカーソル**（`src/lib/tool-cursors.ts`）：3D ビューポートのカーソルが
  アクティブなツールのアイコン（作業端にホットスポット）に変わります——ブラシ、
  スプレー、指先、ぼかし、消しゴム、領域塗りつぶし、スポイト、移動ツール。
  シェイプツール（直線、矩形、楕円）は **十字** カーソルを使用。ツールバーからでも
  キーボードショートカット V/B/S/U/K/E/F/I/L/R/O からでも適用されます。カメラ回転中
  （右クリック / Shift+ドラッグ）はカーソルが `grabbing` になり、離すと戻ります。
- **スプレー・指先・ぼかし**（`spray`、`smudge`、`blur`）：スプレーは柔らかい塗料の
  粒を散らします（ブラシが大きいほど密に）。指先は既存の色をドラッグに沿って
  引き伸ばし、ぼかしはブラシ下のピクセルを滑らかにします。対称・不透明度・
  ブラシサイズ・カメラ穴マスクに従い、アクティブなペイントレイヤーに描画します
  （非表示/ロック時はメッセージでブロック）。元に戻す/やり直しと Esc キャンセルにも
  対応します。
- **シェイプツール**（`line`、`rect`、`ellipse`）：シェイプが中央に自動配置される
  ことはありません。ユーザーがケース表面の開始点からドラッグして配置とサイズを
  決めます。ライブプレビューとカーソルに追従する **mm** サイズ表示付き。
  **Shift** を押すと正方形 / 円または 45° 単位の直線に固定、**Esc** でキャンセル。
  ドラッグせずにクリックしてもシェイプは作成されず、履歴も増えません。
- **左サイドバー**：機種選択、ケース素材、本体カラー、ステッカー、プロジェクト。
- **右サイドバー**：**レイヤー** パネル、**カラー** パネル、2D 印刷エリア +
  表示コントロール。
- **カラーパネル**（`src/components/ColorPanel.tsx`）：彩度/明度スクエアとドラッグ
  可能な色相スライダーを備えた HSV カラーピッカー、HEX & RGB 入力、クイック
  パレット、最近の色、**カスタムカラーバンク**（`localStorage` に保存）でブラシ
  色またはケース本体色に適用可能。
- **タブレット（768–1279px）**：左右パネルはヘッダーのドロワーボタンから開きます。
  **モバイル（<768px）**：上部ツールバーは表示されたまま（横スクロール可能）で、
  パネルは下部ナビゲーション（ケース、カラー、レイヤー、ステッカー、表示）から
  アクセスします。

## 言語

- 言語ピッカーは **ヘッダー** のドロップダウン（セグメントボタンではない）。
- デフォルト言語：**English**。ユーザーの選択は `localStorage`（`ccs.locale`）に
  保存され、`<html lang>` 属性もアクティブな言語に従います。
- 対応言語（10）：English、Bahasa Indonesia、中文（简体）、日本語、한국어、
  Español、Français、Deutsch、Português、Русский。
- English/Indonesian 辞書は `src/lib/i18n/dict-common.ts`、`dict-tools.ts`、
  `dict-panels.ts`、`dict-scene.ts` にあります。その他の言語辞書は
  `src/lib/i18n/locales/*.ts` にあり、`Record<TranslationKey, string>` 型なので
  コンパイル時に全キーの完全性が保証されます。言語一覧は
  `src/lib/i18n/languages.ts` で設定されています。

## 実行

```bash
npm install
npm run dev
```

[http://localhost:3000](http://localhost:3000) を開きます。

## 3D ケースモデル

ケースのジオメトリはミリメートル単位でプロシージャルに生成され
（`src/lib/outline.ts`、`src/lib/case-spec.ts`、`src/lib/case-geometry.ts`）、
シーンユニットにスケールされます（`1 unit = 35 mm`）。ケース形状は実際の保護
ケースに従います：側壁 + 丸みのあるエッジ、カメラ穴付きの背面プレート、前面
スクリーンのリップ、カメラ保護リップ、ボタンの凸部、底面の USB-C とスピーカー
開口部、そして歪みのない 5:12 比率の印刷パネル。

ケース内のカメラモジュール、スクリーンガラス、スマホ本体は形状と寸法の参照
として使用されています（単なる空のケースではありません）。スマホの寸法は以下の
公開資料を参照しています：

| アプリのモデル       | 参照                                   | 寸法 (mm)             | 出典                                                                |
| -------------------- | -------------------------------------- | --------------------- | ------------------------------------------------------------------- |
| iPhone 15 Pro        | Apple iPhone 15 Pro                    | 70.6 × 146.61 × 8.25  | Apple Accessory Design Guidelines（寸法図、Xem Studio 経由で引用）  |
| iPhone 15 Pro Max    | Apple iPhone 15 Pro Max                | 76.73 × 159.86 × 8.25 | 同上                                                                |
| iPhone 15            | Apple iPhone 15                        | 71.63 × 147.64 × 7.81 | 同上                                                                |
| Galaxy S24 Ultra     | Samsung Galaxy S24 Ultra               | 79.0 × 162.3 × 8.6    | Samsung 公式仕様；角丸半径 ≈ 6 mm；カメラ配置は公式レンダーから測定 |
| Pixel 8 Pro          | Google Pixel 8 Pro                     | 76.5 × 162.6 × 8.8    | Google Store 仕様；ビゾーとレンズは公式レンダーから測定             |
| Galaxy Z Fold5       | Samsung Galaxy Z Fold5（折りたたみ時） | 67.1 × 154.9 × 13.4   | Samsung 公式仕様；カメラ配置は公式レンダーから推定                  |
| Xiaomi 14            | Xiaomi 14                              | 71.5 × 152.8 × 8.2    | Xiaomi 公式仕様；カメラ配置は公式レンダーから推定                   |
| Xiaomi 14 Ultra      | Xiaomi 14 Ultra                        | 75.3 × 161.4 × 9.2    | Xiaomi 公式仕様；カメラ配置は公式レンダーから推定                   |
| Redmi Note 13 Pro 5G | Redmi Note 13 Pro 5G                   | 74.24 × 161.15 × 7.98 | Xiaomi 公式仕様；カメラ配置は公式レンダーから推定                   |
| Galaxy S24           | Samsung Galaxy S24                     | 70.6 × 147.0 × 7.6    | Samsung 公式仕様；カメラ配置は公式レンダーから推定                  |
| Galaxy A55           | Samsung Galaxy A55                     | 77.4 × 161.1 × 8.2    | Samsung 公式仕様；カメラ配置は公式レンダーから推定                  |

注：公式の寸法図に公開されていないカメラ位置（Pixel 8 Pro、Galaxy Z Fold5、Xiaomi 14、Xiaomi 14 Ultra、Redmi Note 13 Pro 5G、Galaxy S24、Galaxy A55、
S24 Ultra の一部レイアウト）は、公式レンダーから測定した推定値であり、メーカー
公式の数値ではありません。

## スクリプト

```bash
npm run dev    # 開発サーバー
npm run build  # 本番ビルド
npm run start  # ビルド結果を実行
npm run lint   # eslint
npm run typecheck # 型チェック（先に Next.js のルート型を生成）
```

## コントリビュート

コントリビュートを歓迎します！セットアップ、コーディング規約、翻訳ルール、プルリクエストのチェックリストは [`CONTRIBUTING.md`](CONTRIBUTING.md) をご覧ください。

## ライセンス

本プロジェクトは [Apache License 2.0](LICENSE) に基づいてライセンスされています。
全文は [`LICENSE`](LICENSE) ファイルを参照してください。

Copyright © 2026 ferdyanhandoko.

### 免責事項

This project is an independent open-source tool and is not affiliated with, endorsed by, or sponsored by Apple Inc. or any other device manufacturers. Device names (e.g., iPhone 15) are used solely to indicate case compatibility.
