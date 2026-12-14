import { ShortcutSettings } from "./ShortcutSettings";
import { useTranslate } from "../i18n/useLocale";
import { useEffect, useState } from "react";
import { getActiveEditorPlatform } from "../platform/current";
import { useSettingsStore } from "../settings/useSettingsStore";
import {
  CANVAS_HANDLE_SIZE_OPTIONS, CANVAS_ZOOM_SPEED_MIN, CANVAS_ZOOM_SPEED_MAX, CANVAS_ZOOM_SPEED_STEP,
  EDITOR_FONT_SIZE_OPTIONS, UI_FONT_SIZE_OPTIONS, MIN_FORMATTER_MAX_LINE_LENGTH, MAX_FORMATTER_MAX_LINE_LENGTH,
} from "../settings/types";
import { Modal } from "./Modal";
import { Acknowledgements } from "../acknowledgements/Acknowledgements";
import css from "./SettingsModal.module.css";
import { rangeFillStyle } from "./range-fill";

type CategoryId = "general" | "editor" | "canvas" | "shortcuts" | "acknowledgements";

// Icons for the macOS toolbar tabs and the Windows navigation list.
const CATEGORIES: { id: CategoryId; label: string; icon: string }[] = [
  { id: "general", label: "General", icon: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" },
  { id: "editor", label: "Code Editor", icon: "M9 4c-2 0-3 1-3 3v2c0 1.5-1 3-2.5 3C5 12 6 13.5 6 15v2c0 2 1 3 3 3M15 4c2 0 3 1 3 3v2c0 1.5 1 3 2.5 3-1.5 0-2.5 1.5-2.5 3v2c0 2-1 3-3 3" },
  { id: "canvas", label: "Canvas", icon: "M5.5 3.5h13a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2zM3.5 9.5h17M3.5 14.5h17M9.5 3.5v17M14.5 3.5v17" },
  { id: "shortcuts", label: "Shortcuts", icon: "M2 5h20v14H2zM5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M8 15h8" },
  { id: "acknowledgements", label: "Thanks", icon: "M12 20.5s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 8a4.3 4.3 0 0 1 7.5 2.5c0 5.4-7.5 10-7.5 10z" }
];

let rememberedCategory: CategoryId = "general";

type SettingsModalProps = {
  onClose: () => void;
};

export function SettingsModal({ onClose }: SettingsModalProps) {
  const t = useTranslate();
  const [activeCategory, setActiveCategory] = useState<CategoryId>(rememberedCategory);
  const [formatterMaxLineLengthInput, setFormatterMaxLineLengthInput] = useState<string | null>(null);
  const automaticUpdates = useAutomaticUpdateChecksSetting();

  const selectCategory = (id: CategoryId) => {
    rememberedCategory = id;
    setActiveCategory(id);
  };
  const settings = useSettingsStore((s) => s.settings);
  const updateGeneralSettings = useSettingsStore((s) => s.updateGeneralSettings);
  const updateEditorSettings = useSettingsStore((s) => s.updateEditorSettings);
  const updateCanvasSettings = useSettingsStore((s) => s.updateCanvasSettings);
  const updateColorPickerSettings = useSettingsStore((s) => s.updateColorPickerSettings);
  const resetGeneralSettings = useSettingsStore((s) => s.resetGeneralSettings);
  const resetEditorSettings = useSettingsStore((s) => s.resetEditorSettings);
  const resetCanvasSettings = useSettingsStore((s) => s.resetCanvasSettings);
  const formatterMaxLineLengthValue = formatterMaxLineLengthInput ?? String(settings.editor.formatterMaxLineLength);

  const commitFormatterMaxLineLength = () => {
    const parsed = Number(formatterMaxLineLengthValue);
    const clamped = Number.isFinite(parsed)
      ? Math.max(MIN_FORMATTER_MAX_LINE_LENGTH, Math.min(MAX_FORMATTER_MAX_LINE_LENGTH, Math.round(parsed)))
      : settings.editor.formatterMaxLineLength;

    updateEditorSettings({ formatterMaxLineLength: clamped });
    setFormatterMaxLineLengthInput(null);
  };

  const resetActiveCategoryToDefaults = () => {
    if (activeCategory === "general") {
      resetGeneralSettings();
      void automaticUpdates.reset();
      return;
    }
    if (activeCategory === "editor") {
      resetEditorSettings();
      setFormatterMaxLineLengthInput(null);
      return;
    }
    if (activeCategory === "canvas") resetCanvasSettings();
  };

  return (
    <Modal
      onClose={onClose}
      size="lg"
      labelledBy="settings-title"
      dataTestId="settings-modal"
      className={css.dialog ?? ""}
    >
      <Modal.Header
        title={t("Settings")}
        titleId="settings-title"
        showCloseButton
        onClose={onClose}
        closeAriaLabel={t("Close settings")}
      />

      <Modal.Body padding="none" scroll={false}>
        <div className={css.bodyLayout}>
          <nav className={css.sidebar}>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={[css.navItem, activeCategory === cat.id ? css.navItemActive : ""].filter(Boolean).join(" ")}
                onClick={() => { selectCategory(cat.id); }}
                data-testid={`settings-category-${cat.id}`}
                aria-current={activeCategory === cat.id ? "page" : undefined}
              >
                <svg className={css.navIcon} viewBox="0 0 24 24" aria-hidden="true"><path d={cat.icon} /></svg>
                <span>{t(cat.label)}</span>
              </button>
            ))}
          </nav>

          <div className={css.content}>
            {activeCategory === "shortcuts" && <ShortcutSettings />}
            {activeCategory === "general" && (
              <div className={css.panel}>
                <div className={css.panelTitle}>{t("General")}</div>
                <div className={css.settingsGroup}>
                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-language">{t("Language")}</label>
                    <select id="setting-language" className={css.select} value={settings.general.language}
                      onChange={(event) => {
                        const language = event.target.value;
                        if (language === "system" || language === "en" || language === "ja") updateGeneralSettings({ language });
                      }}
                    >
                      <option value="system">{t("System (default)")}</option>
                      <option value="ja" lang="ja">日本語</option>
                      <option value="en" lang="en">English</option>
                    </select>
                  </div>

                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-japanese-font">
                      {t("Japanese font")}
                      <span className={css.settingDesc}>{t("Applies to Japanese labels on the canvas and in generated LaTeX. Auto follows the text style.")}</span>
                    </label>
                    <select id="setting-japanese-font" className={css.select} value={settings.general.japaneseFont}
                      onChange={event => {
                        const japaneseFont = event.target.value;
                        if (japaneseFont === "auto" || japaneseFont === "mincho" || japaneseFont === "gothic") updateGeneralSettings({ japaneseFont });
                      }}>
                      <option value="auto">{t("Automatic (default)")}</option>
                      <option value="mincho">{t("Mincho (serif)")}</option>
                      <option value="gothic">{t("Gothic (sans serif)")}</option>
                    </select>
                  </div>

                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-ui-font-size">
                      {t("UI Font Size")}
                      <span className={css.settingDesc}>{t("Adjusts app chrome text size.")}</span>
                    </label>
                    <select
                      id="setting-ui-font-size"
                      className={css.select}
                      value={settings.general.uiFontSizePx}
                      onChange={(e) => { updateGeneralSettings({ uiFontSizePx: Number(e.target.value) }); }}
                    >
                      {UI_FONT_SIZE_OPTIONS.map((size) => (
                        <option key={size} value={size}>{size}px</option>
                      ))}
                    </select>
                  </div>

                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-color-scheme">
                      {t("Color Scheme")}
                      <span className={css.settingDesc}>{t("Controls light/dark mode for the app UI.")}</span>
                    </label>
                    <select
                      id="setting-color-scheme"
                      className={css.select}
                      value={settings.general.colorScheme}
                      onChange={(e) => { const colorScheme = e.target.value; if (colorScheme === "system" || colorScheme === "light" || colorScheme === "dark") updateGeneralSettings({ colorScheme }); }}
                    >
                      <option value="system">{t("System (default)")}</option>
                      <option value="light">{t("Light")}</option>
                      <option value="dark">{t("Dark")}</option>
                    </select>
                  </div>

                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-canvas-invert">
                      {t("Invert Canvas in Dark Mode")}
                      <span className={css.settingDesc}>
                        {t("Applies brightness inversion to the diagram in dark mode, keeping hue intact.")}
                      </span>
                    </label>
                    <input
                      id="setting-canvas-invert"
                      type="checkbox"
                      className={css.checkbox}
                      checked={settings.general.canvasInvert}
                      onChange={(e) => { updateGeneralSettings({ canvasInvert: e.target.checked }); }}
                    />
                  </div>

                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-color-picker-accuracy">
                      {t("Color Picker Precision")}
                      <span className={css.settingDesc}>
                        {t("Approximate uses faster integer mixes. Exact enables higher-precision white-tail mixes.")}
                      </span>
                    </label>
                    <select
                      id="setting-color-picker-accuracy"
                      className={css.select}
                      value={settings.colorPicker.accuracy}
                      onChange={(e) => { const accuracy = e.target.value; if (accuracy === "approximate" || accuracy === "exact") updateColorPickerSettings({ accuracy }); }}
                    >
                      <option value="approximate">{t("Approximate (default)")}</option>
                      <option value="exact">{t("Exact")}</option>
                    </select>
                  </div>
                  <AutomaticUpdateChecksSetting preference={automaticUpdates} />
                </div>
                <div className={css.resetRow}>
                  <button
                    type="button"
                    className={css.resetButton}
                    data-testid="settings-reset-general"
                    disabled={automaticUpdates.busy || (automaticUpdates.available && automaticUpdates.enabled === null)}
                    onClick={resetActiveCategoryToDefaults}
                  >
                    {t("Reset to Defaults")}
                  </button>
                </div>
              </div>
            )}

            {activeCategory === "editor" && (
              <div className={css.panel}>
                <div className={css.panelTitle}>{t("Code Editor")}</div>
                <div className={css.settingsGroup}>
                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-word-wrap">
                      {t("Word Wrap")}
                      <span className={css.settingDesc}>{t("Wrap long lines in the source editor.")}</span>
                    </label>
                    <input
                      id="setting-word-wrap"
                      type="checkbox"
                      className={css.checkbox}
                      checked={settings.editor.wordWrap}
                      onChange={(e) => { updateEditorSettings({ wordWrap: e.target.checked }); }}
                    />
                  </div>

                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-line-numbers">
                      {t("Line Numbers")}
                      <span className={css.settingDesc}>{t("Show line numbers in the source editor.")}</span>
                    </label>
                    <input
                      id="setting-line-numbers"
                      type="checkbox"
                      className={css.checkbox}
                      checked={settings.editor.lineNumbers}
                      onChange={(e) => { updateEditorSettings({ lineNumbers: e.target.checked }); }}
                    />
                  </div>

                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-font-size">
                      {t("Font Size")}
                      <span className={css.settingDesc}>{t("Source editor font size.")}</span>
                    </label>
                    <select
                      id="setting-font-size"
                      className={css.select}
                      value={settings.editor.fontSize}
                      onChange={(e) => { updateEditorSettings({ fontSize: Number(e.target.value) }); }}
                    >
                      {EDITOR_FONT_SIZE_OPTIONS.map((size) => (
                        <option key={size} value={size}>{size}px</option>
                      ))}
                    </select>
                  </div>

                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-indent-size">
                      {t("Indent Size")}
                      <span className={css.settingDesc}>{t("Spaces inserted by Tab and formatting.")}</span>
                    </label>
                    <select
                      id="setting-indent-size"
                      className={css.select}
                      value={settings.editor.indentSize}
                      onChange={(e) => { const indentSize = Number(e.target.value); if (indentSize === 2 || indentSize === 4) updateEditorSettings({ indentSize }); }}
                    >
                      <option value={2}>{t("2 spaces")}</option>
                      <option value={4}>{t("4 spaces")}</option>
                    </select>
                  </div>
                </div>

                <div className={css.panelTitle}>{t("Formatter")}</div>
                <div className={css.settingsGroup}>
                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-formatter-reflow-long-options">
                      {t("Reflow Long Option Lists")}
                      <span className={css.settingDesc}>{t("Split long option lists into one entry per line while formatting.")}</span>
                    </label>
                    <input
                      id="setting-formatter-reflow-long-options"
                      type="checkbox"
                      className={css.checkbox}
                      checked={settings.editor.formatterReflowLongOptions}
                      onChange={(e) => { updateEditorSettings({ formatterReflowLongOptions: e.target.checked }); }}
                    />
                  </div>

                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-formatter-max-line-length">
                      {t("Max Line Length")}
                      <span className={css.settingDesc}>{t("Longer option lists are reflowed when this limit is exceeded.")}</span>
                    </label>
                    <input
                      id="setting-formatter-max-line-length"
                      type="number"
                      className={css.numberInput}
                      min={MIN_FORMATTER_MAX_LINE_LENGTH}
                      max={MAX_FORMATTER_MAX_LINE_LENGTH}
                      value={formatterMaxLineLengthValue}
                      onChange={(e) => { setFormatterMaxLineLengthInput(e.target.value); }}
                      onBlur={commitFormatterMaxLineLength}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          commitFormatterMaxLineLength();
                        }
                      }}
                    />
                  </div>
                </div>
                <div className={css.resetRow}>
                  <button
                    type="button"
                    className={css.resetButton}
                    data-testid="settings-reset-editor"
                    onClick={resetActiveCategoryToDefaults}
                  >
                    {t("Reset to Defaults")}
                  </button>
                </div>
              </div>
            )}

            {activeCategory === "canvas" && (
              <div className={css.panel}>
                <div className={css.panelTitle}>{t("Canvas")}</div>
                <div className={css.settingsGroup}>
                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-grid-size">
                      {t("Grid Size")}
                      <span className={css.settingDesc}>{t("Controls how fine or coarse the snap grid is.")}</span>
                    </label>
                    <select
                      id="setting-grid-size"
                      className={css.select}
                      value={settings.canvas.gridSize}
                      onChange={(e) => { const gridSize = e.target.value; if (gridSize === "fine" || gridSize === "standard" || gridSize === "coarse") updateCanvasSettings({ gridSize }); }}
                    >
                      <option value="fine">{t("Fine")}</option>
                      <option value="standard">{t("Standard")}</option>
                      <option value="coarse">{t("Coarse")}</option>
                    </select>
                  </div>

                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-handle-size">
                      {t("Edit Handle Size")}
                      <span className={css.settingDesc}>{t("Controls the size of draggable edit handles.")}</span>
                    </label>
                    <select
                      id="setting-handle-size"
                      className={css.select}
                      value={settings.canvas.handleSizePx}
                      onChange={(e) => { updateCanvasSettings({ handleSizePx: Number(e.target.value) }); }}
                    >
                      {CANVAS_HANDLE_SIZE_OPTIONS.map((size, index) => (
                        <option key={size} value={size}>{[t("Small"), t("Medium"), t("Large")][index]}</option>
                      ))}
                    </select>
                  </div>

                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-center-resize">
                      {t("Resize from Center")}
                      <span className={css.settingDesc}>
                        {t("Applies to editable shapes and groups. With Ctrl selected, Alt or ⌘ bypasses snapping.")}
                      </span>
                    </label>
                    <select
                      id="setting-center-resize"
                      className={css.select}
                      value={settings.canvas.centerResize}
                      onChange={(e) => {
                        const centerResize = e.target.value;
                        if (centerResize === "standard" || centerResize === "ctrl" || centerResize === "alt" || centerResize === "always") {
                          updateCanvasSettings({ centerResize });
                        }
                      }}
                    >
                      <option value="standard">{t("Standard")}</option>
                      <option value="ctrl">Ctrl</option>
                      <option value="alt">Alt / Option</option>
                      <option value="always">{t("Always")}</option>
                    </select>
                  </div>

                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-text-edit-placement">
                      {t("Text Editing Surface")}
                      <span className={css.settingDesc}>
                        {t("Where canvas text editing shows the source. Long buffers always use the docked bar.")}
                      </span>
                    </label>
                    <select
                      id="setting-text-edit-placement"
                      className={css.select}
                      value={settings.canvas.textEditPlacement}
                      onChange={(e) => {
                        const textEditPlacement = e.target.value;
                        if (textEditPlacement === "popup" || textEditPlacement === "bar") updateCanvasSettings({ textEditPlacement });
                      }}
                    >
                      <option value="popup">{t("Floating popup")}</option>
                      <option value="bar">{t("Docked bar")}</option>
                    </select>
                  </div>

                  <div className={css.settingRow}>
                    <label className={css.settingLabel} htmlFor="setting-zoom-speed">
                      {t("Zoom Speed")}
                      <span className={css.settingDesc}>
                        {t("Slow ↔ Fast")} ({settings.canvas.zoomSpeed.toFixed(4)})
                      </span>
                    </label>
                    <input
                      id="setting-zoom-speed"
                      className={css.range}
                      type="range"
                      style={rangeFillStyle(settings.canvas.zoomSpeed, CANVAS_ZOOM_SPEED_MIN, CANVAS_ZOOM_SPEED_MAX)}
                      min={CANVAS_ZOOM_SPEED_MIN}
                      max={CANVAS_ZOOM_SPEED_MAX}
                      step={CANVAS_ZOOM_SPEED_STEP}
                      list="zoom-speed-ticks"
                      value={settings.canvas.zoomSpeed}
                      onChange={(e) => { updateCanvasSettings({ zoomSpeed: Number(e.target.value) }); }}
                    />
                    <datalist id="zoom-speed-ticks">
                      <option value={0.0045} />
                    </datalist>
                  </div>
                </div>

                <div className={css.resetRow}>
                  <button
                    type="button"
                    className={css.resetButton}
                    data-testid="settings-reset-canvas"
                    onClick={resetActiveCategoryToDefaults}
                  >
                    {t("Reset to Defaults")}
                  </button>
                </div>
              </div>
            )}

            {activeCategory === "acknowledgements" && (
              <div className={css.panel}>
                <div className={css.panelTitle}>{t("Thanks")}</div>
                <Acknowledgements />
              </div>
            )}
          </div>
        </div>
      </Modal.Body>
    </Modal>
  );
}

