import { useTranslation } from "react-i18next";

function TranslationButton() {
  const { i18n } = useTranslation();

  return (
    <div className="language-toggle">
      <button
        className={i18n.language.startsWith("en") ? "active" : ""}
        onClick={() => i18n.changeLanguage("en")}
      >
        EN
      </button>

      <button
        className={i18n.language.startsWith("fr") ? "active" : ""}
        onClick={() => i18n.changeLanguage("fr")}
      >
        FR
      </button>
    </div>
  );
}

export default TranslationButton;
