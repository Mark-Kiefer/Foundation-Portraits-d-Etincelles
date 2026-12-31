import { useState } from "react";
import { supabase } from "../../../../supabaseClient";
import { toast } from "react-toastify";

function UpdateWages({ wageInformation }) {
  const [wages, setWages] = useState(wageInformation);
  const [saving, setSaving] = useState(false);

  const handleRateChange = (id, newValue) => {
    setWages((prev) =>
      prev.map((row) =>
        row.id === id ? { ...row, hourly_rate: newValue } : row,
      ),
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving === true) return;

    setSaving(true);

    try {
      for (const option of wages) {
        const { error } = await supabase
          .from("volunteer_activity_types")
          .update({ hourly_rate: Number(option.hourly_rate) })
          .eq("id", option.id);

        if (error) throw error;
      }

      toast.success("Wage information updated");
    } catch (error) {
      console.error("Error saving wages:", error);
      toast.error("Error saving wage information.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="light-box admin-form" onSubmit={handleSubmit}>
      <h2>Wage Information</h2>

      {wages.map((option) => (
        <label key={option.id}>
          {option.activity}
          <input
            type="number"
            value={option.hourly_rate}
            className="form-input"
            onChange={(e) => handleRateChange(option.id, e.target.value)}
            required
          />
        </label>
      ))}

      <button
        className="button left-align-item"
        disabled={saving}
        type="submit"
      >
        {saving ? "Uploading..." : "Save Changes"}
      </button>
    </form>
  );
}

export default UpdateWages;
