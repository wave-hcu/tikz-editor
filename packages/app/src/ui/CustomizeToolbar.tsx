import { useTranslate } from "../i18n/useLocale";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { RiAddLine, RiArrowDownSLine, RiArrowUpSLine, RiDraggable, RiSubtractLine } from "@remixicon/react";
import { useSettingsStore } from "../settings/useSettingsStore";
import { Modal } from "./Modal";
import { GENERATED_NODE_SHAPE_PREVIEWS } from "./generated-node-shape-previews";
import { DEFAULT_TOOLBAR, moveToolbarItem, nextSeparator, TOOLBAR_ITEMS, type ToolbarItem } from "./toolbar-items";
import css from "./CustomizeToolbar.module.css";

export function ToolbarItemIcon({ item }: { item: ToolbarItem }) {
  if (item.kind === "separator") return <span className={css.divider} aria-hidden="true" />;
  if (item.kind === "shape") {
    const svg = GENERATED_NODE_SHAPE_PREVIEWS[item.shape];
    return <span className={css.shape} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg ?? "" }} />;
  }
  const Icon = item.kind === "tool" ? item.tool.icon : item.icon;
  return <Icon size={18} />;
}

export function CustomizeToolbar({ items, onClose }: { items: ToolbarItem[]; onClose: () => void }) {
  const t = useTranslate();
  const titleId = useId();
  const [draft, setDraft] = useState(items);
  const [dragging, setDragging] = useState<ToolbarItem | null>(null);
  const [target, setTarget] = useState<ToolbarItem | null>(null);
  const update = useSettingsStore(state => state.updateGeneralSettings);
  const available = [nextSeparator(draft), ...TOOLBAR_ITEMS.filter(item => !draft.includes(item))];
  const toolCount = draft.filter(item => item.kind !== "separator").length;

  const list = useRef<HTMLDivElement>(null);
  const previousLength = useRef(draft.length);
  useLayoutEffect(() => {
    if (list.current && draft.length > previousLength.current) list.current.scrollTop = list.current.scrollHeight;
    previousLength.current = draft.length;
  }, [draft.length]);

  function save() {
    const isDefault = draft.length === DEFAULT_TOOLBAR.length && draft.every((item, i) => item.id === DEFAULT_TOOLBAR[i]?.id);
    update({ toolbarVersion: 2, toolbar: isDefault ? null : draft.map(item => item.id) });
    onClose();
  }

  return (
    <Modal size="lg" labelledBy={titleId} onClose={onClose}>
      <Modal.Header title={t("Customize Toolbar")} titleId={titleId} />
      <Modal.Body>
        <div className={css.columns}>
          <section>
            <h3>{t("On toolbar")}</h3>
            <div ref={list} className={css.list}>
              {draft.map((item, index) => (
                <div key={item.id} className={css.row} draggable
                  data-drop={target === item ? (dragging && draft.indexOf(dragging) < index ? "after" : "before") : undefined}
                  onDragStart={event => {
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", item.id);
                    setDragging(item);
                  }}
                  onDragOver={event => {
                    if (!dragging) return;
                    event.preventDefault();
                    setTarget(dragging === item ? null : item);
                  }}
                  onDrop={event => {
                    if (!dragging) return;
                    event.preventDefault();
                    event.stopPropagation();
                    setDraft(moveToolbarItem(draft, draft.indexOf(dragging), index));
                    setTarget(null);
                    setDragging(null);
                  }}
                  onDragEnd={() => { setTarget(null); setDragging(null); }}
                >
                  <RiDraggable size={15} aria-hidden />
                  <ToolbarItemIcon item={item} />
                  <span>{t(item.label)}</span>
                  <button type="button" aria-label={t("Move {tool} up", { tool: t(item.label) })} disabled={index === 0}
                    onClick={() => { setDraft(moveToolbarItem(draft, index, index - 1)); }}>
                    <RiArrowUpSLine size={16} />
                  </button>
                  <button type="button" aria-label={t("Move {tool} down", { tool: t(item.label) })} disabled={index === draft.length - 1}
                    onClick={() => { setDraft(moveToolbarItem(draft, index, index + 1)); }}>
                    <RiArrowDownSLine size={16} />
                  </button>
                  <button type="button" aria-label={t("Hide {tool}", { tool: t(item.label) })} disabled={item.kind !== "separator" && toolCount === 1}
                    onClick={() => { setDraft(draft.filter(entry => entry !== item)); }}>
                    <RiSubtractLine size={16} />
                  </button>
                </div>
              ))}
            </div>
          </section>
          <section>
            <h3>{t("Available")}</h3>
            <div className={css.list}>
              {available.map(item => (
                <button key={item.id} type="button" className={css.add} aria-label={t("Add {tool}", { tool: t(item.label) })}
                  onClick={() => { setDraft([...draft, item]); }}>
                  <ToolbarItemIcon item={item} />
                  <span>{t(item.label)}</span>
                  <RiAddLine size={16} />
                </button>
              ))}
            </div>
          </section>
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Modal.SecondaryButton onClick={() => { setDraft(DEFAULT_TOOLBAR); }}>{t("Restore Defaults")}</Modal.SecondaryButton>
        <div className={css.spacer} />
        <Modal.SecondaryButton onClick={onClose}>{t("Cancel")}</Modal.SecondaryButton>
        <Modal.PrimaryButton onClick={save}>{t("Save")}</Modal.PrimaryButton>
      </Modal.Footer>
    </Modal>
  );
}
