# 開発ガイド

[English](DEVELOPMENT.md) | 日本語 · [エディタの使い方](README.ja.md)

## 開発環境の起動

日本語化ブランチを取得し，リポジトリのルートで依存パッケージをインストールします．

```bash
git clone --branch feature/japanese-localization https://github.com/wave-hcu/tikz-editor.git
cd tikz-editor
npm ci
```

ブラウザで開発するには，次のコマンドを実行し，Vite が表示するローカル URL を開きます．

```bash
npm run -w @tikz-editor/web dev
```

デスクトップ版には Rust と各 OS 用の Tauri 開発環境が必要です．ルートから次のコマンドでアプリを起動できます．

```bash
npm run -w @tikz-editor/desktop tauri:dev
```

## 構成

1. **パーサ**（`packages/core/src/parser`）が TikZ ソースを読み取り，書式を保持した抽象構文木と診断情報を生成します．
2. **意味解析**（`packages/core/src/semantic`）がスタイル，座標変換，座標，パスの意味を解決し，シーングラフを構築します．
3. **SVG バックエンド**（`packages/core/src/svg`）がシーンの各要素から SVG を生成します．
4. **レンダリング API**（`packages/core/src/render`）がソースから SVG までの処理をまとめます．

Web 版（`apps/web`）は Vite と React，デスクトップ版（`apps/desktop`）は Tauri v2 を使用します．エディタの UI は `packages/app` で共有しています．

## ビルドとテスト

以下はリポジトリのルートで実行します．

| 目的 | コマンド |
| --- | --- |
| 型チェック | `npm run typecheck` |
| 本番コードの静的解析 | `npm run lint:prod` |
| テスト一式 | `npm test` |
| 機能対応表の整合性テスト | `npm run test:capabilities` |
| PGF 用例の回帰テスト | `npm run test:corpus` |
| Web 版の E2E テスト（Playwright） | `npm run test:e2e` |
| Firefox または WebKit での E2E テスト | `npm run test:e2e:firefox`，`npm run test:e2e:webkit` |
| 全対象ブラウザでの E2E テスト | `npm run test:e2e:all-browsers` |
| デスクトップ版の E2E テスト | `npm run test:desktop:e2e` |
| コアパッケージのビルド | `npm run build` |
| Web 版のビルド | `npm run -w @tikz-editor/web build` |

### TeX との描画比較

ひとつの用例を TeX の出力と比較するには，入力ファイルを指定します．PGF マニュアルのソースを指定すると，用例ごとに両方の結果を並べたギャラリーを生成します．出力先は `artifacts/renderer-compare/` です．

```bash
npm run compare:renderers -- --input path/to/snippet.tex
npm run compare:pgf-docs -- --source-file pgfmanual-en-tikz-paths.tex
```

## 機能対応表と用例集

対応機能は `packages/core/src/capabilities/` の `feature-ids.ts`，`matrix.ts`，`registries.ts` で管理します．CI は `test/capabilities.spec.ts` で整合性を検証します．

`pgf-docs/` と `pgf-src/` は，必要に応じて手元に置く参照用ディレクトリです．Git の管理対象から除外されています．前者には用例テストや描画比較で使う PGF マニュアルのソース，後者には PGF の実装を置きます．`pgf-docs/` がないときは，用例集の回帰テストをスキップします．

## Codespaces

Codespace の作成時に，`.devcontainer/devcontainer.json` が `npm run codespaces:startup` を実行し，Linux 版 Tauri の依存パッケージの導入と前提パッケージのビルドを行います．

## 性能計測

計測用のシナリオは `apps/web/profiling/` にあります．ルートからは次のように，全体，特定のシナリオ，またはカテゴリを指定して実行できます．

```bash
npm run profile:web
npm run profile:web -- --scenario paper-drag
npm run profile:web -- --category canvas-edit
```

`apps/web/` で実行する場合は次のコマンドを使います．

```bash
npm run profile
npm run profile -- --scenario scope-edit
npm run profile -- --category paper
```

シナリオ ID は `actions`，`basic-drag`，`paper-selection`，`paper-drag`，`paper-color`，`scope-edit`，`dense-path-edit`，`path-tool` です．カテゴリは `actions`，`basic-drag`，`paper`，`canvas-edit` です．

結果は `apps/web/profiling/traces/` に `<scenario-id>-<variant-id>.cpuprofile` と `<scenario-id>-report.json` の形式で保存されます．環境変数 `TIKZ_PROFILE_VERBOSE=1` で詳細ログを有効にできます．解析や比較には次のコマンドを使います．

```bash
npm run profile:web:analyze -- apps/web/profiling/traces/paper-drag-visible.cpuprofile --dist apps/web/dist
npm run profile:web:compare -- apps/web/profiling/traces/paper-drag-visible.cpuprofile apps/web/profiling/traces/paper-drag-hidden-both-panels.cpuprofile --dist apps/web/dist --app-only
npm run profile:web:compare-report -- apps/web/profiling/traces/paper-drag-report.json apps/web/profiling/traces/scope-edit-report.json
```
