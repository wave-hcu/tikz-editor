/** @vitest-environment jsdom */
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { APP_MENU_COMMAND_IDS as ID, APP_MENU_DEFINITION } from "../../packages/app/src/app-menu";
import { LocaleContext } from "../../packages/app/src/i18n/useLocale";
import { loadSettings } from "../../packages/app/src/settings/storage";
import { useSettingsStore } from "../../packages/app/src/settings/useSettingsStore";
import { changedCommand, commandBindings, commandKeys, readShortcuts, toolTitle, withShortcuts } from "../../packages/app/src/ui/keyboard-shortcuts";
import { ShortcutSettings } from "../../packages/app/src/ui/ShortcutSettings";
import { TOOL_BUTTONS, toolModeFromShortcut } from "../../packages/app/src/ui/tool-config";

it("keeps defaults, releases previous keys and updates toolbar and menu hints", () => {
  expect(withShortcuts(APP_MENU_DEFINITION, {})).toBe(APP_MENU_DEFINITION);
  const changes = readShortcuts({ addCircle: "G", addGrid: "C", addRect: "" });
  expect(toolModeFromShortcut("g", changes)).toBe("addCircle");
  expect(toolModeFromShortcut("C", changes)).toBe("addGrid");
  expect(toolModeFromShortcut("r", changes)).toBeNull();
  expect(toolModeFromShortcut("r")).toBe("addRect");
  const circle = TOOL_BUTTONS.find(tool => tool.mode === "addCircle")!;
  expect(toolTitle(circle, "円 (C)", changes)).toBe("円 (G)");
  const insert = withShortcuts(APP_MENU_DEFINITION, changes).find(s => s.id === "insert")!;
  expect(insert.items).toContainEqual(expect.objectContaining({ commandId: ID.INSERT_CIRCLE, accelerator: "G" }));
  const rect = insert.items.find(item => item.kind === "command" && item.commandId === ID.INSERT_RECT);
  expect(rect).toBeDefined();
  expect(rect).not.toHaveProperty("accelerator");
});

it("keeps fixed keys unavailable and treats corrupted or conflicting overrides as defaults", () => {
  expect(readShortcuts({ addCircle: "R" })).toEqual({});
  expect(readShortcuts({ unknown: "G", addGrid: 5, [ID.SAVE_DOCUMENT]: "CmdOrCtrl+Z" })).toEqual({});
  for (const binding of commandBindings) if (binding.key) expect(commandKeys).toContain(binding.key);
  for (const key of ["Tab", "X", "C", "V", "A", "Z", "Y", "Q", "Shift+D", "Shift+A", "Shift+E", "Shift+Z"]) {
    expect(commandKeys).not.toContain("CmdOrCtrl+" + key);
  }
});

it("matches modified commands on both platforms and leaves unrelated keys alone", () => {
  const changes = readShortcuts({ [ID.SAVE_DOCUMENT]: "CmdOrCtrl+Shift+S" });
  for (const modifier of [{ ctrlKey: true }, { metaKey: true }]) {
    const event = (key: string, shiftKey = false) => new KeyboardEvent("keydown", { ...modifier, key, shiftKey });
    expect(changedCommand(event("S", true), changes)?.id).toBe(ID.SAVE_DOCUMENT);
    expect(changedCommand(event("s"), changes)).toBeNull();
    expect(changedCommand(event("s"), {})).toBeUndefined();
    expect(changedCommand(event("Tab", true), changes)).toBeUndefined();
  }
  const file = withShortcuts(APP_MENU_DEFINITION, changes).find(s => s.id === "file")!;
  expect(file.items).toContainEqual(expect.objectContaining({ commandId: ID.SAVE_DOCUMENT, accelerator: "CmdOrCtrl+Shift+S" }));
});

it("edits Japanese shortcut settings, prevents conflicts and resets only shortcuts", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const before = useSettingsStore.getState().settings;
  const host = document.createElement("div");
  const root = createRoot(host);
  const field = (id: string) => host.querySelector<HTMLSelectElement>('[id="shortcut-' + id + '"]')!;
  const change = async (id: string, value: string) => {
    await act(async () => {
      field(id).value = value;
      field(id).dispatchEvent(new Event("change", { bubbles: true }));
    });
  };
  try {
    await act(async () => { root.render(createElement(LocaleContext.Provider, { value: "ja" }, createElement(ShortcutSettings))); });
    expect(host.textContent).toContain("割り当てなし");
    expect(field("addGrid").querySelector<HTMLOptionElement>('option[value="C"]')?.disabled).toBe(true);
    await change("addCircle", "");
    await change("addGrid", "C");
    await change(ID.SAVE_DOCUMENT_AS, "CmdOrCtrl+Shift+S");
    expect(loadSettings().shortcuts).toEqual({ addCircle: "", addGrid: "C", [ID.SAVE_DOCUMENT_AS]: "CmdOrCtrl+Shift+S" });
    await act(async () => { host.querySelector("button")!.click(); });
    expect(loadSettings().shortcuts).toEqual({});
    expect(field("addCircle").value).toBe("C");
    expect(loadSettings().general).toEqual(before.general);
  } finally {
    await act(async () => { root.unmount(); });
    useSettingsStore.getState().updateShortcuts(before.shortcuts ?? {});
    useSettingsStore.setState({ settings: before });
    vi.unstubAllGlobals();
  }
});
