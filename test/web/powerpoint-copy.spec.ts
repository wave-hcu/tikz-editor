/** @vitest-environment jsdom */
import { afterEach, expect, it, vi } from "vitest";
import { renderTikzToSvgAsync } from "../../packages/core/src/render/index";
import { getActiveEditorPlatform, setActiveEditorPlatform } from "../../packages/app/src/platform/current";
import { useSettingsStore } from "../../packages/app/src/settings/useSettingsStore";
import { copyFigureForPowerPoint } from "../../packages/app/src/ui/powerpoint-copy";
import { dismissUiNotification, getUiNotificationSnapshot } from "../../packages/app/src/ui/ui-notifications";

const settings = useSettingsStore.getState().settings;
const platform = getActiveEditorPlatform();
const source = String.raw`\begin{tikzpicture}
  \draw[blue] (0,0) rectangle (3,1);
  \node at (1.5,0.5) {測定結果};
  \node at (1.5,1.5) {$x$};
\end{tikzpicture}`;

afterEach(() => {
  useSettingsStore.setState({ settings });
  setActiveEditorPlatform(platform);
  dismissUiNotification();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("offers only a sized SVG image to the native clipboard, with vector glyph references", async () => {
  const { svg } = await renderTikzToSvgAsync(source);
  useSettingsStore.setState({ settings: { ...settings, general: { ...settings.general, japaneseFont: "gothic" } } });
  const writeBundle = vi.fn(async (_payload: { svgText?: string | null }) => {});
  setActiveEditorPlatform({ ...platform, clipboard: { writeBundle } });
  expect(await copyFigureForPowerPoint(svg)).toBe(true);
  expect(writeBundle).toHaveBeenCalledTimes(1);
  const payload = writeBundle.mock.calls[0][0];
  expect(Object.keys(payload)).toEqual(["svgText"]);
  const doc = new DOMParser().parseFromString(payload.svgText!, "image/svg+xml");
  expect(doc.documentElement.localName).toBe("svg");
  expect(doc.documentElement.getAttribute("width")).toBe(svg.viewBox.width + "pt");
  expect(doc.documentElement.getAttribute("height")).toBe(svg.viewBox.height + "pt");
  expect(doc.querySelector("path")).not.toBeNull();
  expect(doc.documentElement.textContent).toContain("測定結果");
  expect(doc.querySelector('text[data-tex-japanese="true"]')?.getAttribute("font-family")).toContain("Harano Aji Gothic");
  const use = doc.querySelector("use[href]")!;
  expect(use.getAttribute("xlink:href")).toBe(use.getAttribute("href"));
  expect(doc.querySelector("image")).toBeNull();
  expect(getUiNotificationSnapshot()?.kind).toBe("status");
});

it("starts the browser image write during the gesture and does not offer plain text", async () => {
  const { svg } = await renderTikzToSvgAsync(source);
  class Item {
    constructor(readonly data: Record<string, Promise<Blob>>) {}
  }
  const write = vi.fn(async ([item]: Item[]) => {
    expect(Object.keys(item.data)).toEqual(["image/svg+xml"]);
    const blob = await item.data["image/svg+xml"];
    expect(blob.type).toBe("image/svg+xml");
    expect(blob.size).toBeGreaterThan(0);
  });
  vi.stubGlobal("ClipboardItem", Item);
  vi.stubGlobal("navigator", { clipboard: { write } });
  const result = copyFigureForPowerPoint(svg);
  expect(write).toHaveBeenCalledTimes(1);
  expect(await result).toBe(true);
});

it("reports a missing image clipboard without falling back to a text copy", async () => {
  const { svg } = await renderTikzToSvgAsync(source);
  const writeText = vi.fn();
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  vi.stubGlobal("ClipboardItem", undefined);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  expect(await copyFigureForPowerPoint(svg)).toBe(false);
  expect(writeText).not.toHaveBeenCalled();
  expect(getUiNotificationSnapshot()).toMatchObject({ kind: "error", message: expect.stringContaining("Export an SVG") });
});
