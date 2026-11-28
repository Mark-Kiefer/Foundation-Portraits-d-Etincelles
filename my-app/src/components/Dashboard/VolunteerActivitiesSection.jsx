import { useTranslation } from "react-i18next";

function VolunteerActivitiesSection({
  volunteerTypes,
  selectedTypes,
  onTypeChange,
}) {
  const { t } = useTranslation();

  return (
    <section className="light-box dashboard-section">
      <h2>{t("volunteer_activities")}</h2>

      <p className="section-description">{t("volunteer_activities_message")}</p>

      <div className="four-wide-grid">
        {volunteerTypes.map((type) => (
          <label
            key={type}
            className={`activity-option ${
              selectedTypes.includes(type) ? "selected" : ""
            }`}
          >
            <input
              type="checkbox"
              checked={selectedTypes.includes(type)}
              onChange={() => onTypeChange(type)}
            />

            <span>{t(`volunteerTypes.${type}`)}</span>
          </label>
        ))}
      </div>
    </section>
  );
}

export default VolunteerActivitiesSection;
