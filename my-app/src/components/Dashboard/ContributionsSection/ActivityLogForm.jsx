import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

function getLocalDate() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function ActivityLogForm({
  activityTypes,
  initialEntry,
  saving,
  onSave,
  onCancel,
}) {
  const { t, i18n } = useTranslation();

  const [activityTypeId, setActivityTypeId] = useState("");
  const [activityDate, setActivityDate] = useState(getLocalDate());
  const [hours, setHours] = useState("0");
  const [minutes, setMinutes] = useState("0");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (initialEntry) {
      const duration = Number(initialEntry.duration_minutes || 0);
      setActivityTypeId(String(initialEntry.activity_type_id));
      setActivityDate(initialEntry.activity_date);
      setHours(String(Math.floor(duration / 60)));
      setMinutes(String(duration % 60));
      setDescription(initialEntry.description ?? "");
    } else {
      setActivityTypeId("");
      setActivityDate(getLocalDate());
      setHours("0");
      setMinutes("0");
      setDescription("");
    }
  }, [initialEntry]);

  const totalMinutes = Number(hours || 0) * 60 + Number(minutes || 0);
  const selectedType = activityTypes.find(
    (type) => String(type.id) === String(activityTypeId),
  );
  const estimatedValue =
    (totalMinutes / 60) * Number(selectedType?.hourly_rate || 0);

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!activityTypeId) {
      return;
    }
    if (!activityDate || totalMinutes <= 0 || !Number.isFinite(totalMinutes)) {
      return;
    }

    onSave({
      activity_type_id: activityTypeId,
      activity_date: activityDate,
      duration_minutes: totalMinutes,
      description,
    });
  };

  return (
    <form className="dark-box" onSubmit={handleSubmit}>
      <p className="font-medium">
        {initialEntry ? t("contributions_edit") : t("contributions_add")}
      </p>

      <div className="two-wide-grid">
        <label className="font-small flex-items">
          {t("contributions_activity_type")}
          <select
            className="form-select"
            value={activityTypeId}
            onChange={(event) => setActivityTypeId(event.target.value)}
            required
          >
            <option value="">{t("contributions_select_activity")}</option>
            {activityTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {i18n.language === "fr" ? type.slug_french : type.slug_english}
              </option>
            ))}
          </select>
        </label>

        <label className="font-small flex-items">
          {t("contributions_date")}
          <input
            className="form-input"
            type="date"
            value={activityDate}
            max={getLocalDate()}
            onChange={(event) => setActivityDate(event.target.value)}
            required
          />
        </label>

        <div>
          <p className="font-small">{t("contributions_duration")}</p>
          <label className="font-small flex-items">
            {t("contributions_hours")}
            <input
              className="form-input"
              type="number"
              min="0"
              max="1000"
              step="1"
              value={hours}
              onChange={(event) => setHours(event.target.value)}
              required
            />
          </label>

          <label className="font-small flex-items">
            {t("contributions_minutes")}
            <input
              className="form-input"
              type="number"
              min="0"
              max="60"
              step="1"
              value={minutes}
              onChange={(event) => setMinutes(event.target.value)}
              required
            />
          </label>
        </div>

        <label className="font-small flex-items">
          {t("contributions_description")}
          <textarea
            className="form-textarea"
            rows="3"
            maxLength="1000"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder={t("contributions_description_placeholder")}
          />
        </label>
      </div>

      <div>
        <p className="font-medium top-border">
          {t("contributions_estimated_value")}
        </p>
        <p className="bold-font">
          {selectedType
            ? estimatedValue.toLocaleString(undefined, {
                style: "currency",
                currency: "CAD",
              })
            : "—"}
        </p>
      </div>

      {!activityTypes.length && (
        <p className="light-font">{t("contributions_no_types")}</p>
      )}

      <div className="left-align-items">
        <button
          type="button"
          className="button button-secondary"
          onClick={onCancel}
          disabled={saving}
        >
          {t("cancel")}
        </button>
        <button
          type="submit"
          className="button"
          disabled={saving || !activityTypes.length || totalMinutes <= 0}
        >
          {saving ? t("saving") : t("save")}
        </button>
      </div>
    </form>
  );
}

export default ActivityLogForm;
