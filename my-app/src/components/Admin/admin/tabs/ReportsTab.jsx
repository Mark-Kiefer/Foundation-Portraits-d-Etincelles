import { useMemo, useState } from "react";
import { formatCurrency, formatHours } from "../utils/adminHelpers";

function ReportsTab({ volunteers, logs }) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Build one report row per volunteer using only activity logs in the selected range.
  const reportRows = useMemo(() => {
    const logsInRange = logs.filter(
      (log) =>
        (!startDate || log.activity_date >= startDate) &&
        (!endDate || log.activity_date <= endDate)
    );

    return volunteers
      .map((volunteer) => {
        const volunteerLogs = logsInRange.filter(
          (log) => log.volunteer_id === volunteer.id
        );

        const minutes = volunteerLogs.reduce(
          (total, log) => total + Number(log.duration_minutes || 0),
          0
        );

        const value = volunteerLogs.reduce(
          (total, log) =>
            total +
            (Number(log.duration_minutes || 0) / 60) *
              Number(log.hourly_rate || 0),
          0
        );

        return {
          id: volunteer.id,
          name: volunteer.full_name,
          entries: volunteerLogs.length,
          minutes,
          value,
        };
      })
      .sort((a, b) => b.minutes - a.minutes);
  }, [logs, volunteers, startDate, endDate]);

  const totals = useMemo(
    () =>
      reportRows.reduce(
        (total, row) => ({
          minutes: total.minutes + row.minutes,
          value: total.value + row.value,
        }),
        { minutes: 0, value: 0 }
      ),
    [reportRows]
  );

  // Escape names correctly so commas and quotation marks do not break the CSV.
  const exportCsv = () => {
    const header = ["Volunteer", "Entries", "Hours", "Value (CAD)"];
    const rows = reportRows.map((row) => [
      `"${String(row.name || "").replace(/"/g, '""')}"`,
      row.entries,
      (row.minutes / 60).toFixed(2),
      row.value.toFixed(2),
    ]);

    const csv = [header, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `volunteer-report-${startDate || "all"}-${endDate || "all"}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <section className="light-box margin-top">
      <h2>Contribution report</h2>

      <div className="three-wide-grid pad-bottom">
        <label className="flex-items">
          <span className="light-font">From</span>
          <input
            type="date"
            className="form-input"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
          />
        </label>

        <label className="flex-items">
          <span className="light-font">To</span>
          <input
            type="date"
            className="form-input"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            min={startDate || undefined}
          />
        </label>
      </div>

      <div className="two-wide-grid">
        <div className="dark-box">
          <span className="light-font">Total volunteer time</span>
          <span className="bold-font">{formatHours(totals.minutes)}</span>
        </div>
        <div className="dark-box">
          <span className="light-font">Total contribution value</span>
          <span className="bold-font">{formatCurrency(totals.value)}</span>
        </div>
      </div>

      <table className="admin-table">
        <thead>
          <tr>
            <th>Volunteer</th>
            <th>Entries</th>
            <th>Time</th>
            <th>Value</th>
          </tr>
        </thead>
        <tbody>
          {reportRows.map((row) => (
            <tr key={row.id}>
              <td>{row.name}</td>
              <td>{row.entries}</td>
              <td>{formatHours(row.minutes)}</td>
              <td>{formatCurrency(row.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="left-align-items">
        <button className="button" type="button" onClick={exportCsv}>
          Export CSV
        </button>
      </div>
    </section>
  );
}

export default ReportsTab;
