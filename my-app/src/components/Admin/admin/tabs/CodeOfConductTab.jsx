import { useState } from "react";
import { toast } from "react-toastify";
import { supabase } from "../../../../supabaseClient";

const FOLDER = "code_of_conduct";

async function uploadPdf(file, lang, stamp) {
  const path = `${FOLDER}/${stamp}-${lang}.pdf`;
  const { error } = await supabase.storage
    .from("documents")
    .upload(path, file, {
      contentType: "application/pdf",
      cacheControl: "3600",
      upsert: false,
    });
  if (error) throw error;
  return path;
}

function UpdateCodeOfConduct({ currentVersion }) {
  const [versionLabel, setVersionLabel] = useState("");
  const [fileEn, setFileEn] = useState(null);
  const [fileFr, setFileFr] = useState(null);
  const [requiresResign, setRequiresResign] = useState(true);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!versionLabel.trim() || !fileEn || !fileFr) return;

    setSaving(true);
    const uploaded = [];

    try {
      const stamp = Date.now();
      const en = await uploadPdf(fileEn, "en", stamp);
      uploaded.push(en);
      const fr = await uploadPdf(fileFr, "fr", stamp);
      uploaded.push(fr);

      const { error } = await supabase.from("code_of_conduct_versions").insert({
        version_label: versionLabel.trim(),
        file_path_en: en,
        file_path_fr: fr,
        requires_resign: requiresResign,
        // published_at: let the column default to now()
      });
      if (error) throw error;

      toast.success("New code of conduct published");
      setVersionLabel("");
      setFileEn(null);
      setFileFr(null);
      e.target.reset();
    } catch (err) {
      console.error(err);

      // Roll back orphaned files if the DB insert (or second upload) failed
      if (uploaded.length) {
        await supabase.storage.from("documents").remove(uploaded);
      }
      toast.error("Upload failed");
    } finally {
      setSaving(false);
    }
  };

  const pdfOnly = (file) => {
    if (file && file.type !== "application/pdf") {
      toast.error("Please select a PDF");
      return null;
    }
    return file;
  };

  return (
    <form className="light-box admin-form" onSubmit={handleSubmit}>
      <h2>Publish new Code of Conduct</h2>

      {currentVersion ? (
        <p className="light-font">
          Current version: {currentVersion.version_label}
        </p>
      ) : (
        <p className="light-font">No published version available.</p>
      )}

      <label>
        Version label
        <input
          type="text"
          value={versionLabel}
          className="form-input"
          onChange={(e) => setVersionLabel(e.target.value)}
          placeholder="e.g. 2027 v1"
          required
        />
      </label>

      <label>
        English PDF
        <input
          type="file"
          accept="application/pdf"
          className="form-input"
          onChange={(e) => setFileEn(pdfOnly(e.target.files[0]))}
          required
        />
      </label>

      <label>
        French PDF
        <input
          type="file"
          accept="application/pdf"
          className="form-input"
          onChange={(e) => setFileFr(pdfOnly(e.target.files[0]))}
          required
        />
      </label>

      <label className="conduct-checkbox">
        <input
          type="checkbox"
          checked={requiresResign}
          onChange={(e) => setRequiresResign(e.target.checked)}
        />
        Require all volunteers to re-sign
      </label>

      <button
        className="button left-align-item"
        disabled={saving}
        type="submit"
      >
        {saving ? "Uploading..." : "Publish"}
      </button>
    </form>
  );
}

export default UpdateCodeOfConduct;
