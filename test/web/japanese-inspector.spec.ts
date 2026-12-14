import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LocaleContext } from "../../packages/app/src/i18n/useLocale";
import { getTranslator, type Locale } from "../../packages/app/src/i18n/locale";
import { computeSnapshot } from "../../packages/app/src/compute";
import { makeInitialState } from "../../packages/app/src/store/reducer";
import type { EditorStore } from "../../packages/app/src/store/store";
import { InspectorPanel } from "../../packages/app/src/ui/inspector-panel/InspectorPanel";
import { localizeOptions } from "../../packages/app/src/ui/inspector-panel/localize-options";
import { DeckField } from "../../packages/app/src/ui/inspector-panel/deck-fields";

const store = vi.hoisted(() => ({ state: null as EditorStore | null }));
vi.mock("../../packages/app/src/store/store", () => ({
  useEditorStore: Object.assign((selector: (state: EditorStore) => unknown) => selector(store.state!), { getState: () => store.state }),
}));

const source = String.raw`\begin{tikzpicture}\node[draw,rectangle,align=center]{Title};\end{tikzpicture}`;
const panel = (locale: Locale) => renderToStaticMarkup(createElement(LocaleContext.Provider, { value: locale }, createElement(InspectorPanel)));

describe("Japanese inspector", () => {
  it("translates picture settings and node attributes while preserving document text", async () => {
    const { snapshot } = await computeSnapshot({ id: "japanese-inspector", source, activeRootId: "figure:0" });
    store.state = { ...makeInitialState(), source, activeRootId: "figure:0", snapshot, dispatch: vi.fn() };
    expect(panel("ja")).toContain("図の範囲");
    expect(panel("ja")).toContain("内容に合わせる");
    expect(panel("en")).toContain("Auto from content");
    store.state = { ...store.state, selectedElementIds: new Set(["path:0"]) };
    const html = panel("ja");
    expect(html).toContain("内側の余白");
    expect(html).toContain('aria-label="回転"');
    expect(html).toContain("長方形");
    expect(html).toContain("テキスト幅");
    expect(store.state.source).toBe(source);
  });

  it("preserves option values and authored slide titles with names that match UI labels", () => {
    const options = [{ label: "Rectangle", value: "rectangle" }, { label: "Circle", value: "circle" }];
    expect(localizeOptions(options, getTranslator("ja"))).toEqual([
      { label: "長方形", value: "rectangle" }, { label: "円", value: "circle" },
    ]);
    const html = renderToStaticMarkup(createElement(LocaleContext.Provider, { value: "ja" },
      createElement(DeckField, { field: { kind: "text", id: "title", label: "Title", value: "Title", write: null }, onCommit: vi.fn() })));
    expect(html).toContain("タイトル");
    expect(html).toContain('value="Title"');
  });
});
