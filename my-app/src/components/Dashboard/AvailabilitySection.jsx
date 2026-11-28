import { useTranslation } from "react-i18next";

const volunteerStatuses = [
  {
    value: "available",
    labelKey: "dashboard.status.available.label",
    descriptionKey: "dashboard.status.available.description",
  },
  {
    value: "unavailable",
    labelKey: "dashboard.status.unavailable.label",
    descriptionKey: "dashboard.status.unavailable.description",
  },
  {
    value: "inactive",
    labelKey: "dashboard.status.inactive.label",
    descriptionKey: "dashboard.status.inactive.description",
  },
];

function AvailabilitySection({ status, onStatusChange }) {
  const { t } = useTranslation();

  return (
    <section className="light-box">
      <h2>{t("dashboard_availability")}</h2>

      <p className="light-font">{t("dashboard_availability_message")}</p>

      <div className="three-wide-grid">
        {volunteerStatuses.map((option) => (
          <label
            key={option.value}
            className={`status-option ${
              status === option.value ? "selected" : ""
            }`}
          >
            <input
              type="radio"
              name="volunteer-status"
              value={option.value}
              checked={status === option.value}
              onChange={() => onStatusChange(option.value)}
            />

            <div>
              <span>{t(option.labelKey)}</span>

              <span className="light-font">{t(option.descriptionKey)}</span>
            </div>
          </label>
        ))}
      </div>
    </section>
  );
}

export default AvailabilitySection;