function useAutomaticUpdateChecksSetting() {
  const updates = getActiveEditorPlatform().updates;
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let disposed = false;
    if (updates?.getAutomaticUpdateChecks) {
      void updates.getAutomaticUpdateChecks().then((value) => {
        if (!disposed) setEnabled(value);
      }).catch(() => {
        if (!disposed) setError("Could not load update preferences.");
      });
    }
    return () => { disposed = true; };
  }, [updates]);

  const save = async (value: boolean) => {
    setBusy(true);
    setError(null);
    try {
      await updates?.setAutomaticUpdateChecks?.(value);
      setEnabled(value);
    } catch {
      setError("Could not save update preferences.");
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!updates?.resetAutomaticUpdateChecks) return;
    setBusy(true);
    setError(null);
    try {
      setEnabled(await updates.resetAutomaticUpdateChecks());
    } catch {
      setError("Could not reset update preferences.");
    } finally {
      setBusy(false);
    }
  };

  return {
    available: Boolean(updates?.getAutomaticUpdateChecks && updates.setAutomaticUpdateChecks),
    enabled, busy, error, save, reset
  };
}

function AutomaticUpdateChecksSetting({ preference }: { preference: ReturnType<typeof useAutomaticUpdateChecksSetting> }) {
  const t = useTranslate();
  const { available, enabled, busy, error, save } = preference;
  if (!available) return null;

  return (
    <div className={css.settingRow}>
      <label className={css.settingLabel} htmlFor="setting-automatic-update-checks">
        {t("Automatically Check for Updates on Startup")}
        {error ? <span className={css.settingDesc} role="alert">{t(error)}</span> : null}
      </label>
      <input
        id="setting-automatic-update-checks"
        type="checkbox"
        className={css.checkbox}
        checked={enabled ?? false}
        disabled={enabled === null || busy}
        onChange={(event) => { void save(event.target.checked); }}
      />
    </div>
  );
}
