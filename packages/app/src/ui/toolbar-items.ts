import { NODE_SHAPE_OPTIONS } from "@tikz-editor/core/edit/inspector";
import { ChartIcon, TOOL_BUTTONS, type ToolButtonDef } from "./tool-config";

type ToolbarItem = { id: string; label: string } & (
  | { kind: "tool"; tool: ToolButtonDef }
  | { kind: "separator" }
  | { kind: "chart"; icon: typeof ChartIcon }
  | { kind: "shape"; shape: (typeof NODE_SHAPE_OPTIONS)[number]["value"] }
);

const defaultTools: ToolbarItem[] = TOOL_BUTTONS.flatMap<ToolbarItem>(tool => {
  const item: ToolbarItem = { id: tool.mode, label: tool.label, kind: "tool", tool };
  return tool.mode === "addMatrix"
    ? [item, { id: "insertChart", label: "Chart", kind: "chart", icon: ChartIcon }]
    : [item];
});

// A shape node and a rectangle/circle path produce different TikZ commands.
export const TOOLBAR_ITEMS: ToolbarItem[] = [
  ...defaultTools,
  ...NODE_SHAPE_OPTIONS.map(({ value, label }) => ({
    id: "shape:" + value,
    label: ["rectangle", "ellipse", "circle"].includes(value) ? label + " node" : label,
    kind: "shape" as const,
    shape: value,
  })),
];

const byId = new Map(TOOLBAR_ITEMS.map(item => [item.id, item]));

function separator(id: string): ToolbarItem {
  return { kind: "separator", id, label: "Separator" };
}

export function nextSeparator(items: readonly ToolbarItem[]): ToolbarItem {
  const used = new Set(items.map(item => item.id));
  let index = 0;
  while (used.has("separator:" + index)) index++;
  return separator("separator:" + index);
}

// Older layouts stored only tools. Reproduce their original visual boundaries once.
function withDefaultSeparators(tools: ToolbarItem[]): ToolbarItem[] {
  let index = 0;
  return tools.flatMap((item, position) =>
    position > 0 && item.kind === "tool" && item.tool.separatorBefore
      ? [separator("separator:" + index++), item] : [item]);
}

export const DEFAULT_TOOLBAR = withDefaultSeparators(defaultTools);

export function toolbarItems(ids?: readonly string[] | null, version?: 2): ToolbarItem[] {
  if (!ids) return DEFAULT_TOOLBAR;
  const items = Array.from(new Set(ids), id =>
    /^separator:[0-9]+$/u.test(id) ? separator(id) : byId.get(id)).filter(item => item !== undefined);
  if (!items.some(item => item.kind !== "separator")) return DEFAULT_TOOLBAR;
  // Version 2 also represents a deliberate choice to remove every separator.
  return version === 2 || items.some(item => item.kind === "separator") ? items : withDefaultSeparators(items);
}

export function moveToolbarItem(items: ToolbarItem[], from: number, to: number): ToolbarItem[] {
  const item = items[from];
  if (!item || !items[to] || from === to) return items;
  const next = items.slice();
  next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export type { ToolbarItem };
