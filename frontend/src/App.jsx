import { useState, useEffect } from "react";
import styles from "./App.module.css";
import { ReactTransliterate } from "react-transliterate";
import "react-transliterate/dist/index.css";
import ReactMarkdown from "react-markdown";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:5000"
).replace(/\/$/, "");

function App() {
  const [text, setText] = useState("");
  const [model_name, setModel_name] = useState("");
  const [targetLang, setTargetLang] = useState("Hindi");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState("");
  const [copied, setCopied] = useState(false);
  const [sanskritTyping, setSanskritTyping] = useState(true);
  const [history, setHistory] = useState([]);

  const LanguageButton = ["Hindi", "English", "Hinglish", "Sanskrit"];

  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("theme") === "dark",
  );

  useEffect(() => {
    localStorage.setItem("theme", darkMode ? "dark" : "light");
    document.body.style.backgroundColor = darkMode ? "#0f172a" : "#f8fafc";
  }, [darkMode]);

  const fetchHistory = async () => {
    try {
      const resp = await fetch(`${API_URL}/history`);
      if (resp.ok) {
        const data = await resp.json();
        setHistory(data);
      }
    } catch (err) {
      console.error("Failed to load history:", err);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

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
      fetchHistory();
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

  const forCopy = () => {
    if (!result) {
      return;
    }
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toClear = () => {
    setError("");
    setModel_name("");
    setResult("");
    setText("");
    setCopied(false);
  };

  const openFromHistory = (item) => {
    setText(item.query);
    setTargetLang(item.target_lang);
    setResult(item.result);
    setModel_name(item.model_used || "");
    setError("");
    setCopied(false);
  };

  const deleteHistoryItem = async (id) => {
    try {
      const resp = await fetch(`${API_URL}/history/${id}`, {
        method: "DELETE",
      });
      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.error || "Could not delete history item");
      }
      setHistory((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const clearAllHistory = async () => {
    try {
      const resp = await fetch(`${API_URL}/history`, {
        method: "DELETE",
      });
      if (!resp.ok) {
        throw new Error("Could not clear history");
      }
      setHistory([]);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className={`${styles.outerShell} ${darkMode ? styles.dark : ""}`}>
      <button
        type="button"
        className={styles.themeToggle}
        onClick={() => setDarkMode(!darkMode)}
      >
        {darkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
      </button>

      <div className={styles.leftPart}>
        <button
          type="button"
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
              className={targetLang === lang ? styles.activeLang : ""}
              onClick={() => {
                setTargetLang(lang);
              }}
            >
              {lang === "Hindi" ? "Hindi (हिंदी)" : lang}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`${styles.submitButton} ${loading ? styles.lodingDisabled : ""}`}
          onClick={translateText}
          disabled={loading}
        >
          {loading ? "Translating..." : "Click To Translate"}
        </button>
      </div>

      <div className={styles.rightPart}>
        {result && (
          <button type="button" onClick={forCopy} className={styles.copyButton}>
            {copied ? "✅ Copied" : "📋 Copy"}
          </button>
        )}
        <h2>Output Box</h2>
        {loading && (
          <div className={styles.resultArea}>
            AI is understanding the sentence...
          </div>
        )}
        {!loading && error && (
          <div className={styles.errorBox}>
            <strong>⚠️ Error:</strong> {error}
          </div>
        )}
        {!loading && !error && result && (
          <div className={styles.resultText}>
            <ReactMarkdown>{result}</ReactMarkdown>
          </div>
        )}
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

      <div className={styles.historySection}>
        <div className={styles.historyHeader}>
          <h2>Recent History ({history.length})</h2>
          {history.length > 0 && (
            <button
              type="button"
              className={styles.clearHistoryBtn}
              onClick={clearAllHistory}
            >
              Clear All
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className={styles.emptyHistory}>
            No queries saved yet. Translate a sentence to see it here.
          </p>
        ) : (
          <ul className={styles.historyList}>
            {history.map((item) => (
              <li key={item.id} className={styles.historyItem}>
                <button
                  type="button"
                  className={styles.historyLoadBtn}
                  onClick={() => openFromHistory(item)}
                >
                  <span className={styles.historyQuery}>{item.query}</span>
                  <span className={styles.historyMeta}>
                    {item.target_lang} · {item.created_at}
                  </span>
                </button>
                <button
                  type="button"
                  className={styles.historyDeleteBtn}
                  title="Delete item"
                  onClick={() => deleteHistoryItem(item.id)}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default App;
