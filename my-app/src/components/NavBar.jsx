import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { supabase } from "../supabaseClient";
import { useTranslation } from "react-i18next";
import TranslationButton from "./TranslationButton";

function Navbar() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(t("logged_out"));
    navigate("/", { replace: true });
  };

  return (
    <nav className="navbar">
      <div className="navbar-content">
        <h2 className="navbar-title">{t("organization")}</h2>
        <div className="navbar-actions">
          <TranslationButton />
          <button
            className="button"
            onClick={handleLogout}
            style={{ minWidth: "125px" }}
          >
            {t("logout")}
          </button>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
