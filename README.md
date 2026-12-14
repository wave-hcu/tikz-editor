# TikZ Editor

**WYSIWYG editor for TikZ diagrams in LaTeX**

You can start from scratch or edit an existing TikZ figure, or even directly open your paper tex file to edit its images. The TikZ code gets instantly updated as you move around elements, without disturbing existing formatting such as line breaks and spaces.

The app makes fine-tuning the positions of elements easy and instant, without needing to recompile. It supports all common TikZ features including \foreach loops.

The app is free and open source (MIT licensed, code on GitHub). It works on the web or as a lightweight desktop app with some extra features.

**Try it:** [tikz.dev/editor](https://tikz.dev/editor)

<img src="https://tikz.dev/editor/assets/app-screenshot-2400-CwojZiE5.webp">

## Features

- **Visual canvas** with drawing tools: shapes, paths, curves, freehand, Bézier, rectangles, circles, and more
- **Live source editor** with TikZ syntax highlighting, autocompletion, and number scrubbing
- **Two-way sync**: edit visually or in code — changes reflect instantly in both views
- **Export** to SVG, PDF, or PNG
- **Import** from SVG, IPE, or PPTX
- **Multi-figure support** for documents with multiple TikZ pictures

## Desktop App

Available for macOS, Windows, and Linux with additional features:

- Native file dialogs and system clipboard integration
- AI assistant for help with TikZ
- Automatic updates

Download from [tikz.dev/editor](https://tikz.dev/editor).

[Code signing policy](https://tikz.dev/editor/#code-signing-policy)

## Supported TikZ Features

The editor supports a wide range of TikZ constructs:

- **Shapes**: 25+ built-in shapes including rectangle, circle, ellipse, diamond, polygon, star, arrows, callouts, and more
- **Paths**: lines, curves, rectangles, circles, arcs, grids
- **Curves**: Bézier curves with control points
- **Trees**: child operations, tree layout, level/sibling styling
- **Matrices**: matrix nodes with cell alignment
- **Loops**: `\foreach` in all forms (statement, path, node)
- **Styling**: colors, line styles, fill patterns, shading, transforms

Some features have partial support (decorations, graphs, plots). Advanced constructs like `let` operations are not yet implemented.

## Getting Started

1. Open the editor at [tikz.dev/editor](https://tikz.dev/editor)
2. Start with the example or write your own TikZ code
3. Use the drawing tools in the toolbar to add and edit elements
4. Export your diagram when ready

## 日本語で使う

ブラウザーまたは OS の優先言語が日本語の場合は、メニューが日本語で開きます。「設定」→「一般」→「表示言語」で日本語と英語を切り替えられます。macOS のデスクトップ版ではアプリメニュー、Web 版では「ファイル」から設定を開きます。

デスクトップ版で日本語のラベルを含む TikZ 図を開き、「ファイル」→「コンパイルした図を表示…」を選ぶと、XeLaTeX と dvisvgm で日本語の字形を含む SVG を生成します。TeX Live または MacTeX の XeLaTeX、xeCJK、原ノ味フォント（haranoaji）が必要です。dvisvgm がない環境では、同じ操作で PDF をプレビュー・保存できます。Web 版では同じ画面から LaTeX ソースをダウンロードし、`xelatex tikz-export.tex` で PDF を作成できます。

日本語の Beamer スライドもデスクトップ版で PDF にコンパイルできます。エンジン指定のない日本語原稿には XeLaTeX を使用します。`% !TeX program = lualatex` を指定した原稿には LuaLaTeX と LuaTeX-ja を使用できます。

## Development

See [DEVELOPMENT.md](DEVELOPMENT.md) for build instructions, architecture overview, and contribution guidelines.

## License

MIT
