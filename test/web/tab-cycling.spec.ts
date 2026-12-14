/** @vitest-environment jsdom */
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { useEditorStore } from "../../packages/app/src/store/store";
import { TabStrip } from "../../packages/app/src/ui/TabStrip";

it("cycles through visible document order in both directions without taking plain Tab or modal keys", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const initial = useEditorStore.getState();
  const host = document.createElement("div");
  const root = createRoot(host);
  const input = document.createElement("textarea");
  document.body.append(host, input);
  const current = () => useEditorStore.getState().activeDocumentId;
  const press = async (options: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", { key: "Tab", ctrlKey: true, cancelable: true, bubbles: true, ...options });
    await act(() => { input.dispatchEvent(event); });
    return event.defaultPrevented;
  };
  const dialog = document.createElement("dialog");
  try {
    await act(() => { root.render(createElement(TabStrip, {})); });
    expect(await press()).toBe(false);
    const first = current();
    await act(() => { initial.dispatch({ type: "NEW_DOCUMENT" }); });
    const second = current();
    await act(() => { initial.dispatch({ type: "NEW_DOCUMENT" }); });
    const last = current();
    expect(await press()).toBe(true);
    expect(current()).toBe(first);
    expect(await press({ shiftKey: true })).toBe(true);
    expect(current()).toBe(last);
    await press({ shiftKey: true });
    expect(current()).toBe(second);
    await act(() => { initial.dispatch({ type: "REORDER_TABS", fromId: first, toId: last }); });
    await press();
    expect(current()).toBe(last);
    await press();
    expect(current()).toBe(first);
    expect(host.querySelector('[aria-selected="true"]')?.getAttribute("data-testid")).toBe("tab-" + first);
    for (const options of [{ ctrlKey: false }, { altKey: true }, { metaKey: true }, { isComposing: true }]) {
      expect(await press(options)).toBe(false);
    }
    dialog.open = true;
    document.body.append(dialog);
    expect(await press()).toBe(false);
    expect(current()).toBe(first);
  } finally {
    await act(() => { root.unmount(); });
    dialog.remove();
    host.remove();
    input.remove();
    useEditorStore.setState(initial);
    vi.unstubAllGlobals();
  }
});
