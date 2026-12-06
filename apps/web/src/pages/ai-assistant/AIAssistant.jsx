
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Bot,
  Send,
  Sparkles,
  Plus,
  UserRound,
  AlertCircle,
  Headset,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  LayoutDashboard,
  FileText,
  Pill,
  CalendarDays,
  Database,
  CheckCircle2,
  Info,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import "./AIAssistant.css";

const languageOptions = [
  { value: "en", label: "English", speech: "en-IN" },
  { value: "te", label: "తెలుగు", speech: "te-IN" },
  { value: "hi", label: "हिन्दी", speech: "hi-IN" },
];

const welcomeMessages = {
  en: "Hello! I'm MediVault AI. I can help you understand health information and use your MediVault account. How can I help you today?",
  te: "నమస్కారం! నేను MediVault AI. ఆరోగ్య సమాచారాన్ని అర్థం చేసుకోవడంలో మరియు MediVault ఉపయోగించడంలో మీకు సహాయం చేస్తాను.",
  hi: "नमस्ते! मैं MediVault AI हूँ। मैं स्वास्थ्य संबंधी जानकारी समझने और MediVault इस्तेमाल करने में आपकी मदद कर सकता हूँ।",
};

function HealthContextIndicator({ contextUsed }) {
  if (!contextUsed) return null;

  const {
    medicalRecords = 0,
    medicines = 0,
    appointments = 0,
    documentsAnalyzed = 0,
  } = contextUsed;

  const totalItems = medicalRecords + medicines + appointments;

  return (
    <div className="ai-health-context">
      <div className="ai-health-context-heading">
        <Database size={15} />
        <strong>Health data used</strong>
        <CheckCircle2 size={14} className="ai-context-check" />
      </div>

      {totalItems > 0 || documentsAnalyzed > 0 ? (
        <>
          <div className="ai-context-stats">
            <div className="ai-context-stat">
              <FileText size={15} />
              <span>{medicalRecords}</span>
              <small>Records</small>
            </div>

            <div className="ai-context-stat">
              <Pill size={15} />
              <span>{medicines}</span>
              <small>Medicines</small>
            </div>

            <div className="ai-context-stat">
              <CalendarDays size={15} />
              <span>{appointments}</span>
              <small>Appointments</small>
            </div>
          </div>

          {documentsAnalyzed > 0 && (
            <div className="ai-documents-analyzed">
              <CheckCircle2 size={14} />
              {documentsAnalyzed} uploaded document
              {documentsAnalyzed === 1 ? "" : "s"} analyzed
            </div>
          )}

          <p className="ai-context-note">
            Your personal MediVault data was provided as context for this
            response. The AI may use only the information relevant to
            your question.
          </p>
        </>
      ) : (
        <div className="ai-context-unavailable">
          <Info size={15} />
          No saved medical records, medicines, or appointments were
          available in the context provided for this response.
        </div>
      )}
    </div>
  );
}

