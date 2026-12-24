import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import { supabase } from "../../supabaseClient";
import { useAuth } from "../../context/AuthContext";

import DashboardHeader from "./DashboardHeader";
import AvailabilitySection from "./AvailabilitySection";
import VolunteerActivitiesSection from "./VolunteerActivitiesSection";
import SaveButton from "./SaveButton";
import ContributionsSection from "./ContributionsSection/ContributionsSection";
import CodeOfConduct from "./CodeOfConduct";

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
      <DashboardHeader fullName={profile?.full_name} />

      <AvailabilitySection status={status} onStatusChange={setStatus} />

      <VolunteerActivitiesSection
        volunteerTypes={volunteerTypes}
        selectedTypes={selectedTypes}
        onTypeChange={handleTypeChange}
      />

      <SaveButton saving={saving} onSave={handleSave} />

      <CodeOfConduct />

      <ContributionsSection />
    </div>
  );
}

export default DashBoard;
