import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { supabase } from "../../supabaseClient";

const TABS = ["volunteers", "overview", "reports"];

function Admin() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("volunteers");
  const [loading, setLoading] = useState(true);

  const [volunteers, setVolunteers] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [activityTypes, setActivityTypes] = useState([]);
  const [volunteerTypes, setVolunteerTypes] = useState([]);
  const [links, setLinks] = useState([]);
  const [logs, setLogs] = useState([]);

  // create-volunteer form
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    preferred_language: "en",
  });
  const [creating, setCreating] = useState(false);

  // overview filters
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  // report range
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const loadData = async () => {
    setLoading(true);
    const [p, a, vt, l, lg] = await Promise.all([
      supabase.from("profiles").select("*").order("full_name"),
      supabase.from("availability").select("*"),
      supabase.from("volunteer_types").select("*"),
      supabase.from("profile_to_volunteer_types").select("*"),
      supabase.from("volunteer_activity_logs").select("*"),
    ]);
    const err = p.error || a.error || vt.error || l.error || lg.error;
    if (err) toast.error(err.message);

    setVolunteers((p.data || []).filter((x) => x.role !== "admin"));
    setAvailability(a.data || []);
    setVolunteerTypes(vt.data || []);
    setLinks(l.data || []);
    setLogs(lg.data || []);

    const at = await supabase.from("volunteer_activity_types").select("*");
    setActivityTypes(at.data || []);
    setLoading(false);
  };

  useEffect(() => {
    const init = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return navigate("/");
      const { data: me } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      if (me?.role !== "admin") return navigate("/");
      loadData();
    };
    init();
    // eslint-disable-next-line
  }, []);

  // ---------- lookups ----------
  const availabilityById = useMemo(
    () => Object.fromEntries(availability.map((a) => [a.id, a])),
    [availability],
  );
  const typeById = useMemo(
    () => Object.fromEntries(volunteerTypes.map((t) => [t.id, t])),
    [volunteerTypes],
  );
  const activityById = useMemo(
    () => Object.fromEntries(activityTypes.map((t) => [t.id, t])),
    [activityTypes],
  );

  const typesFor = (profileId) =>
    links
      .filter((l) => l.profile_id === profileId)
      .map((l) => typeById[l.volunteer_type_id])
      .filter(Boolean);

  const money = (n) =>
    new Intl.NumberFormat("en-CA", {
      style: "currency",
      currency: "CAD",
    }).format(n);

  const hours = (mins) => {
    const h = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    return m ? `${h}h ${m}m` : `${h}h`;
  };

  // ---------- create volunteer ----------
  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "create-volunteer",
        {
          body: form,
        },
      );

      if (error) {
        console.error("Edge Function error:", error);

        // Try to retrieve the actual server response
        const details = error.context
          ? await error.context.json().catch(() => null)
          : null;

        toast.error(details?.error || error.message);
        return;
      }

      toast.success("Volunteer created");

      setForm({
        full_name: "",
        email: "",
        password: "",
        preferred_language: "en",
      });

      loadData();
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Something went wrong");
    } finally {
      setCreating(false);
    }
  };

  // ---------- overview ----------
  const filteredVolunteers = volunteers.filter((v) => {
    const statusOk =
      statusFilter === "all" || String(v.availability_id) === statusFilter;
    const typeOk =
      typeFilter === "all" ||
      links.some(
        (l) =>
          l.profile_id === v.id && String(l.volunteer_type_id) === typeFilter,
      );
    return statusOk && typeOk;
  });

  // ---------- reports ----------
  const reportRows = useMemo(() => {
    const inRange = logs.filter(
      (l) =>
        (!startDate || l.activity_date >= startDate) &&
        (!endDate || l.activity_date <= endDate),
    );
    return volunteers
      .map((v) => {
        const mine = inRange.filter((l) => l.volunteer_id === v.id);
        const minutes = mine.reduce(
          (s, l) => s + Number(l.duration_minutes || 0),
          0,
        );
        const value = mine.reduce(
          (s, l) =>
            s +
            (Number(l.duration_minutes || 0) / 60) * Number(l.hourly_rate || 0),
          0,
        );
        return {
          id: v.id,
          name: v.full_name,
          entries: mine.length,
          minutes,
          value,
        };
      })
      .sort((a, b) => b.minutes - a.minutes);
  }, [logs, volunteers, startDate, endDate]);

  const totals = reportRows.reduce(
    (t, r) => ({ minutes: t.minutes + r.minutes, value: t.value + r.value }),
    { minutes: 0, value: 0 },
  );

  const exportCsv = () => {
    const header = ["Volunteer", "Entries", "Hours", "Value (CAD)"];
    const rows = reportRows.map((r) => [
      `"${r.name}"`,
      r.entries,
      (r.minutes / 60).toFixed(2),
      r.value.toFixed(2),
    ]);
    const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `volunteer-report-${startDate || "all"}-${endDate || "all"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading)
    return (
      <div className="dashboard">
        <p>Loading...</p>
      </div>
    );

  return (
    <div className="dashboard">
      <h1 className="font-large">Admin Dashboard</h1>
      <span className="light-font pad-bottom">
        Manage volunteers, view availability and generate reports.
      </span>

      <div className="tabs">
        {TABS.map((t) => (
          <button
            key={t}
            className={`button ${tab === t ? "" : "button-secondary"}`}
            onClick={() => setTab(t)}
          >
            {t === "volunteers" && "Volunteers"}
            {t === "overview" && "Availability & Activities"}
            {t === "reports" && "Reports"}
          </button>
        ))}
      </div>

      {/* ---------- VOLUNTEERS ---------- */}
      {tab === "volunteers" && (
        <>
          <div className="light-box margin-top">
            <h2>Create volunteer</h2>
            <span className="light-font pad-bottom">
              Creates a login and profile for a new volunteer.
            </span>
            <form onSubmit={handleCreate}>
              <div className="two-wide-grid">
                <input
                  className="form-input"
                  placeholder="Full name"
                  required
                  value={form.full_name}
                  onChange={(e) =>
                    setForm({ ...form, full_name: e.target.value })
                  }
                />
                <input
                  className="form-input"
                  type="email"
                  placeholder="Email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
                <input
                  className="form-input"
                  type="password"
                  placeholder="Temporary password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                />
                <select
                  className="form-select"
                  value={form.preferred_language}
                  onChange={(e) =>
                    setForm({ ...form, preferred_language: e.target.value })
                  }
                >
                  <option value="en">English</option>
                  <option value="fr">French</option>
                </select>
              </div>
              <div className="left-align-items">
                <button className="button" disabled={creating}>
                  {creating ? "Creating..." : "Create volunteer"}
                </button>
              </div>
            </form>
          </div>

          <div className="light-box">
            <h2>All volunteers ({volunteers.length})</h2>
            <VolunteerTable
              rows={volunteers}
              availabilityById={availabilityById}
              typesFor={typesFor}
            />
          </div>
        </>
      )}

      {/* ---------- OVERVIEW ---------- */}
      {tab === "overview" && (
        <div className="light-box margin-top">
          <h2>Availability & activities</h2>
          <div className="two-wide-grid pad-bottom">
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All availability</option>
              {availability.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.status}
                </option>
              ))}
            </select>
            <select
              className="form-select"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="all">All activities</option>
              {volunteerTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.activity}
                </option>
              ))}
            </select>
          </div>
          <VolunteerTable
            rows={filteredVolunteers}
            availabilityById={availabilityById}
            typesFor={typesFor}
          />
        </div>
      )}

      {/* ---------- REPORTS ---------- */}
      {tab === "reports" && (
        <div className="light-box margin-top">
          <h2>Contribution report</h2>
          <div className="three-wide-grid pad-bottom">
            <label className="flex-items">
              <span className="light-font">From</span>
              <input
                type="date"
                className="form-input"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </label>
            <label className="flex-items">
              <span className="light-font">To</span>
              <input
                type="date"
                className="form-input"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </label>
          </div>

          <div className="two-wide-grid">
            <div className="dark-box">
              <span className="light-font">Total volunteer time</span>
              <span className="bold-font">{hours(totals.minutes)}</span>
            </div>
            <div className="dark-box">
              <span className="light-font">Total contribution value</span>
              <span className="bold-font">{money(totals.value)}</span>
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
              {reportRows.map((r) => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td>{r.entries}</td>
                  <td>{hours(r.minutes)}</td>
                  <td>{money(r.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="left-align-items">
            <button className="button" onClick={exportCsv}>
              Export CSV
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function VolunteerTable({ rows, availabilityById, typesFor }) {
  if (!rows.length) return <p className="light-font">No volunteers found.</p>;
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
        {rows.map((v) => (
          <tr key={v.id}>
            <td>{v.full_name}</td>
            <td>{availabilityById[v.availability_id]?.status || "—"}</td>
            <td>
              {typesFor(v.id)
                .map((t) => t.activity)
                .join(", ") || "—"}
            </td>
            <td>
              {v.created_at ? new Date(v.created_at).toLocaleDateString() : "—"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default Admin;
