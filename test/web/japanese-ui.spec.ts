import { buildCanvasContextMenuDefinition } from "../../packages/app/src/context-menu";
import type { AppMenuItem } from "../../packages/app/src/app-menu";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleContext } from "../../packages/app/src/i18n/useLocale";
import { getTranslator, type Locale } from "../../packages/app/src/i18n/locale";
import { japaneseUI } from "../../packages/app/src/i18n/ja-ui";
import { UnsavedChangesModal } from "../../packages/app/src/ui/UnsavedChangesModal";
import { FileConflictModal } from "../../packages/app/src/ui/FileConflictModal";

describe("localized document actions", () => {
  const unsaved = (value: Locale, documentTitles: string[]) => renderToStaticMarkup(
    createElement(LocaleContext.Provider, { value },
      createElement(UnsavedChangesModal, { documentTitles, onChoose() {} })));

  it("keeps names intact and localizes the question and decisions", () => {
    const html = unsaved("ja", ["Save"]);
    expect(html).toContain("「Save」への変更を保存しますか？");
    expect(html).toContain("保存しない");
    expect(html).toContain("キャンセル");
    expect(unsaved("ja", ["A", "B"])).toContain("2 件の文書への変更を保存しますか？");
    expect(unsaved("en", ["Save"])).toContain("Do you want to save the changes made to “Save”?");
  });

  it("distinguishes reloading from overwriting and escaping the dialog", () => {
    const html = renderToStaticMarkup(createElement(LocaleContext.Provider, { value: "ja" },
      createElement(FileConflictModal, { documentTitle: "図 {name}.tex", onChoose() {} })));
    expect(html).toContain("「図 {name}.tex」が TikZ Editor の外で変更されました．");
    for (const action of ["ディスクから再読み込み", "そのまま上書き保存", "キャンセル"]) expect(html).toContain(action);
  });

  it("translates canvas commands and their nested menu labels", () => {
    const t = getTranslator("ja");
    const missing = new Set<string>();
    function visit(items: readonly AppMenuItem[]) {
      for (const item of items) {
        if (item.kind !== "command" && item.kind !== "submenu") continue;
        if (t(item.label) === item.label) missing.add(item.label);
        if (item.kind === "submenu") visit(item.items);
      }
    }
    Object.values(buildCanvasContextMenuDefinition({
      includeFlattenForeach: true,
      includePathSubmenuForSingleSelection: true,
      includeEditEquationForSingleNode: true
    })).forEach(visit);
    expect([...missing]).toEqual([]);
  });

  it("keeps placeholders in both languages and leaves unknown messages alone", () => {
    const tokens = (s: string) => s.match(/\{\w+\}/gu)?.sort() ?? [];
    for (const [key, value] of Object.entries(japaneseUI)) {
      expect(tokens(value), key).toEqual(tokens(key));
      expect(getTranslator("en")(key)).toBe(key);
    }
    expect(getTranslator("ja")("{shift} keep proportions", { shift: "⇧" })).toBe("⇧ で縦横比を維持");
    expect(getTranslator("ja")("custom.tex")).toBe("custom.tex");
  });
});
