import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import { supabase } from "../../supabaseClient";
import { useAuth } from "../../context/AuthContext";

// Add one year to the date the user signed the code of conduct
function addOneYear(dateString) {
  const d = new Date(dateString);
  d.setFullYear(d.getFullYear() + 1);
  return d;
}

function CodeOfConduct() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();

  const [latest, setLatest] = useState(null);
  const [signature, setSignature] = useState(null);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);

  const lang = i18n.language?.startsWith("fr") ? "fr" : "en";

  // Fetch latest published version and user's signature
  useEffect(() => {
    if (!user?.id) return;

    let cancelled = false;

    const fetchData = async () => {
      setLoading(true);

      const { data: version, error: versionError } = await supabase
        .from("code_of_conduct_versions")
        .select("*")
        .order("published_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (versionError) {
        console.error(versionError);
        toast.error(t("code_of_conduct_load_error"));
        if (!cancelled) setLoading(false);
        return;
      }

      if (cancelled) return;

      setLatest(version);

      if (!version) {
        setSignature(null);
        setLoading(false);
        return;
      }

      const { data: sig, error: sigError } = await supabase
        .from("code_of_conduct_signatures")
        .select("signed_at, version_id")
        .eq("profile_id", user.id)
        .order("signed_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (sigError) {
        console.error(sigError);
        toast.error(t("code_of_conduct_load_error"));
      }

      if (!cancelled) {
        setSignature(sigError ? null : sig);
        setLoading(false);
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [user?.id, t]);

  // Determine whether the volunteer needs to sign
  const renewalDate = signature ? addOneYear(signature.signed_at) : null;

  const expired = renewalDate && renewalDate <= new Date();

  const versionChanged =
    latest?.requires_resign && signature?.version_id !== latest?.id;

  const needsSignature = !signature || expired || versionChanged;

  // Get PDF URL from Supabase Storage
  const filePath = latest
    ? lang === "fr"
      ? latest.file_path_fr
      : latest.file_path_en
    : null;

  const pdfUrl = filePath
    ? supabase.storage.from("documents").getPublicUrl(filePath).data.publicUrl
    : null;

  const handleSign = async () => {
    if (!user?.id || !latest || !agreed) return;

    setSigning(true);

    const { data, error } = await supabase
      .from("code_of_conduct_signatures")
      .insert({
        profile_id: user.id,
        version_id: latest.id,
      })
      .select("signed_at, version_id")
      .single();

    if (error) {
      console.error(error);
      toast.error(t("code_of_conduct_sign_error"));
    } else {
      setSignature(data);
      setAgreed(false);
      toast.success(t("code_of_conduct_signed"));
    }

    setSigning(false);
  };

  const fmt = (d) =>
    new Date(d).toLocaleDateString(i18n.language, {
      dateStyle: "long",
    });

  if (loading) {
    return (
      <div className="light-box">
        <p>{t("loading")}</p>
      </div>
    );
  }

  return (
    <div className="light-box">
      <h2>{t("code_of_conduct")}</h2>

      {!latest ? (
        <p>{t("code_of_conduct_not_available")}</p>
      ) : (
        <>
          <p className="light-font">
            {t("current_version")} {latest.version_label}
          </p>

          {pdfUrl && (
            <div className="conduct-document">
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="open-link"
              >
                <span>📄</span>
                {t("code_of_conduct_view")}
                <span>↗</span>
              </a>
            </div>
          )}

          {signature && !needsSignature && (
            <div className="margin-top conduct-signing pad-top">
              <h2>{t("code_of_conduct_signature_info")}</h2>

              <p>
                {t("code_of_conduct_last_signed")}
                {fmt(signature.signed_at)}
              </p>

              <p>
                {t("code_of_conduct_next_renewal")}
                {fmt(renewalDate)}
              </p>
            </div>
          )}

          {needsSignature ? (
            <div className="conduct-signing margin-top pad-top">
              <p>{t("code_of_conduct_sign_required")}</p>

              <label className="conduct-checkbox">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                />
                {t("code_of_conduct_agree")}
              </label>

              <button
                className="button"
                disabled={!agreed || signing || !pdfUrl}
                onClick={handleSign}
              >
                {signing ? t("loading") : t("code_of_conduct_sign")}
              </button>
            </div>
          ) : (
            <p className="conduct-current">✓ {t("code_of_conduct_current")}</p>
          )}
        </>
      )}
    </div>
  );
}

export default CodeOfConduct;
