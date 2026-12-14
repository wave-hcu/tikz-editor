import type { getTranslator } from "../../i18n/locale";
import type { CustomDropdownItem } from "../CustomDropdown";

export type InspectorTranslator = ReturnType<typeof getTranslator>;

export function localizeOptions<T extends string>(options: readonly CustomDropdownItem<T>[], t: InspectorTranslator): CustomDropdownItem<T>[] {
  return options.map(option => "kind" in option ? option : {
    ...option,
    label: t(option.label),
    ...(option.reason ? { reason: t(option.reason) } : {}),
  });
}
