import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { supabase } from "../../supabaseClient";

import { useAdminData } from "./admin/hooks/useAdminData";
import VolunteersTab from "./admin/tabs/VolunteersTab";
import OverviewTab from "./admin/tabs/OverviewTab";
import ReportsTab from "./admin/tabs/ReportsTab";
import UpdateWages from "./admin/tabs/UpdateWages";
import UpdateCodeOfConduct from "./admin/tabs/CodeOfConductTab";

const TABS = [
  { id: "volunteers", label: "Volunteers" },
  { id: "overview", label: "Availability & Activities" },
  { id: "reports", label: "Reports" },
  { id: "updateCodeOfConduct", label: "Update Code of Conduct" },
  { id: "updateWages", label: "Update Wages" },
];

function Admin() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("volunteers");

  // Shared reference data is loaded once and passed to whichever tab needs it.
  const {
    loading,
    volunteers,
    availability,
    volunteerTypes,
    links,
    logs,
    currentCodeVersion,
    wageInformation,
    loadData,
  } = useAdminData();

  // Build lookup maps once instead of repeatedly searching the reference arrays.
  const availabilityById = useMemo(
    () => Object.fromEntries(availability.map((item) => [item.id, item])),
    [availability],
  );

  const typeById = useMemo(
    () => Object.fromEntries(volunteerTypes.map((item) => [item.id, item])),
    [volunteerTypes],
  );

  const typesFor = (profileId) =>
    links
      .filter((link) => link.profile_id === profileId)
      .map((link) => typeById[link.volunteer_type_id])
      .filter(Boolean);

  // The admin page is protected even if someone navigates to its URL directly.
  useEffect(() => {
    let isMounted = true;

    const initializeAdminPage = async () => {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        navigate("/");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profileError || profile?.role !== "admin") {
        navigate("/");
        return;
      }

      if (isMounted) {
        await loadData();
      }
    };

    initializeAdminPage();

    return () => {
      isMounted = false;
    };
  }, [navigate, loadData]);

  if (loading) {
    return (
      <div className="dashboard">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <h1 className="font-large">Admin Dashboard</h1>
      <span className="light-font pad-bottom">
        Manage volunteers, view availability and generate reports.
      </span>

      <nav className="tabs" aria-label="Admin sections">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={`button ${activeTab === id ? "" : "button-secondary"}`}
            aria-current={activeTab === id ? "page" : undefined}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {activeTab === "volunteers" && (
        <VolunteersTab
          volunteers={volunteers}
          availabilityById={availabilityById}
          typesFor={typesFor}
          onVolunteerCreated={loadData}
        />
      )}

      {activeTab === "overview" && (
        <OverviewTab
          volunteers={volunteers}
          availability={availability}
          volunteerTypes={volunteerTypes}
          availabilityById={availabilityById}
          typesFor={typesFor}
          links={links}
        />
      )}

      {activeTab === "reports" && (
        <ReportsTab volunteers={volunteers} logs={logs} />
      )}

      {activeTab === "updateCodeOfConduct" && (
        <UpdateCodeOfConduct currentVersion={currentCodeVersion} />
      )}

      {activeTab === "updateWages" && (
        <UpdateWages wageInformation={wageInformation} />
      )}
    </div>
  );
}

export default Admin;
