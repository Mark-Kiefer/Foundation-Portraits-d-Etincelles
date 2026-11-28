import { useState, useEffect, use } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { supabase } from "../supabaseClient";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "react-i18next";
import TranslationButton from "./TranslationButton";

function LoginPage() {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Check if there is a user already signed in and redirect
  useEffect(() => {
    if (!loading && user && profile) {
      if (profile.role === "admin") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    }
  }, [user, profile, loading, navigate]);

  // User log in logic
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Simple validation
    if (!email.includes("@")) {
      toast.error(`${t("email_invalid")}`);
      return;
    }

    if (password.trim() === "") {
      toast.error(`${t("password_invalid")}`);
      return;
    }

    // Connect to Database
    setLoginLoading(true);

    try {
      // 1. Authenticate user
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });

      console.log(error?.code, error?.status, error?.message);

      if (error) {
        toast.error(`${t("invalid_credentials")}`);
        return;
      }

      // 2. Retrieve user's profile
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, role, preferred_language")
        .eq("id", data.user.id)
        .single();

      if (profileError) {
        console.error("Profile retrieval error:", profileError);
        await supabase.auth.signOut();
        toast.error(`${t("error_retrieving_profile")}`);
        return;
      }

      // 3. Login successful
      toast.success(`${t("welcome")}, ${profile.full_name}!`);

      // 4. Navigate based on user role
      if (profile.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } catch (error) {
      console.error("Login error:", error);
      toast.error(`${t("error_general")}`);
    } finally {
      setLoginLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="header">
        <h2>{t("welcome")}!</h2>

        <TranslationButton />
      </div>

      <form onSubmit={handleSubmit} className="login-form">
        <label>
          {t("email")}
          <input
            type="text"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("email placeholder")}
          />
        </label>

        <label>
          {t("password")}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("password placeholder")}
          />
        </label>

        <button type="submit">{t("login")}</button>
      </form>
    </div>
  );
}

export default LoginPage;
