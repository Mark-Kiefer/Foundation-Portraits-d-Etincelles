import { useTranslation } from "react-i18next";

function formatDuration(minutes, t) {
  const total = Math.round(Number(minutes) || 0);
  const hours = Math.floor(total / 60);
  const remainingMinutes = total % 60;

  if (hours && remainingMinutes) {
    return `${hours}h ${remainingMinutes}m`;
  }
  if (hours) {
    return `${hours}h`;
  }
  return `${remainingMinutes}m`;
}

function ActivityLogList({ logs, onEdit, onDelete }) {
  const { t, i18n } = useTranslation();

  if (!logs.length) {
    return (
      <div className="dark-box">
        <p className="light-font">{t("contributions_empty")}</p>
      </div>
    );
  }

  return (
    <div className="activity-log-list">
      <h3>{t("contributions_history")}</h3>

      {logs.map((entry) => {
        const value =
          (Number(entry.duration_minutes || 0) / 60) *
          Number(entry.hourly_rate || 0);

        return (
          <article className="two-wide-grid-90-10 border-top" key={entry.id}>
            <div>
              <div className="two-wide-grid">
                <p className="font-small">
                  {t(`activities.${entry.activity_slug}`)}
                </p>
                <p className="left-align-item light-font">
                  {formatDuration(entry.duration_minutes, t)}
                </p>
              </div>
              <div className="two-wide-grid light-font">
                <time dateTime={entry.activity_date}>
                  {new Date(
                    `${entry.activity_date}T12:00:00`,
                  ).toLocaleDateString(i18n.language, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </time>
                <p className="left-align-item">
                  {value.toLocaleString(i18n.language, {
                    style: "currency",
                    currency: "CAD",
                  })}
                </p>
              </div>
              {entry.description && (
                <p className="light-font">{entry.description}</p>
              )}
            </div>

            <div className="two-wide-grid">
              <button
                type="button"
                className="text-action left-align-item-mobile"
                onClick={() => onEdit(entry)}
              >
                {t("edit", { defaultValue: "Edit" })}
              </button>
              <button
                type="button"
                className="text-action text-action-danger left-align-item-mobile"
                onClick={() => onDelete(entry)}
              >
                {t("delete")}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default ActivityLogList;