function AIAssistant() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const initialLanguage = languageOptions.some(
    (item) => item.value === user?.preferredLanguage
  )
    ? user.preferredLanguage
    : "en";

  const [language, setLanguage] = useState(initialLanguage);

  const [messages, setMessages] = useState([
    {
      role: "model",
      text: welcomeMessages[initialLanguage],
      isWelcome: true,
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceReplies, setVoiceReplies] = useState(true);

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const mountedRef = useRef(true);

  const selectedLanguage =
    languageOptions.find((item) => item.value === language) ||
    languageOptions[0];

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      if (recognitionRef.current) {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;

        try {
          recognitionRef.current.stop();
        } catch {
          // Recognition may already be stopped.
        }
      }

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  const stopSpeaking = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  const speakText = (text) => {
    if (!voiceReplies || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = selectedLanguage.speech;
    utterance.rate = 0.95;
    utterance.pitch = 1;

    utterance.onstart = () => {
      if (mountedRef.current) setSpeaking(true);
    };

    utterance.onend = () => {
      if (mountedRef.current) setSpeaking(false);
    };

    utterance.onerror = () => {
      if (mountedRef.current) setSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  const sendMessage = async (eventOrText) => {
    if (typeof eventOrText !== "string") {
      eventOrText?.preventDefault();
    }

    const message =
      typeof eventOrText === "string"
        ? eventOrText.trim()
        : input.trim();

    if (!message || loading) return;

    setError("");
    setInput("");
    stopSpeaking();

    const conversationHistory = messages
      .filter((item) => !item.isWelcome)
      .map(({ role, text }) => ({ role, text }));

    setMessages((previous) => [
      ...previous,
      { role: "user", text: message },
    ]);

    setLoading(true);

    try {
      const response = await api.post("/ai/chat", {
        message,
        history: conversationHistory,
        language,
      });

      const reply = response.data?.reply;
      const contextUsed = response.data?.contextUsed || null;

      if (!reply || typeof reply !== "string") {
        throw new Error("MediVault AI returned an empty response.");
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "model",
          text: reply,
          contextUsed,
        },
      ]);

      speakText(reply);
    } catch (err) {
      if (err.response?.status === 401) {
        sessionStorage.removeItem("medivault_token");
        logout();
        navigate("/", { replace: true });
        return;
      }

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to connect to MediVault AI. Please try again."
      );
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Recognition may already be stopped.
      }
    }

    setListening(false);
  };

  const startListening = () => {
    setError("");

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(
        "Voice input is not supported in this browser. Please use Chrome and allow microphone access."
      );
      return;
    }

    if (loading) return;

    stopSpeaking();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore an already stopped instance.
      }
    }

    const recognition = new SpeechRecognition();

    recognition.lang = selectedLanguage.speech;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      if (mountedRef.current) setListening(true);
    };

    recognition.onresult = (event) => {
      const result = event.results[event.results.length - 1];
      const transcript = result?.[0]?.transcript || "";

      if (result?.isFinal && transcript.trim()) {
        setInput(transcript.trim());
        sendMessage(transcript.trim());
      } else {
        setInput(transcript);
      }
    };

    recognition.onerror = (event) => {
      if (!mountedRef.current) return;

      setListening(false);

      if (event.error === "not-allowed") {
        setError(
          "Microphone permission is blocked. Allow microphone access in your browser settings."
        );
      } else if (
        event.error !== "no-speech" &&
        event.error !== "aborted"
      ) {
        setError(`Voice input error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      if (mountedRef.current) setListening(false);
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      setListening(false);
      setError("Could not start the microphone. Please try again.");
    }
  };

  const startNewChat = () => {
    stopListening();
    stopSpeaking();

    setMessages([
      {
        role: "model",
        text: welcomeMessages[language],
        isWelcome: true,
      },
    ]);

    setInput("");
    setError("");
  };

  const changeLanguage = (nextLanguage) => {
    stopListening();
    stopSpeaking();
    setLanguage(nextLanguage);

    setMessages([
      {
        role: "model",
        text: welcomeMessages[nextLanguage],
        isWelcome: true,
      },
    ]);
  };

  return (
    <div className="ai-page">
      <header className="ai-header">
        <div className="ai-header-left">
          <button
            type="button"
            className="ai-back-button"
            onClick={() => navigate("/dashboard")}
            aria-label="Back to dashboard"
            title="Back to dashboard"
          >
            <ArrowLeft size={20} />
          </button>

          <div className="ai-brand-icon">
            <Headset size={24} />
          </div>

          <div className="ai-header-info">
            <h2>MediVault AI</h2>
            <span>
              <span className="ai-online-dot" />
              Your personal health assistant
            </span>
          </div>
        </div>

        <nav className="ai-navigation" aria-label="Main navigation">
          <button
            type="button"
            className="ai-nav-link"
            onClick={() => navigate("/dashboard")}
          >
            <LayoutDashboard size={17} />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            className="ai-nav-link active"
            aria-current="page"
          >
            <Headset size={17} />
            <span>Help &amp; Support</span>
          </button>
        </nav>

        <button
          type="button"
          className="ai-new-chat"
          onClick={startNewChat}
          title="Start a new conversation"
        >
          <Plus size={18} />
          <span>New chat</span>
        </button>
      </header>

      <main className="ai-main">
        <section className="ai-chat-container">
          <div className="ai-chat-toolbar">
            <div className="ai-heading-copy">
              <span className="ai-section-label">
                YOUR HEALTH COMPANION
              </span>
              <h1>How can I help you today?</h1>
              <p>
                Type or speak in the language you're comfortable with.
              </p>
            </div>

            <label className="ai-language-control">
              <span>Language</span>
              <select
                value={language}
                onChange={(event) => changeLanguage(event.target.value)}
                disabled={loading}
              >
                {languageOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="ai-voice-toolbar">
            <button
              type="button"
              className={`ai-voice-toggle ${
                voiceReplies ? "enabled" : ""
              }`}
              onClick={() => {
                if (voiceReplies) stopSpeaking();
                setVoiceReplies((previous) => !previous);
              }}
            >
              {voiceReplies ? (
                <Volume2 size={17} />
              ) : (
                <VolumeX size={17} />
              )}
              {voiceReplies ? "Voice replies on" : "Voice replies off"}
            </button>

            <span className="ai-voice-hint">
              {listening
                ? "Listening... Speak now"
                : speaking
                  ? "MediVault AI is speaking"
                  : "Microphone input and spoken replies"}
            </span>
          </div>

          <div className="ai-messages">
            {messages.map((message, index) => (
              <div
                key={`${index}-${message.role}`}
                className={`ai-message-row ${
                  message.role === "user" ? "user-message-row" : ""
                }`}
              >
                <div
                  className={`ai-message-avatar ${
                    message.role === "user" ? "user-avatar" : ""
                  }`}
                >
                  {message.role === "user" ? (
                    <UserRound size={19} />
                  ) : (
                    <Bot size={20} />
                  )}
                </div>

                <div
                  className={`ai-message ${
                    message.role === "user"
                      ? "user-message"
                      : "assistant-message"
                  }`}
                >
                  <span className="ai-message-name">
                    {message.role === "user" ? "You" : "MediVault AI"}
                  </span>

                  <p>{message.text}</p>

                  {message.role === "model" && !message.isWelcome && (
                    <>
                      <HealthContextIndicator
                        contextUsed={message.contextUsed}
                      />

                      <button
                        type="button"
                        className="ai-read-aloud"
                        onClick={() => speakText(message.text)}
                      >
                        <Volume2 size={15} />
                        Read aloud
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="ai-message-row">
                <div className="ai-message-avatar">
                  <Bot size={20} />
                </div>

                <div className="ai-message assistant-message">
                  <span className="ai-message-name">MediVault AI</span>
                  <div className="ai-typing">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {error && (
            <div className="ai-error" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {speaking && (
            <div className="ai-speaking-row">
              <span>
                <Volume2 size={15} />
                MediVault AI is speaking
              </span>
              <button
                type="button"
                className="ai-stop-speaking"
                onClick={stopSpeaking}
              >
                <VolumeX size={15} />
                Stop
              </button>
            </div>
          )}

          <form className="ai-input-area" onSubmit={sendMessage}>
            <input
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Type your question or use the microphone..."
              disabled={loading}
              maxLength={4000}
              aria-label="Your message"
            />

            <button
              type="button"
              className={`ai-mic-button ${
                listening ? "is-listening" : ""
              }`}
              onClick={listening ? stopListening : startListening}
              disabled={loading}
              aria-label={listening ? "Stop listening" : "Start voice input"}
              title={listening ? "Stop listening" : "Speak to MediVault"}
            >
              {listening ? <MicOff size={20} /> : <Mic size={20} />}
            </button>

            <button
              type="submit"
              className="ai-send-button"
              disabled={!input.trim() || loading}
              aria-label="Send message"
              title="Send message"
            >
              <Send size={19} />
            </button>
          </form>

          <p className="ai-disclaimer">
            <Sparkles size={14} />
            <span>
              MediVault AI provides general health information, not medical
              diagnosis or treatment. Consult a qualified healthcare
              professional for medical decisions.
            </span>
          </p>
        </section>
      </main>
    </div>
  );
}

export default AIAssistant;
