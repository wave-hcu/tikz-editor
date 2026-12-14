import { useTranslate } from "../i18n/useLocale";
import { Modal } from "./Modal";
import css from "./UnsavedChangesModal.module.css";

export type UnsavedChangesDecision = "save" | "discard" | "cancel";

export function UnsavedChangesModal({
  documentTitles,
  onChoose
}: {
  documentTitles: string[];
  onChoose: (decision: UnsavedChangesDecision) => void;
}) {
  const t = useTranslate();
  // Asked as a question, as AppKit and WinUI phrase it.
  const question =
    documentTitles.length === 1
      ? t("Do you want to save the changes made to “{name}”?", { name: documentTitles[0] ?? "" })
      : t("Do you want to save the changes to {count} documents?", { count: documentTitles.length });

  return (
    <Modal
      onClose={() => { onChoose("cancel"); }}
      closeOnBackdrop={false}
      size="sm"
      alert
      labelledBy="unsaved-changes-title"
      dataTestId="unsaved-changes-modal"
    >
      <Modal.Header
        title={question}
        titleId="unsaved-changes-title"
      />
      <Modal.Body>
        <p className={css.message} data-select="text">{t("Your changes will be lost if you don’t save them.")}</p>
        {documentTitles.length > 1 ? (
          <ul className={css.list} data-select="text">
            {documentTitles.map((title, index) => (
              <li key={`${title}-${index}`}>{title}</li>
            ))}
          </ul>
        ) : null}
      </Modal.Body>
      <Modal.Footer>
        <Modal.SecondaryButton
          onClick={() => { onChoose("cancel"); }}
          data-testid="unsaved-cancel"
        >
          {t("Cancel")}
        </Modal.SecondaryButton>
        <Modal.DangerButton
          onClick={() => { onChoose("discard"); }}
          data-testid="unsaved-discard"
        >
          {t("Don't Save")}
        </Modal.DangerButton>
        <Modal.PrimaryButton
          onClick={() => { onChoose("save"); }}
          data-testid="unsaved-save"
        >
          {t("Save")}
        </Modal.PrimaryButton>
      </Modal.Footer>
    </Modal>
  );
}
