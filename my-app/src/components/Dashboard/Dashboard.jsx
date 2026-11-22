import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import { supabase } from "../../supabaseClient";

import { useAuth } from "../../context/AuthContext";

const volunteerStatuses = [
  {
    value: "available",
    labelKey: "dashboard.status.available.label",
    descriptionKey: "dashboard.status.available.description",
  },
  {
    value: "unavailable",
    labelKey: "dashboard.status.unavailable.label",
    descriptionKey: "dashboard.status.unavailable.description",
  },
  {
    value: "inactive",
    labelKey: "dashboard.status.inactive.label",
    descriptionKey: "dashboard.status.inactive.description",
  },
];

const volunteerTypes = [
  "Photographer",
  "Photo Editing",
  "Call Centre",
  // "Board Of Directors",
  "Administrative Tasks",
];

function DashBoard() {
  const { user, profile } = useAuth();
  const { t } = useTranslation();

  const [status, setStatus] = useState("available");
  const [selectedTypes, setSelectedTypes] = useState([]);

  const [availabilityOptions, setAvailabilityOptions] = useState([]);
  const [activityOptions, setActivityOptions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load volunteer information
  useEffect(() => {
    if (!user?.id) return;

    const fetchVolunteerData = async () => {
      setLoading(true);

      try {
        // Retrieve availability options
        const { data: availabilityData, error: availabilityError } =
          await supabase.from("availability").select("id, status");

        if (availabilityError) throw availabilityError;

        setAvailabilityOptions(availabilityData);

        // Retrieve volunteer activity types
        const { data: activityData, error: activityError } = await supabase
          .from("volunteer_types")
          .select("id, activity");

        if (activityError) throw activityError;

        setActivityOptions(activityData);

        // Retrieve volunteer profile
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("availability_id")
          .eq("id", user.id)
          .single();

        if (profileError) throw profileError;

        // Set current availability
        const currentStatus = availabilityData.find(
          (option) => option.id === profileData.availability_id,
        );

        if (currentStatus) {
          setStatus(currentStatus.status);
        }

        // Retrieve volunteer's selected activities
        const { data: selectedData, error: selectedError } = await supabase
          .from("profile_to_volunteer_types")
          .select("volunteer_type_id")
          .eq("profile_id", user.id);

        if (selectedError) throw selectedError;

        // Convert database IDs into activity names
        const selectedActivityNames = selectedData
          .map((item) => {
            const activity = activityData.find(
              (option) => option.id === item.volunteer_type_id,
            );

            return activity?.activity;
          })
          .filter(Boolean);

        setSelectedTypes(selectedActivityNames);
      } catch (error) {
        console.error("Error loading volunteer data:", error);
        toast.error(t("volunteer_load_error"));
      } finally {
        setLoading(false);
      }
    };

    fetchVolunteerData();
  }, [user?.id, t]);

  // Handle activity selection
  const handleTypeChange = (type) => {
    setSelectedTypes((previous) =>
      previous.includes(type)
        ? previous.filter((item) => item !== type)
        : [...previous, type],
    );
  };

  // Save volunteer information
  const handleSave = async () => {
    setSaving(true);

    try {
      // Find availability ID corresponding to selected status
      const selectedAvailability = availabilityOptions.find(
        (option) => option.status === status,
      );

      if (!selectedAvailability) {
        throw new Error("Invalid availability status.");
      }

      // Update profile availability
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          availability_id: selectedAvailability.id,
        })
        .eq("id", user.id);

      if (profileError) throw profileError;

      // Find volunteer type IDs corresponding to selected activities
      const selectedActivityIds = activityOptions
        .filter((option) => selectedTypes.includes(option.activity))
        .map((option) => option.id);

      // Retrieve existing associations
      const { data: existingData, error: existingError } = await supabase
        .from("profile_to_volunteer_types")
        .select("volunteer_type_id")
        .eq("profile_id", user.id);

      if (existingError) throw existingError;

      const existingIds = existingData.map((item) => item.volunteer_type_id);

      // Determine which activities need to be added or removed
      const activitiesToAdd = selectedActivityIds.filter(
        (id) => !existingIds.includes(id),
      );

      const activitiesToRemove = existingIds.filter(
        (id) => !selectedActivityIds.includes(id),
      );

      // Remove activities that are no longer selected
      if (activitiesToRemove.length > 0) {
        const { error: deleteError } = await supabase
          .from("profile_to_volunteer_types")
          .delete()
          .eq("profile_id", user.id)
          .in("volunteer_type_id", activitiesToRemove);

        if (deleteError) throw deleteError;
      }

      // Add newly selected activities
      if (activitiesToAdd.length > 0) {
        const newAssociations = activitiesToAdd.map((id) => ({
          profile_id: user.id,
          volunteer_type_id: id,
        }));

        const { error: insertError } = await supabase
          .from("profile_to_volunteer_types")
          .insert(newAssociations);

        if (insertError) throw insertError;
      }

      toast.success(t("volunteer_changes_saved"));
    } catch (error) {
      console.error("Error saving volunteer data:", error);
      toast.error(t("volunteer_save_error"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="dashboard">{t("loading")}</div>;
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>
          {t("welcome")}, {profile?.full_name}!
        </h1>
        <p>{t("dashboard_message")}</p>
      </div>

      <section className="dashboard-section">
        <h2>{t("dashboard_availability")}</h2>
        <p className="section-description">
          {t("dashboard_availability_message")}
        </p>

        <div className="status-options">
          {volunteerStatuses.map((option) => (
            <label
              key={option.value}
              className={`status-option ${
                status === option.value ? "selected" : ""
              }`}
            >
              <input
                type="radio"
                name="volunteer-status"
                value={option.value}
                checked={status === option.value}
                onChange={() => setStatus(option.value)}
              />

              <div>
                <span className="option-title">{t(option.labelKey)}</span>
                <span className="option-description">
                  {t(option.descriptionKey)}
                </span>
              </div>
            </label>
          ))}
        </div>
      </section>

      <section className="dashboard-section">
        <h2>{t("volunteer_activities")}</h2>
        <p className="section-description">
          {t("volunteer_activities_message")}
        </p>

        <div className="activity-options">
          {volunteerTypes.map((type) => (
            <label
              key={type}
              className={`activity-option ${
                selectedTypes.includes(type) ? "selected" : ""
              }`}
            >
              <input
                type="checkbox"
                checked={selectedTypes.includes(type)}
                onChange={() => handleTypeChange(type)}
              />

              <span>{t(`volunteerTypes.${type}`)}</span>
            </label>
          ))}
        </div>
      </section>

      <button
        className="button save-button"
        onClick={handleSave}
        disabled={saving}
      >
        {saving ? t("saving") : t("save_changes")}
      </button>
    </div>
  );
}

export default DashBoard;
