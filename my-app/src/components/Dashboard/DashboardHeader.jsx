import { useTranslation } from "react-i18next";

function DashboardHeader({ fullName }) {
  const { t } = useTranslation();

  return (
    <div className="pad-bottom">
      <h1 className="font-large">
        {t("welcome")}, {fullName}!
      </h1>

      <p className="light-font">{t("dashboard_message")}</p>
    </div>
  );
}

export default DashboardHeader;
