import { useState, useEffect } from "react";
import styles from "./App.module.css";
import { ReactTransliterate } from "react-transliterate";
import "react-transliterate/dist/index.css";
import ReactMarkdown from "react-markdown";

function App() {
  const [text, setText] = useState("");
  const [model_name, setModel_name] = useState("");
  const [targetLang, setTargetLang] = useState("Hindi");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState("");
  const [copied, setCopied] = useState(false);
  const [sanskritTyping, setSanskritTyping] = useState(true);

  const LanguageButton = ["Hindi", "English", "Hinglish", "Sanskrit"];

  {
    /*    it will actually fetch the response from the server*/
  }
  const [darkMode, setDarkMode] = useEffect(
    () => localStorage.getItem("theme") === "dark",
  );

  useEffect(() => {
    localStorage.setItem("theme", darkMode ? "dark" : "light");
    document.body.style.backgroundColor = darkMode ? "#0f172a" : "#f8fafc";
  }, [darkMode]);

  const translateText = async (e) => {
    if (e) e.preventDefault();
    if (!text.trim()) {
      setError("Please, Write something to translate");
      return;
    }
    setError("");
    setLoading(true);
    setCopied(false);
    setResult("");
    setModel_name("");

    try {
      const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000";
      const response = await fetch(`${API_URL}/translate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: text, target_lang: targetLang }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error || "We are unable to get response from server",
        );
      }
      setResult(data.result);
      if (data.model_used) setModel_name(data.model_used);
    } catch (e) {
      setError(
        e.message === "Failed to fetch"
          ? "Server is off. Please run backend file!"
          : e.message,
      );
    } finally {
      setLoading(false);
    }
  };

  {
    /* for enable copy the result*/
  }
  const forCopy = () => {
    if (!result) {
      return;
    }
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  {
    /* after click on ❌*/
  }
  const toClear = () => {
    setError("");
    setModel_name("");
    setResult("");
    setText("");
  };
  return (
    <>
      <center className={`${styles.outerShell} ${darkMode ? styles.dark : ""}`}>
        <button
          type="button"
          className={styles.themeToggle}
          onClick={() => setDarkMode(!darkMode)}
        >
          {darkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
        </button>
        <div className={styles.leftPart}>
          <button
            className={styles.toggleButton}
            onClick={() => setSanskritTyping(!sanskritTyping)}
          >
            {sanskritTyping ? "🕉️ Sanskrit Typing: ON" : "🔤 Normal Typing: ON"}
          </button>

          {text && (
            <button
              type="button"
              className={styles.cross}
              title="Clear Text"
              onClick={toClear}
            >
              ✕
            </button>
          )}
          <h2>Input Box</h2>
          {sanskritTyping ? (
            <ReactTransliterate
              renderComponent={(props) => (
                <textarea
                  {...props}
                  rows="6"
                  className={styles.textArea}
                  placeholder="Type in English to get Sanskrit (e.g., namaste)..."
                ></textarea>
              )}
              value={text}
              onChangeText={(newText) => setText(newText)}
              lang="sa"
            ></ReactTransliterate>
          ) : (
            <textarea
              rows="6"
              className={styles.textArea}
              value={text}
              placeholder="Type directly in English, Hindi, or Hinglish..."
              onChange={(e) => {
                setText(e.target.value);
              }}
            ></textarea>
          )}
          <div className={styles.languageSection}>
            {LanguageButton.map((lang) => (
              <button
                type="button"
                key={lang}
                onClick={() => {
                  setTargetLang(lang);
                }}
              >
                {lang === "Hindi" ? "Hindi (हिंदी)" : lang}
              </button>
            ))}
          </div>

          <button
            className={`${styles.submitButton} ${loading ? styles.lodingDisabled : ""}`}
            onClick={translateText}
            disabled={loading}
          >
            {loading ? "Translating..." : "Click To Translate"}
          </button>
        </div>

        <div className={styles.rightPart}>
          {result && (
            <button
              type="button"
              onClick={forCopy}
              className={styles.copyButton}
            >
              {copied ? "✅ Copied" : "📋 Copy"}
            </button>
          )}
          <h2>Output Box</h2>
          {/*  when loading is in process*/}
          {loading && (
            <div className={styles.resultArea}>
              AI is understanding the sentence...
            </div>
          )}
          {/*  when loading is complete but error occured */}
          {!loading && error && (
            <div className={styles.errorBox}>
              <strong>⚠️ Error:</strong> {error}
            </div>
          )}
          {/* when loading is complete, error is not occured and result is sent by server*/}
          {!loading && !error && result && (
            <div className={styles.resultText}>
              {" "}
              <ReactMarkdown>{result}</ReactMarkdown>
            </div>
          )}
          {/*  when user open website*/}
          {!loading && !error && !result && (
            <div>
              Your translation, word meanings, and grammar details will appear
              here.
            </div>
          )}
        </div>
        {model_name && (
          <span className={styles.modelUsed}>{`Powered by ${model_name}`}</span>
        )}
      </center>
    </>
  );
}
export default App;
