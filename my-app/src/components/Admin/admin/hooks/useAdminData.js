import { useCallback, useState } from "react";
import { toast } from "react-toastify";
import { supabase } from "../../../../supabaseClient";

// Centralizes the Supabase data used by the admin tabs.
export function useAdminData() {
  const [loading, setLoading] = useState(true);
  const [volunteers, setVolunteers] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [volunteerTypes, setVolunteerTypes] = useState([]);
  const [links, setLinks] = useState([]);
  const [logs, setLogs] = useState([]);
  const [currentCodeVersion, setCurrentCodeVersion] = useState(null);
  const [wageInformation, setWageInformation] = useState([]);

  // Load the shared admin datasets together so the tabs stay in sync after updates.
  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const [
        profilesResult,
        availabilityResult,
        typesResult,
        linksResult,
        logsResult,
        currentCodeVersionResult,
        wageInformationResult,
      ] = await Promise.all([
        supabase.from("profiles").select("*").order("full_name"),
        supabase.from("availability").select("*"),
        supabase.from("volunteer_types").select("*"),
        supabase.from("profile_to_volunteer_types").select("*"),
        supabase.from("volunteer_activity_logs").select("*"),
        supabase
          .from("code_of_conduct_versions")
          .select("id, version_label, published_at")
          .order("published_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase.from("volunteer_activity_types").select("*"),
      ]);

      const results = [
        profilesResult,
        availabilityResult,
        typesResult,
        linksResult,
        logsResult,
        currentCodeVersionResult,
        wageInformationResult,
      ];

      const firstError = results.find((result) => result.error)?.error;
      if (firstError) {
        toast.error(firstError.message);
      }

      setVolunteers(
        (profilesResult.data || []).filter(
          (profile) => profile.role !== "admin",
        ),
      );
      setAvailability(availabilityResult.data || []);
      setVolunteerTypes(typesResult.data || []);
      setLinks(linksResult.data || []);
      setLogs(logsResult.data || []);
      setCurrentCodeVersion(currentCodeVersionResult.data || null);
      setWageInformation(wageInformationResult.data || null);
    } catch (error) {
      console.error("Unable to load admin data:", error);
      toast.error(error.message || "Unable to load admin data");
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    volunteers,
    availability,
    volunteerTypes,
    links,
    logs,
    currentCodeVersion,
    wageInformation,
    loadData,
  };
}
