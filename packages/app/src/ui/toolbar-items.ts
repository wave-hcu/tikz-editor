import { NODE_SHAPE_OPTIONS } from "@tikz-editor/core/edit/inspector";
import { ChartIcon, TOOL_BUTTONS, type ToolButtonDef } from "./tool-config";

type ToolbarItem = { id: string; label: string } & (
  | { kind: "tool"; tool: ToolButtonDef }
  | { kind: "chart"; icon: typeof ChartIcon }
  | { kind: "shape"; shape: (typeof NODE_SHAPE_OPTIONS)[number]["value"] }
);

export const DEFAULT_TOOLBAR: ToolbarItem[] = TOOL_BUTTONS.flatMap<ToolbarItem>(tool => {
  const item: ToolbarItem = { id: tool.mode, label: tool.label, kind: "tool", tool };
  return tool.mode === "addMatrix"
    ? [item, { id: "insertChart", label: "Chart", kind: "chart", icon: ChartIcon }]
    : [item];
});

// A shape node and a rectangle/circle path produce different TikZ commands.
export const TOOLBAR_ITEMS: ToolbarItem[] = [
  ...DEFAULT_TOOLBAR,
  ...NODE_SHAPE_OPTIONS.map(({ value, label }) => ({
    id: "shape:" + value,
    label: ["rectangle", "ellipse", "circle"].includes(value) ? label + " node" : label,
    kind: "shape" as const,
    shape: value,
  })),
];

const byId = new Map(TOOLBAR_ITEMS.map(item => [item.id, item]));

export function toolbarItems(ids?: readonly string[] | null): ToolbarItem[] {
  if (!ids) return DEFAULT_TOOLBAR;
  const items = Array.from(new Set(ids), id => byId.get(id)).filter(item => item !== undefined);
  return items.length ? items : DEFAULT_TOOLBAR;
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
