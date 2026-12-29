import { useState } from "react";
import { toast } from "react-toastify";
import { supabase } from "../../../../supabaseClient";
import VolunteerTable from "../components/VolunteerTable";
import { FunctionsHttpError } from "@supabase/supabase-js";

const EMPTY_FORM = {
  full_name: "",
  email: "",
  password: "",
  preferred_language: "en",
};

function VolunteersTab({
  volunteers,
  availabilityById,
  typesFor,
  onVolunteerCreated,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [creating, setCreating] = useState(false);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  // The Edge Function creates the volunteer's authentication account and profile.
  const handleCreate = async (event) => {
    event.preventDefault();
    setCreating(true);

    try {
      const { error } = await supabase.functions.invoke("create-volunteer", {
        body: form,
      });

      if (error) {
        console.error("Create volunteer Edge Function error:", error);

        if (error instanceof FunctionsHttpError) {
          const details = await error.context.json();
          console.error("Function response:", details);
          toast.error(details.error || "Unable to create volunteer");
        } else {
          toast.error(error.message || "Unable to create volunteer");
        }

        return;
      }

      toast.success("Volunteer created");
      setForm(EMPTY_FORM);
      await onVolunteerCreated();
    } catch (error) {
      console.error("Unable to create volunteer:", error);
      toast.error(error.message || "Something went wrong");
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <section className="light-box margin-top">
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
              onChange={(event) => updateField("full_name", event.target.value)}
            />
            <input
              className="form-input"
              type="email"
              placeholder="Email"
              required
              value={form.email}
              onChange={(event) => updateField("email", event.target.value)}
            />
            <input
              className="form-input"
              type="password"
              placeholder="Temporary password"
              required
              minLength={6}
              value={form.password}
              onChange={(event) => updateField("password", event.target.value)}
            />
            <select
              className="form-select"
              value={form.preferred_language}
              onChange={(event) =>
                updateField("preferred_language", event.target.value)
              }
            >
              <option value="en">English</option>
              <option value="fr">French</option>
            </select>
          </div>

          <div className="left-align-items">
            <button className="button" type="submit" disabled={creating}>
              {creating ? "Creating..." : "Create volunteer"}
            </button>
          </div>
        </form>
      </section>

      <section className="light-box">
        <h2>All volunteers ({volunteers.length})</h2>
        <VolunteerTable
          rows={volunteers}
          availabilityById={availabilityById}
          typesFor={typesFor}
        />
      </section>
    </>
  );
}

export default VolunteersTab;
