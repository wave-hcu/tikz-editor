import { APP_MENU_COMMAND_IDS as ID, type AppMenuCommandId, type AppMenuDefinition, type AppMenuItem } from "../app-menu";
import { TOOL_BUTTONS, type ToolButtonDef } from "./tool-config";

export const emptyShortcuts: Shortcuts = {};
export type Shortcuts = Readonly<Record<string, string>>;
type Mode = ToolButtonDef["mode"];

const insertCommands: Partial<Record<Mode, AppMenuCommandId>> = {
  addNode: ID.INSERT_NODE, addShape: ID.INSERT_SHAPE, addMatrix: ID.INSERT_MATRIX,
  addLine: ID.INSERT_LINE, addArrow: ID.INSERT_ARROW, addBezier: ID.INSERT_BEZIER,
  addPath: ID.INSERT_PATH, addFreehand: ID.INSERT_FREEHAND, addGrid: ID.INSERT_GRID,
  addRect: ID.INSERT_RECT, addEllipse: ID.INSERT_ELLIPSE, addCircle: ID.INSERT_CIRCLE
};

export const toolBindings = TOOL_BUTTONS.map(tool => ({
  id: tool.mode, label: tool.label, key: tool.shortcut?.toUpperCase() ?? ""
}));

export const commandBindings: readonly { id: AppMenuCommandId; label: string; key: string; canvas?: boolean }[] = [
  { id: ID.NEW_DOCUMENT, label: "New", key: "CmdOrCtrl+N" },
  { id: ID.OPEN_DOCUMENT, label: "Open...", key: "CmdOrCtrl+O" },
  { id: ID.SAVE_DOCUMENT, label: "Save", key: "CmdOrCtrl+S" },
  { id: ID.SAVE_DOCUMENT_AS, label: "Save As...", key: "" },
  { id: ID.CLOSE_DOCUMENT, label: "Close Tab", key: "CmdOrCtrl+W" },
  { id: ID.FORMAT_TIKZ, label: "Format TikZ Code", key: "CmdOrCtrl+Shift+F" },
  { id: ID.SHOW_COMPILED_PICTURE, label: "Show Compiled Picture...", key: "" },
  { id: ID.FIT_TO_CONTENT, label: "Fit to Content", key: "CmdOrCtrl+0" },
  { id: ID.TOGGLE_GRID, label: "Show Grid", key: "" },
  { id: ID.TOGGLE_SNAP_GRID, label: "Snap to Grid", key: "" },
  { id: ID.DUPLICATE, label: "Duplicate", key: "CmdOrCtrl+D", canvas: true },
  { id: ID.GROUP, label: "Group", key: "CmdOrCtrl+G", canvas: true },
  { id: ID.UNGROUP, label: "Ungroup", key: "CmdOrCtrl+Shift+G", canvas: true }
];

export const toolKeys = Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
// Keep clipboard, undo, system, editor and other fixed app shortcuts out of the picker.
export const commandKeys = [
  ...Array.from("BDGJKNOPSUW0", key => "CmdOrCtrl+" + key),
  ...Array.from("BCFGIJKLMOPSUY", key => "CmdOrCtrl+Shift+" + key)
];

export function readShortcuts(value: unknown): Shortcuts {
  if (!value || typeof value !== "object") return {};
  const result: Record<string, string> = {};
  for (const [bindings, keys] of [[toolBindings, toolKeys], [commandBindings, commandKeys]] as const) {
    const used = new Set<string>();
    for (const { id, key } of bindings) {
      const candidate: unknown = Object.hasOwn(value, id) ? Reflect.get(value, id) : undefined;
      const effective = typeof candidate === "string" && (!candidate || keys.includes(candidate)) ? candidate : key;
      // An ambiguous stored mapping must never silently shadow a different action.
      if (effective && used.has(effective)) return {};
      if (effective) used.add(effective);
      if (effective !== key) result[id] = effective;
    }
  }
  return result;
}

export function toolTitle(tool: ToolButtonDef, title: string, shortcuts: Shortcuts): string {
  const key = shortcuts[tool.mode];
  if (key === undefined) return title;
  return title.replace(/ \([A-Z]\)$/u, "") + (key ? " (" + key + ")" : "");
}

// Only intercept a changed binding. Null releases the previous key, undefined
// leaves the existing platform-specific keyboard handling untouched.
export function changedCommand(event: KeyboardEvent, shortcuts: Shortcuts) {
  if (event.altKey || !(event.metaKey || event.ctrlKey) || !/^[a-z0]$/iu.test(event.key)) return;
  const key = "CmdOrCtrl+" + (event.shiftKey ? "Shift+" : "") + event.key.toUpperCase();
  const match = commandBindings.find(binding => shortcuts[binding.id] === key);
  if (match) return match;
  return commandBindings.some(binding => binding.key === key && shortcuts[binding.id] !== undefined) ? null : undefined;
}

const menuKeys = new Map<AppMenuCommandId, string>();
for (const { id } of toolBindings) {
  const command = insertCommands[id];
  if (command) menuKeys.set(command, id);
}
for (const { id } of commandBindings) menuKeys.set(id, id);

export function withShortcuts(definition: AppMenuDefinition, shortcuts: Shortcuts): AppMenuDefinition {
  if (!Object.keys(shortcuts).length) return definition;
  function apply(item: AppMenuItem): AppMenuItem {
    if (item.kind === "submenu") return { ...item, items: item.items.map(apply) };
    if (item.kind !== "command") return item;
    const id = menuKeys.get(item.commandId);
    if (!id || shortcuts[id] === undefined) return item;
    const copy = { ...item };
    if (shortcuts[id]) copy.accelerator = shortcuts[id];
    else delete copy.accelerator;
    return copy;
  }
  return definition.map(section => ({ ...section, items: section.items.map(apply) }));
}
