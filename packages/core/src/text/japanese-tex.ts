// Han covers labels written entirely in kanji. Test the cheap case before scanning TeX comments.
const JAPANESE_TEXT = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\u3000-\u303f]/u;

export function hasJapaneseText(source: string): boolean {
  if (!JAPANESE_TEXT.test(source)) return false;
  // A control symbol such as \% consumes its percent before comment handling.
  const visible = source.replace(/\\[\s\S]|%[^\r\n]*/gu, token => token.startsWith("%") ? "" : token);
  return JAPANESE_TEXT.test(visible);
}

export type JapaneseFont = "auto" | "mincho" | "gothic";

export const japaneseFamilies = {
  mincho: "Harano Aji Mincho, Hiragino Mincho ProN, Yu Mincho, Noto Serif CJK JP, serif",
  gothic: "Harano Aji Gothic, Hiragino Kaku Gothic ProN, Yu Gothic, Noto Sans CJK JP, sans-serif"
};

// Use file names so TeX Live finds the fonts through kpathsea.
const mincho = "[BoldFont=HaranoAjiMincho-Bold.otf]{HaranoAjiMincho-Regular.otf}";
const gothic = "[BoldFont=HaranoAjiGothic-Bold.otf]{HaranoAjiGothic-Medium.otf}";

export function japanesePreambleLines(font: JapaneseFont = "auto", engine: "xelatex" | "lualatex" = "xelatex"): string[] {
  const main = font === "gothic" ? gothic : mincho;
  const sans = font === "mincho" ? mincho : gothic;
  if (engine === "lualatex") {
    if (font === "auto") return ["\\usepackage{luatexja}"];
    return ["\\usepackage{luatexja-fontspec}", "\\setmainjfont" + main, "\\setsansjfont" + sans];
  }
  return [
    "\\usepackage{xeCJK}",
    "\\setCJKmainfont" + main,
    "\\setCJKsansfont" + sans,
    font === "auto" ? "\\setCJKmonofont{HaranoAjiGothic-Medium.otf}" : "\\setCJKmonofont" + main
  ];
}
