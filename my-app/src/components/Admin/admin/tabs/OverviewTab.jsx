import { useMemo, useState } from "react";
import VolunteerTable from "../components/VolunteerTable";

function OverviewTab({
  volunteers,
  availability,
  volunteerTypes,
  availabilityById,
  typesFor,
  links,
}) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  // Apply both filters together; a volunteer must match each selected filter.
  const filteredVolunteers = useMemo(
    () =>
      volunteers.filter((volunteer) => {
        const matchesAvailability =
          statusFilter === "all" ||
          String(volunteer.availability_id) === statusFilter;

        const matchesType =
          typeFilter === "all" ||
          links.some(
            (link) =>
              link.profile_id === volunteer.id &&
              String(link.volunteer_type_id) === typeFilter
          );

        return matchesAvailability && matchesType;
      }),
    [volunteers, statusFilter, typeFilter, links]
  );

  return (
    <section className="light-box margin-top">
      <h2>Availability & activities</h2>

      <div className="two-wide-grid pad-bottom">
        <select
          className="form-select"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="all">All availability</option>
          {availability.map((item) => (
            <option key={item.id} value={item.id}>
              {item.status}
            </option>
          ))}
        </select>

        <select
          className="form-select"
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
        >
          <option value="all">All activities</option>
          {volunteerTypes.map((type) => (
            <option key={type.id} value={type.id}>
              {type.activity}
            </option>
          ))}
        </select>
      </div>

      <VolunteerTable
        rows={filteredVolunteers}
        availabilityById={availabilityById}
        typesFor={typesFor}
      />
    </section>
  );
}

export default OverviewTab;
