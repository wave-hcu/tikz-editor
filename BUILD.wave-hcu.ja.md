# TikZ Editor 非公式 wave-hcu 版のビルド

[本家](https://github.com/DominikPeters/tikz-editor)から派生した開発版です．
wave-hcu ブランチへの push で GitHub Actions の「Build wave-hcu」が動きます．
各環境でパッケージを作成して検査し，ジョブ終了時に破棄します．
成果物を手元に残す場合は，以下の手順でビルドしてください．
GitHub Pages，Releases，Actions の成果物へのアップロードは行いません．

## 準備

Node.js 22 と npm を用意して，リポジトリのルートで `npm ci` を実行します．
デスクトップ版には Rust stable と各 OS の [Tauri 開発環境](https://v2.tauri.app/start/prerequisites/) が必要です．

## Windows x64 ポータブル版

Windows の PowerShell で実行します．

```powershell
npm run -w @tikz-editor/desktop tauri:build:portable -- --ci -- --locked
./apps/desktop/scripts/package-portable.ps1
```

`apps/desktop/src-tauri/target/portable/` の ZIP を書き込み可能なフォルダーに展開して，`tikz-editor.exe` を起動します．
WebView2 Runtime が必要です．設定や復旧データは隣の `tikz-editor-data` に保存されます．

## macOS

```sh
npm run -w @tikz-editor/desktop tauri:build -- --ci --bundles app --config '{"bundle":{"createUpdaterArtifacts":false}}' -- --locked
```

出力先は `apps/desktop/src-tauri/target/release/bundle/macos/TikZ Editor.app` です．

## Web

```sh
npm run -w @tikz-editor/web build -- --base=./
python3 -m http.server 8000 --bind 127.0.0.1 --directory apps/web/dist
```

ブラウザーで [ローカル版](http://127.0.0.1:8000/) を開きます．

## 開発版の注意点

配布用の署名や公証は行いません．デスクトップ版の更新案内は本家を参照するため，
wave-hcu 版を維持するには更新案内からのインストールを避けてください．
本家の著作権表示と利用条件は [LICENSE](LICENSE) に記載されています．
