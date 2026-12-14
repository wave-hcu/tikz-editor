// Han covers labels written entirely in kanji. Test the cheap case before scanning TeX comments.
const JAPANESE_TEXT = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\u3000-\u303f]/u;

export function hasJapaneseText(source: string): boolean {
  if (!JAPANESE_TEXT.test(source)) return false;
  // A control symbol such as \% consumes its percent before comment handling.
  const visible = source.replace(/\\[\s\S]|%[^\r\n]*/gu, token => token.startsWith("%") ? "" : token);
  return JAPANESE_TEXT.test(visible);
}

// Use file names so a TeX Live installation also finds the fonts through kpathsea.
export const XELATEX_JAPANESE_PREAMBLE = [
  "\\usepackage{xeCJK}",
  "\\setCJKmainfont[BoldFont=HaranoAjiMincho-Bold.otf]{HaranoAjiMincho-Regular.otf}",
  "\\setCJKsansfont[BoldFont=HaranoAjiGothic-Bold.otf]{HaranoAjiGothic-Medium.otf}",
  "\\setCJKmonofont{HaranoAjiGothic-Medium.otf}"
];
