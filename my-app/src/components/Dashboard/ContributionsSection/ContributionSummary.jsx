import { useTranslation } from "react-i18next";

function ContributionSummary({ totalMinutes, totalValue }) {
  const { t, i18n } = useTranslation();

  const hours = Math.floor(totalMinutes / 60);
  const minutes = Math.round(totalMinutes % 60);
  const formattedHours = minutes ? `${hours}h ${minutes}m` : `${hours}h`;

  return (
    <div className="two-wide-grid">
      <div className="dark-box">
        <p className="light-font">{t("contributions_total_time")}</p>
        <p className="bold-font">{formattedHours}</p>
      </div>
      <div className="dark-box">
        <p className="light-font">{t("contributions_total_value")}</p>
        <p className="bold-font">
          {Number(totalValue || 0).toLocaleString(i18n.language, {
            style: "currency",
            currency: "CAD",
          })}
        </p>
      </div>
    </div>
  );
}

export default ContributionSummary;
