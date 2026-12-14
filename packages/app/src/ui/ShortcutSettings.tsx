import { useTranslate } from "../i18n/useLocale";
import { useSettingsStore } from "../settings/useSettingsStore";
import { commandBindings, commandKeys, emptyShortcuts, readShortcuts, toolBindings, toolKeys } from "./keyboard-shortcuts";
import { formatAccelerator } from "./key-labels";
import css from "./SettingsModal.module.css";

export function ShortcutSettings() {
  const t = useTranslate();
  const shortcuts = useSettingsStore(s => s.settings.shortcuts ?? emptyShortcuts);
  const update = useSettingsStore(s => s.updateShortcuts);

  function group(title: string, bindings: readonly { id: string; key: string; label: string }[], keys: readonly string[]) {
    const owners = new Map(bindings.map(binding => [shortcuts[binding.id] ?? binding.key, binding]));
    return (
      <section className={css.settingsGroup} aria-label={title}>
        <strong>{title}</strong>
        {bindings.map(({ id, label, key }) => (
          <div key={id} className={css.settingRow}>
            <label className={css.settingLabel} htmlFor={"shortcut-" + id}>{t(label)}</label>
            <select className={css.select} id={"shortcut-" + id} value={shortcuts[id] ?? key}
              onChange={event => {
                const next = event.currentTarget.value;
                if (next && owners.has(next) && owners.get(next)?.id !== id) return;
                update(readShortcuts({ ...shortcuts, [id]: next }));
              }}>
              <option value="">{t("Unassigned")}</option>
              {keys.map(option => {
                const owner = owners.get(option);
                const occupied = owner && owner.id !== id;
                return (
                  <option key={option} value={option} disabled={!!occupied}>
                    {formatAccelerator(option)}{occupied ? " — " + t(owner.label) : option === key ? " " + t("(default)") : ""}
                  </option>
                );
              })}
            </select>
          </div>
        ))}
      </section>
    );
  }

  return (
    <div className={css.panel}>
      <div className={css.panelTitle}>{t("Shortcuts")}</div>
      <div className={css.shortcutHelp}>{t("Changes are saved immediately. To reuse a key, first set its current action to Unassigned.")}</div>
      <div className={css.resetRow}>
        <button type="button" className={css.resetButton} data-testid="settings-reset-shortcuts"
          disabled={!Object.keys(shortcuts).length} onClick={() => { update({}); }}>
          {t("Reset Shortcuts")}
        </button>
      </div>
      {group(t("Drawing tools"), toolBindings, toolKeys)}
      {group(t("Menu commands"), commandBindings, commandKeys)}
    </div>
  );
}
