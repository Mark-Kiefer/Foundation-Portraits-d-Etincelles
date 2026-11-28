import { useTranslation } from "react-i18next";

function SaveButton({ saving, onSave }) {
  const { t } = useTranslation();

  return (
    <div className="left-align-items">
      <button className="button" onClick={onSave} disabled={saving}>
        {saving ? t("saving") : t("save_changes")}
      </button>
    </div>
  );
}

export default SaveButton;
