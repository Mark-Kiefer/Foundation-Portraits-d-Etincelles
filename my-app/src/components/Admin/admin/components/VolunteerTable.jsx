import { useTranslation } from "react-i18next";

// Shared table used by both the volunteer list and the availability overview.
function VolunteerTable({ rows, availabilityById, typesFor }) {
  if (!rows.length) {
    return <p className="light-font">No volunteers found.</p>;
  }

  const { t } = useTranslation();

  return (
    <table className="admin-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Availability</th>
          <th>Activities</th>
          <th>Joined</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((volunteer) => (
          <tr key={volunteer.id}>
            <td>{volunteer.full_name}</td>
            <td>
              {t(availabilityById[volunteer.availability_id]?.status) || "—"}
            </td>
            <td>
              {typesFor(volunteer.id)
                .map((type) => type.activity)
                .join(", ") || "—"}
            </td>
            <td>
              {volunteer.created_at
                ? new Date(volunteer.created_at).toLocaleDateString()
                : "—"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default VolunteerTable;
