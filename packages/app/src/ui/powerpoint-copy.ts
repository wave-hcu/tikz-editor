import type { EmitSvgResult } from "@tikz-editor/core/svg/index";
import { getActiveEditorPlatform } from "../platform/current";
import { publishUiError, publishUiStatus } from "./ui-notifications";

const SVG = "image/svg+xml";
const XLINK = "http://www.w3.org/1999/xlink";

async function officeSvg(figure: EmitSvgResult): Promise<string> {
  const { serializeSvgForExport } = await import("./export-commands");
  const doc = new DOMParser().parseFromString(await serializeSvgForExport(figure), SVG);
  const root = doc.documentElement;
  if (root.localName !== "svg" || root.namespaceURI !== "http://www.w3.org/2000/svg") {
    throw new Error("Invalid SVG document");
  }
  // The preview only needs a viewBox. Give Office an intrinsic size as well.
  for (const axis of ["width", "height"] as const) {
    const value = figure.viewBox[axis];
    if (!Number.isFinite(value) || value <= 0) throw new Error("Invalid SVG dimensions");
    root.setAttribute(axis, value + "pt");
  }
  // Also provide SVG 1.1 references for consumers that ignore SVG 2 href.
  const references = root.querySelectorAll("use[href], image[href]");
  if (references.length) root.setAttributeNS("http://www.w3.org/2000/xmlns/", "xmlns:xlink", XLINK);
  for (const element of Array.from(references)) {
    const href = element.getAttribute("href");
    if (href) element.setAttributeNS(XLINK, "xlink:href", href);
  }
  return new XMLSerializer().serializeToString(root);
}

export async function copyFigureForPowerPoint(figure: EmitSvgResult): Promise<boolean> {
  try {
    const writeBundle = getActiveEditorPlatform().clipboard?.writeBundle;
    if (writeBundle) {
      // Only offer the vector representation. No text or PNG for Office to prefer.
      await writeBundle({ svgText: await officeSvg(figure) });
    } else {
      const host: Partial<Navigator> = typeof navigator === "undefined" ? {} : navigator;
      const clipboard: Partial<Clipboard> | undefined = host.clipboard;
      if (typeof ClipboardItem === "undefined" || !clipboard?.write ||
          (typeof ClipboardItem.supports === "function" && !ClipboardItem.supports(SVG))) {
        throw new Error("SVG clipboard unavailable");
      }
      // Start write() during the menu gesture, before loading the exporter.
      const data = officeSvg(figure).then(text => new Blob([text], { type: SVG }));
      await Promise.all([data, clipboard.write([new ClipboardItem({ [SVG]: data })])]);
    }
    publishUiStatus("Figure copied as SVG. Paste it into PowerPoint.");
    return true;
  } catch (error) {
    console.warn("[tikz-editor] Vector clipboard write failed.", error);
    publishUiError("Could not copy the SVG image. Export an SVG file and insert it as a picture in PowerPoint.");
    return false;
  }
}
