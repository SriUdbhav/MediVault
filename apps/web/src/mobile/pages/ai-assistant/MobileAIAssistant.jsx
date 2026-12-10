
import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  AlertCircle,
  Languages,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  HeartPulse,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Plus,
  X,
} from "lucide-react";
import api from "../../../services/api";
import "./MobileAIAssistant.css";

const LANGUAGES = [
  { code: "en", label: "English", speech: "en-IN", native: "English" },
  { code: "te", label: "తెలుగు", speech: "te-IN", native: "తెలుగు" },
  { code: "hi", label: "हिन्दी", speech: "hi-IN", native: "हिन्दी" },
];

const INITIAL_MESSAGE = {
  role: "model",
  text: "Hello! I'm your MediVault AI health assistant. I can help you understand your saved medical records, medicines and appointments. What would you like to know?",
  time: new Date(),
};

const SpeechRecognition =
  typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

function formatTime(value) {
  return new Date(value || Date.now()).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MobileAIAssistant() {
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [language, setLanguage] = useState("en");
  const [listening, setListening] = useState(false);
  const [speakingMessage, setSpeakingMessage] = useState(null);
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);

  const conversationRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);
  const voiceBaseRef = useRef("");

  const selectedLanguage =
    LANGUAGES.find((item) => item.code === language) || LANGUAGES[0];

  // Keep the latest message visible.
  useEffect(() => {
    const container = conversationRef.current;
    if (!container) return;

    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading, error]);

  // Clean up browser speech features when leaving the page.
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Recognition may already have stopped.
      }

      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function resizeComposer() {
    const textarea = inputRef.current;
    if (!textarea) return;

    textarea.style.height = "40px";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  }

  function handleInputChange(event) {
    setInput(event.target.value);

    requestAnimationFrame(() => {
      resizeComposer();
    });
  }

  function resetComposer() {
    if (inputRef.current) {
      inputRef.current.style.height = "40px";
    }
  }

  function stopListening() {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore if recognition is already stopped.
    }

    setListening(false);
  }

  function changeLanguage(nextLanguage) {
    if (nextLanguage === language) {
      setShowLanguageMenu(false);
      return;
    }

    stopListening();

    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setSpeakingMessage(null);
    }

    setLanguage(nextLanguage);
    setShowLanguageMenu(false);
  }

  function toggleVoiceInput() {
    if (listening) {
      stopListening();
      return;
    }

    if (!SpeechRecognition) {
      setError(
        "Voice input is not supported in this browser. Please use Chrome or type your question."
      );
      return;
    }

    setError("");
    voiceBaseRef.current = input.trim();

    try {
      const recognition = new SpeechRecognition();

      recognition.lang = selectedLanguage.speech;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setListening(true);
      };

      recognition.onresult = (event) => {
        // Rebuild the transcript from the complete result list.
        // This prevents interim results from being appended repeatedly.
        let transcript = "";

        for (let i = 0; i < event.results.length; i += 1) {
          transcript += event.results[i][0].transcript;
        }

        const base = voiceBaseRef.current.trim();
        const spokenText = transcript.trim();

        setInput(
          base && spokenText
            ? `${base} ${spokenText}`
            : base || spokenText
        );

        requestAnimationFrame(() => {
          resizeComposer();
        });
      };

      recognition.onerror = (event) => {
        if (event.error !== "aborted") {
          setError(
            event.error === "not-allowed"
              ? "Microphone access was denied. Allow microphone permission in your browser settings."
              : "Voice input could not start. Please try again or type your question."
          );
        }

        setListening(false);
      };

      recognition.onend = () => {
        setListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setListening(false);
      setError("Unable to start voice input. Please try again.");
    }
  }

  function toggleReadAloud(message, index) {
    if (
      typeof window === "undefined" ||
      !window.speechSynthesis ||
      !window.SpeechSynthesisUtterance
    ) {
      setError("Read aloud is not supported in this browser.");
      return;
    }

    if (speakingMessage === index) {
      window.speechSynthesis.cancel();
      setSpeakingMessage(null);
      return;
    }

    window.speechSynthesis.cancel();

    // AI replies are in English, so use an English voice.
    const utterance = new window.SpeechSynthesisUtterance(message.text);
    utterance.lang = "en-IN";
    utterance.rate = 0.95;

    utterance.onstart = () => setSpeakingMessage(index);
    utterance.onend = () => setSpeakingMessage(null);
    utterance.onerror = () => setSpeakingMessage(null);

    setSpeakingMessage(index);
    window.speechSynthesis.speak(utterance);
  }

  async function sendMessage(event) {
    event.preventDefault();

    const message = input.trim();
    if (!message || loading) return;

    stopListening();

    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setSpeakingMessage(null);
    }

    const history = messages
      .filter((item) => item.role === "user" || item.role === "model")
      .slice(-20)
      .map(({ role, text }) => ({ role, text }));

    setMessages((previous) => [
      ...previous,
      { role: "user", text: message, time: new Date() },
    ]);

    setInput("");
    resetComposer();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/ai/chat", {
        message,
        history,
        language: "en",
      });

      if (!response.data?.reply) {
        throw new Error("No response received from MediVault AI.");
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "model",
          text: response.data.reply,
          time: new Date(),
        },
      ]);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to connect to the AI assistant."
      );
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function newChat() {
    if (loading) return;

    stopListening();

    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setSpeakingMessage(null);
    }

    setMessages([
      {
        ...INITIAL_MESSAGE,
        time: new Date(),
      },
    ]);

    setError("");
    setInput("");
    setShowLanguageMenu(false);
    resetComposer();
    inputRef.current?.focus();
  }

  return (
    <main className="mobile-ai">
      <header className="mobile-ai-header">
        <div className="mobile-ai-brand">
          <div className="mobile-ai-avatar">
            <HeartPulse size={21} />
            <span className="mobile-ai-avatar-sparkle">
              <Sparkles size={10} />
            </span>
          </div>

          <div className="mobile-ai-heading">
            <span className="mobile-ai-eyebrow">MEDIVAULT INTELLIGENCE</span>
            <h1>AI Health Assistant</h1>
            <p>
              <span className="mobile-ai-status-dot" />
              Your personal health companion
            </p>
          </div>
        </div>

        <button
          type="button"
          className="mobile-ai-new"
          onClick={newChat}
          disabled={loading}
          aria-label="Start new chat"
          title="New chat"
        >
          <Plus size={19} />
        </button>
      </header>

      <div className="mobile-ai-toolbar">
        <div className="mobile-ai-language-wrap">
          <button
            type="button"
            className={`mobile-ai-language ${
              showLanguageMenu ? "is-open" : ""
            }`}
            onClick={() => setShowLanguageMenu((value) => !value)}
            aria-expanded={showLanguageMenu}
            aria-haspopup="true"
          >
            <Languages size={15} />
            <span>{selectedLanguage.label}</span>
            <span className="mobile-ai-language-chevron">⌄</span>
          </button>

          {showLanguageMenu && (
            <>
              <button
                type="button"
                className="mobile-ai-menu-dismiss"
                aria-label="Close language menu"
                onClick={() => setShowLanguageMenu(false)}
              />

              <div className="mobile-ai-language-menu">
                <span className="mobile-ai-menu-title">
                  VOICE INPUT LANGUAGE
                </span>

                {LANGUAGES.map((item) => (
                  <button
                    type="button"
                    key={item.code}
                    className={language === item.code ? "selected" : ""}
                    onClick={() => changeLanguage(item.code)}
                  >
                    <span>{item.native}</span>
                    <span>{item.label}</span>

                    {language === item.code && (
                      <span className="mobile-ai-language-check">✓</span>
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="mobile-ai-toolbar-note">
          <ShieldCheck size={13} />
          <span>Private health chat</span>
        </div>
      </div>

      <section
        className="mobile-ai-conversation"
        ref={conversationRef}
        aria-live="polite"
        aria-label="Chat messages"
      >
        {messages.length === 1 && (
          <div className="mobile-ai-welcome">
            <div className="mobile-ai-welcome-icon">
              <MessageCircle size={20} />
            </div>

            <span className="mobile-ai-welcome-label">
              WELCOME TO MEDIVAULT AI
            </span>

            <h2>How can I help with your health today?</h2>

            <p>
              Ask about your saved medical records, medicines or appointments.
            </p>

            <div className="mobile-ai-suggestions">
              <button
                type="button"
                onClick={() =>
                  setInput("Help me understand my latest medical report.")
                }
              >
                <span>Understand my medical report</span>
                <ArrowUp size={14} />
              </button>

              <button
                type="button"
                onClick={() =>
                  setInput("Show me information about my medicines.")
                }
              >
                <span>Review my medicines</span>
                <ArrowUp size={14} />
              </button>

              <button
                type="button"
                onClick={() =>
                  setInput("Help me check my upcoming appointments.")
                }
              >
                <span>Check my appointments</span>
                <ArrowUp size={14} />
              </button>
            </div>
          </div>
        )}

        {messages.map((item, index) => (
          <article
            key={`${index}-${item.role}`}
            className={`mobile-ai-message ${
              item.role === "user" ? "user-message" : "bot-message"
            }`}
          >
            {item.role === "model" && (
              <div className="mobile-ai-message-avatar">
                <Sparkles size={15} />
              </div>
            )}

            <div className="mobile-ai-message-content">
              {item.role === "model" && (
                <div className="mobile-ai-message-meta">
                  <span className="mobile-ai-sender">MediVault AI</span>
                  <span className="mobile-ai-message-time">
                    {formatTime(item.time)}
                  </span>
                </div>
              )}

              <div className="mobile-ai-bubble">{item.text}</div>

              {item.role === "user" && (
                <span className="mobile-ai-user-time">
                  {formatTime(item.time)}
                </span>
              )}

              {item.role === "model" && (
                <button
                  type="button"
                  className={`mobile-ai-read-button ${
                    speakingMessage === index ? "is-speaking" : ""
                  }`}
                  onClick={() => toggleReadAloud(item, index)}
                  aria-label={
                    speakingMessage === index
                      ? "Stop reading response"
                      : "Read response aloud"
                  }
                >
                  {speakingMessage === index ? (
                    <VolumeX size={14} />
                  ) : (
                    <Volume2 size={14} />
                  )}

                  <span>
                    {speakingMessage === index ? "Stop" : "Listen"}
                  </span>
                </button>
              )}
            </div>
          </article>
        ))}

        {loading && (
          <div className="mobile-ai-typing">
            <div className="mobile-ai-message-avatar">
              <Sparkles size={15} />
            </div>

            <div className="mobile-ai-typing-content">
              <span>MediVault AI is thinking</span>

              <div className="mobile-ai-dots">
                <i />
                <i />
                <i />
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mobile-ai-error" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <X size={15} />
            </button>
          </div>
        )}
      </section>

      <footer className="mobile-ai-bottom">
        <div className="mobile-ai-disclaimer">
          <ShieldCheck size={13} />
          <span>
            AI provides general information, not a medical diagnosis or
            prescription.
          </span>
        </div>

        {listening && (
          <div className="mobile-ai-recording">
            <span className="mobile-ai-recording-pulse" />
            Listening in {selectedLanguage.label}

            <button type="button" onClick={stopListening}>
              Stop
            </button>
          </div>
        )}

        <form className="mobile-ai-composer" onSubmit={sendMessage}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={handleInputChange}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Ask MediVault anything..."
            maxLength={4000}
            rows={1}
            disabled={loading}
            aria-label="Enter your health question"
          />

          <button
            type="button"
            className={`mobile-ai-mic ${listening ? "is-listening" : ""}`}
            onClick={toggleVoiceInput}
            disabled={loading}
            aria-label={listening ? "Stop voice input" : "Start voice input"}
            title={`Voice input (${selectedLanguage.label})`}
          >
            {listening ? <MicOff size={18} /> : <Mic size={18} />}
          </button>

          <button
            type="submit"
            className="mobile-ai-send"
            disabled={!input.trim() || loading}
            aria-label="Send message"
          >
            <ArrowUp size={20} />
          </button>
        </form>
      </footer>
    </main>
  );
}
