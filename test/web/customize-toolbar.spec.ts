/** @vitest-environment jsdom */
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { LocaleContext } from "../../packages/app/src/i18n/useLocale";
import { loadSettings } from "../../packages/app/src/settings/storage";
import { useSettingsStore } from "../../packages/app/src/settings/useSettingsStore";
import { useEditorStore } from "../../packages/app/src/store/store";
import { Toolbar } from "../../packages/app/src/ui/Toolbar";
import { DEFAULT_TOOLBAR, toolbarItems } from "../../packages/app/src/ui/toolbar-items";

it("recovers a usable toolbar from unknown or duplicated tool ids", () => {
  expect(toolbarItems(["missing"])).toEqual(DEFAULT_TOOLBAR);
  expect(toolbarItems(["addCircle", "missing", "addCircle", "select"]).map(item => item.id))
    .toEqual(["addCircle", "select"]);
});

it("migrates implicit boundaries and remembers layouts without any separators", () => {
  const ids = ["select", "addNode", "addLine"];
  expect(toolbarItems(ids).map(item => item.kind)).toEqual(["tool", "separator", "tool", "separator", "tool"]);
  expect(toolbarItems(ids, 2).map(item => item.id)).toEqual(ids);
  expect(toolbarItems(["separator:0", "missing"], 2)).toEqual(DEFAULT_TOOLBAR);
});

it("reorders tools, pins a triangle, reloads, cancels and restores defaults", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const originalShow = HTMLDialogElement.prototype.showModal;
  const originalClose = HTMLDialogElement.prototype.close;
  const originalEditor = useEditorStore.getState();
  const originalSettings = useSettingsStore.getState().settings;
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
  const host = document.createElement("div");
  const root = createRoot(host);
  const button = (label: string) => {
    const match = Array.from(host.querySelectorAll("button")).find(element =>
      (element.getAttribute("aria-label") ?? element.textContent) === label);
    if (!match) throw new Error("Missing button " + label);
    return match;
  };
  const click = (label: string) => act(() => { button(label).click(); });
  try {
    await act(async () => { root.render(createElement(Toolbar, { onPresentationOptions: vi.fn() })); });
    await click("Customize Toolbar");
    const drag = async (label: string, type: string) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(event, "dataTransfer", { value: { setData: vi.fn() } });
      await act(() => { button("Hide " + label).closest("[draggable]")!.dispatchEvent(event); });
    };
    await drag("Magnify", "dragstart");
    await drag("Select", "dragover");
    await drag("Select", "drop");
    await click("Hide Matrix");
    await click("Add Separator");
    await click("Add Separator");
    await click("Hide Separator");
    await click("Save");
    const separators = () => host.querySelectorAll('[role="separator"][aria-orientation="vertical"]');
    expect(separators()).toHaveLength(5);
    const saved = loadSettings();
    expect(saved.general.toolbarVersion).toBe(2);
    await act(() => { useSettingsStore.setState({ settings: saved }); });
    expect(separators()).toHaveLength(5);
    await click("Customize Toolbar");
    const previous = saved.general.toolbar!;
    const index = previous.findIndex(id => id.startsWith("separator:"));
    await click("Move Separator down");
    await click("Save");
    expect(loadSettings().general.toolbar?.[index + 1]).toBe(previous[index]);
    await click("Customize Toolbar");
    for (let i = 0; i < 5; i++) await click("Hide Separator");
    await click("Save");
    await act(() => { useSettingsStore.setState({ settings: loadSettings() }); });
    expect(separators()).toHaveLength(0);
    await click("Customize Toolbar");
    await click("Add Isosceles triangle");
    await click("Move Isosceles triangle up");
    await click("Save");
    const settings = loadSettings();
    expect(settings.general.toolbar?.slice(0, 2)).toEqual(["magnify", "select"]);
    expect(settings.general.toolbar?.slice(-2)).toEqual(["shape:isosceles triangle", "addBucket"]);
    expect(settings.general.toolbar).not.toContain("addMatrix");
    expect(button("Chart")).toBeDefined();
    await act(() => { useSettingsStore.setState({ settings }); });
    await click("Isosceles triangle");
    expect(useEditorStore.getState()).toMatchObject({ toolMode: "addShape", selectedAddShape: "isosceles triangle" });
    await click("Customize Toolbar");
    await click("Restore Defaults");
    await click("Cancel");
    expect(button("Isosceles triangle").getAttribute("aria-pressed")).toBe("true");
    await click("Customize Toolbar");
    await click("Restore Defaults");
    await click("Save");
    expect(button("Matrix")).toBeDefined();
    expect(host.querySelector('[aria-label="Isosceles triangle"]')).toBeNull();
    expect(toolbarItems(loadSettings().general.toolbar)).toEqual(DEFAULT_TOOLBAR);
    await act(() => {
      root.render(createElement(LocaleContext.Provider, { value: "ja" },
        createElement(Toolbar, { onPresentationOptions: vi.fn() })));
    });
    await click("ツールバーをカスタマイズ");
    await click("区切り線を追加");
    await click("区切り線を上へ移動");
    await click("二等辺三角形を追加");
    await click("保存");
    expect(button("二等辺三角形")).toBeDefined();
    expect(loadSettings().general.toolbar?.at(-1)).toBe("shape:isosceles triangle");
  } finally {
    await act(() => { root.unmount(); });
    useEditorStore.setState(originalEditor);
    useSettingsStore.setState({ settings: originalSettings });
    HTMLDialogElement.prototype.showModal = originalShow;
    HTMLDialogElement.prototype.close = originalClose;
    vi.unstubAllGlobals();
  }
});
