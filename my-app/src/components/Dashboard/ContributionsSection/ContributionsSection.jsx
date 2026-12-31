import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import { supabase } from "../../../supabaseClient";
import { useAuth } from "../../../context/AuthContext";

import ActivityLogForm from "./ActivityLogForm";
import ActivityLogList from "./ActivityLogList";
import ContributionSummary from "./ContributionSummary";

function ContributionsSection() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();

  const [activityTypes, setActivityTypes] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingLog, setEditingLog] = useState(null);

  const loadContributions = useCallback(async () => {
    if (!user?.id) return;

    setLoading(true);
    try {
      const { data: types, error: typesError } = await supabase
        .from("volunteer_activity_types")
        .select("id, activity, hourly_rate, active, slug_english, slug_french")
        .eq("active", true)
        .order("activity");

      if (typesError) throw typesError;

      const { data: entries, error: entriesError } = await supabase
        .from("volunteer_activity_logs")
        .select(
          "id, activity_type_id, activity_date, duration_minutes, hourly_rate, description, volunteer_id",
        )
        .eq("volunteer_id", user.id)
        .order("activity_date", { ascending: false });

      if (entriesError) throw entriesError;

      setActivityTypes(types ?? []);
      setLogs(
        (entries ?? []).map((entry) => {
          const type = types?.find((t) => t.id === entry.activity_type_id);
          return {
            ...entry,
            activity: type?.activity ?? null,
            activity_slug:
              i18n.language === "fr"
                ? (type?.slug_french ?? type?.slug_english ?? null)
                : (type?.slug_english ?? type?.slug_french ?? null),
          };
        }),
      );
    } catch (error) {
      console.error("Error loading contributions:", error);
      toast.error(t("contributions_load_error"));
    } finally {
      setLoading(false);
    }
  }, [user?.id, t]);

  useEffect(() => {
    loadContributions();
  }, [loadContributions]);

  const totalMinutes = useMemo(
    () =>
      logs.reduce(
        (total, entry) => total + Number(entry.duration_minutes || 0),
        0,
      ),
    [logs],
  );

  const totalValue = useMemo(
    () =>
      logs.reduce(
        (total, entry) =>
          total +
          (Number(entry.duration_minutes || 0) / 60) *
            Number(entry.hourly_rate || 0),
        0,
      ),
    [logs],
  );

  const handleAddClick = () => {
    setEditingLog(null);
    setShowForm((current) => !current);
  };

  const handleEdit = (entry) => {
    setEditingLog(entry);
    setShowForm(true);
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingLog(null);
  };

  const handleSave = async (formValues) => {
    if (!user?.id) return;

    setSaving(true);
    try {
      const selectedType = activityTypes.find(
        (type) => type.id === Number(formValues.activity_type_id),
      );

      if (!selectedType) {
        throw new Error("Please select a valid activity type.");
      }

      // Preserve the original rate when editing an entry of the same activity.
      // This keeps historical contribution values stable if rates later change.
      const rate =
        editingLog &&
        Number(editingLog.activity_type_id) === Number(selectedType.id)
          ? Number(editingLog.hourly_rate)
          : Number(selectedType.hourly_rate);

      const payload = {
        activity_type_id: selectedType.id,
        activity_date: formValues.activity_date,
        duration_minutes: Number(formValues.duration_minutes),
        hourly_rate: rate,
        description: formValues.description.trim() || null,
      };

      let result;
      if (editingLog) {
        result = await supabase
          .from("volunteer_activity_logs")
          .update(payload)
          .eq("id", editingLog.id)
          .eq("volunteer_id", user.id);
      } else {
        result = await supabase.from("volunteer_activity_logs").insert({
          ...payload,
          volunteer_id: user.id,
        });
      }

      if (result.error) throw result.error;

      toast.success(t("contributions_saved"));
      handleCancel();
      await loadContributions();
    } catch (error) {
      console.error("Error saving contribution:", error);
      toast.error(t("contributions_save_error"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (entry) => {
    const confirmed = window.confirm(t("contributions_confirm_delete"));
    if (!confirmed) return;

    try {
      const { error } = await supabase
        .from("volunteer_activity_logs")
        .delete()
        .eq("id", entry.id)
        .eq("volunteer_id", user.id);

      if (error) throw error;

      toast.success(t("contributions_deleted"));
      setLogs((current) => current.filter((item) => item.id !== entry.id));
      if (editingLog?.id === entry.id) handleCancel();
    } catch (error) {
      console.error("Error deleting contribution:", error);
      toast.error(t("contributions_delete_error"));
    }
  };

  return (
    <section className="light-box margin-top">
      <div className="two-wide-grid">
        <p className="font-medium">{t("my_contributions")}</p>
        <button
          type="button"
          className="contributions-add-button left-align-item-mobile"
          onClick={handleAddClick}
          aria-label={
            showForm ? t("contributions_close_form") : t("contributions_add")
          }
          aria-expanded={showForm}
        >
          <div className="button-icon">
            {showForm || editingLog ? "×" : "+"}
          </div>
        </button>
      </div>

      {showForm && (
        <ActivityLogForm
          activityTypes={activityTypes}
          initialEntry={editingLog}
          saving={saving}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      )}

      {loading ? (
        <p className="contributions-muted">{t("loading")}</p>
      ) : (
        <>
          <ContributionSummary
            totalMinutes={totalMinutes}
            totalValue={totalValue}
          />
          <ActivityLogList
            logs={logs}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        </>
      )}
    </section>
  );
}

export default ContributionsSection;
