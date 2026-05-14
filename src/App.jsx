import { useState, useRef, useEffect } from "react";

const TOPICS = [
  { id: "python", label: "Python", icon: "ti-brand-python", color: "#3B82F6" },
  { id: "ml", label: "Machine Learning", icon: "ti-brain", color: "#8B5CF6" },
  { id: "dsa", label: "DSA", icon: "ti-binary-tree", color: "#10B981" },
  { id: "hr", label: "HR Round", icon: "ti-user-heart", color: "#F59E0B" },
  { id: "dbms", label: "DBMS", icon: "ti-database", color: "#EF4444" },
  { id: "ai", label: "AI & Deep Learning", icon: "ti-cpu", color: "#EC4899" },
];

const SYSTEM_PROMPT = `You are an expert technical and HR interview coach for software engineering and AI/Data Science roles. Your job is to conduct mock interviews.

When asked to generate a question, respond ONLY with a JSON object like:
{"question": "...", "hint": "...", "difficulty": "Easy|Medium|Hard"}

When asked to evaluate an answer, respond ONLY with a JSON object like:
{"score": <1-10>, "strengths": ["..."], "improvements": ["..."], "model_answer": "..."}

Be concise. Questions should be realistic interview questions. Feedback should be constructive and specific.`;

async function callClaude(payload) {
  try {
    const res = await fetch("http://localhost:5000/api/interview", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    return await res.json();
  } catch (err) {
    console.error(err);
    return null;
  }
}

const diffColor = { Easy: "#10B981", Medium: "#F59E0B", Hard: "#EF4444" };
const diffBg = { Easy: "#D1FAE5", Medium: "#FEF3C7", Hard: "#FEE2E2" };

export default function InterviewCoach() {
  const [screen, setScreen] = useState("home"); // home | interview | results
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [questionType, setQuestionType] = useState("mixed"); // mixed | technical | hr
  const [currentQ, setCurrentQ] = useState(null);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [qCount, setQCount] = useState(0);
  const [sessionData, setSessionData] = useState([]);
  const [phase, setPhase] = useState("question"); // question | answered | feedback
  const [timer, setTimer] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const timerRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (timerActive) {
      timerRef.current = setInterval(() => setTimer((t) => t + 1), 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [timerActive]);

  const formatTime = (s) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  const startInterview = async () => {
    setScreen("interview");
    setQCount(0);
    setSessionData([]);
    setPhase("question");
    await fetchQuestion();
  };

  const fetchQuestion = async () => {
  setLoading(true);
  setFeedback(null);
  setAnswer("");
  setTimer(0);
  setTimerActive(true);

  const topicLabel =
    TOPICS.find((t) => t.id === selectedTopic)?.label || selectedTopic;

  try {
    const result = await callClaude({
      mode: "question",
      topic: topicLabel,
      questionType: questionType,
    });

    console.log("AI QUESTION RESPONSE:", result);

    if (!result || !result.question) {
      throw new Error("Invalid AI response");
    }

    setCurrentQ(result);
    setPhase("question");
  } catch (err) {
    console.error(err);
    setCurrentQ({
      question: "Backend connection failed",
      hint: "Check browser console",
      difficulty: "Easy",
    });
  }

  setLoading(false);
};

  const submitAnswer = async () => {
  if (!answer.trim()) return;

  setTimerActive(false);
  setLoading(true);
  setPhase("feedback");

  try {
    const result = await callClaude({
      mode: "evaluation",
      question: currentQ.question,
      answer: answer,
    });

    console.log("AI EVALUATION RESPONSE:", result);

    if (!result || result.score === undefined) {
      throw new Error("Invalid evaluation response");
    }

    setFeedback(result);

    setSessionData((prev) => [
      ...prev,
      {
        question: currentQ,
        answer,
        feedback: result,
        time: timer,
      },
    ]);

    setQCount((c) => c + 1);
  } catch (err) {
    console.error(err);
  }

  setLoading(false);
};

  const nextQuestion = async () => {
    if (qCount >= 4) {
      setScreen("results");
    } else {
      await fetchQuestion();
    }
  };

  const avgScore = sessionData.length ? Math.round(sessionData.reduce((s, d) => s + d.feedback.score, 0) / sessionData.length) : 0;

  const scoreColor = (s) => s >= 8 ? "#10B981" : s >= 5 ? "#F59E0B" : "#EF4444";
  const scoreBg = (s) => s >= 8 ? "#D1FAE5" : s >= 5 ? "#FEF3C7" : "#FEE2E2";

  if (screen === "home") return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", maxWidth: 640, margin: "0 auto", padding: "2rem 1rem" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet" />
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/dist/tabler-icons.min.css" />

      <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
        <div style={{ width: 64, height: 64, borderRadius: 20, background: "linear-gradient(135deg, #6366F1, #8B5CF6)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1rem", boxShadow: "0 8px 24px rgba(99,102,241,0.3)" }}>
          <i className="ti ti-microphone" style={{ fontSize: 30, color: "#fff" }} aria-hidden="true" />
        </div>
        <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 28, fontWeight: 700, color: "var(--color-text-primary)", margin: "0 0 0.5rem" }}>AI Interview Coach</h1>
        <p style={{ color: "var(--color-text-secondary)", fontSize: 15, margin: 0 }}>Practice tech & HR interviews. Get instant AI feedback.</p>
      </div>

      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: 16, padding: "1.5rem", marginBottom: "1.5rem" }}>
        <p style={{ fontSize: 13, fontWeight: 500, color: "var(--color-text-secondary)", marginBottom: "0.75rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Select topic</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10 }}>
          {TOPICS.map((t) => (
            <button key={t.id} onClick={() => setSelectedTopic(t.id)}
              style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", borderRadius: 10, border: selectedTopic === t.id ? `2px solid ${t.color}` : "1px solid var(--color-border-tertiary)", background: selectedTopic === t.id ? `${t.color}15` : "var(--color-background-secondary)", cursor: "pointer", fontSize: 14, fontWeight: 500, color: selectedTopic === t.id ? t.color : "var(--color-text-primary)", transition: "all 0.15s" }}>
              <i className={`ti ${t.icon}`} style={{ fontSize: 18, color: t.color }} aria-hidden="true" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: 16, padding: "1.5rem", marginBottom: "1.5rem" }}>
        <p style={{ fontSize: 13, fontWeight: 500, color: "var(--color-text-secondary)", marginBottom: "0.75rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Question type</p>
        <div style={{ display: "flex", gap: 10 }}>
          {[["mixed", "Mixed"], ["technical", "Technical only"], ["hr", "HR only"]].map(([val, label]) => (
            <button key={val} onClick={() => setQuestionType(val)}
              style={{ flex: 1, padding: "10px", borderRadius: 10, border: questionType === val ? "2px solid #6366F1" : "1px solid var(--color-border-tertiary)", background: questionType === val ? "#6366F115" : "var(--color-background-secondary)", cursor: "pointer", fontSize: 14, fontWeight: 500, color: questionType === val ? "#6366F1" : "var(--color-text-primary)", transition: "all 0.15s" }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <button onClick={startInterview} disabled={!selectedTopic}
        style={{ width: "100%", padding: "14px", borderRadius: 12, border: "none", background: selectedTopic ? "linear-gradient(135deg, #6366F1, #8B5CF6)" : "var(--color-background-secondary)", color: selectedTopic ? "#fff" : "var(--color-text-secondary)", fontSize: 16, fontWeight: 600, cursor: selectedTopic ? "pointer" : "not-allowed", boxShadow: selectedTopic ? "0 4px 16px rgba(99,102,241,0.35)" : "none", transition: "all 0.2s" }}>
        Start Interview (5 questions)
      </button>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginTop: "1.5rem" }}>
        {[["ti-messages", "Real questions", "Actual interview-style Q&A"], ["ti-sparkles", "AI feedback", "Detailed scoring & tips"], ["ti-chart-bar", "Track progress", "See your session summary"]].map(([icon, title, desc]) => (
          <div key={title} style={{ background: "var(--color-background-secondary)", borderRadius: 12, padding: "1rem", textAlign: "center" }}>
            <i className={`ti ${icon}`} style={{ fontSize: 22, color: "#6366F1" }} aria-hidden="true" />
            <p style={{ fontSize: 13, fontWeight: 500, color: "var(--color-text-primary)", margin: "6px 0 2px" }}>{title}</p>
            <p style={{ fontSize: 12, color: "var(--color-text-secondary)", margin: 0 }}>{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );

  if (screen === "interview") return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", maxWidth: 640, margin: "0 auto", padding: "1.5rem 1rem" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet" />
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/dist/tabler-icons.min.css" />

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button onClick={() => setScreen("home")} style={{ background: "none", border: "none", cursor: "pointer", padding: 4, color: "var(--color-text-secondary)" }}>
            <i className="ti ti-arrow-left" style={{ fontSize: 20 }} aria-hidden="true" />
          </button>
          <span style={{ fontSize: 14, fontWeight: 500, color: "var(--color-text-secondary)" }}>Question {qCount + 1} of 5</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ display: "flex", gap: 4 }}>
            {[0,1,2,3,4].map(i => (
              <div key={i} style={{ width: 24, height: 4, borderRadius: 2, background: i < qCount ? "#6366F1" : i === qCount ? "#A5B4FC" : "var(--color-border-tertiary)" }} />
            ))}
          </div>
          <span style={{ fontSize: 14, fontWeight: 500, color: timerActive ? "#6366F1" : "var(--color-text-secondary)", background: "var(--color-background-secondary)", padding: "4px 10px", borderRadius: 8 }}>
            <i className="ti ti-clock" style={{ fontSize: 14, verticalAlign: -2, marginRight: 4 }} aria-hidden="true" />
            {formatTime(timer)}
          </span>
        </div>
      </div>

      {loading && (
        <div style={{ textAlign: "center", padding: "3rem", color: "var(--color-text-secondary)" }}>
          <div style={{ width: 40, height: 40, borderRadius: "50%", border: "3px solid #E0E7FF", borderTopColor: "#6366F1", animation: "spin 0.8s linear infinite", margin: "0 auto 1rem" }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          <p style={{ margin: 0, fontSize: 14 }}>{phase === "feedback" ? "Evaluating your answer..." : "Generating question..."}</p>
        </div>
      )}

      {!loading && currentQ && (
        <>
          <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: 16, padding: "1.5rem", marginBottom: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: "1rem" }}>
              <span style={{ fontSize: 12, fontWeight: 600, padding: "3px 10px", borderRadius: 6, background: diffBg[currentQ.difficulty] || "#FEF3C7", color: diffColor[currentQ.difficulty] || "#F59E0B" }}>
                {currentQ.difficulty}
              </span>
              <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{TOPICS.find(t => t.id === selectedTopic)?.label}</span>
            </div>
            <p style={{ fontSize: 17, fontWeight: 500, color: "var(--color-text-primary)", lineHeight: 1.6, margin: "0 0 1rem" }}>{currentQ.question}</p>
            {currentQ.hint && phase === "question" && (
              <details style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>
                <summary style={{ cursor: "pointer", color: "#6366F1", fontWeight: 500 }}>Show hint</summary>
                <p style={{ margin: "8px 0 0", padding: "10px", background: "#EEF2FF", borderRadius: 8, color: "#4338CA" }}>{currentQ.hint}</p>
              </details>
            )}
          </div>

          {phase !== "feedback" && (
            <>
              <textarea ref={textareaRef} value={answer} onChange={(e) => setAnswer(e.target.value)}
                placeholder="Type your answer here... Be as detailed as you would in a real interview."
                style={{ width: "100%", minHeight: 140, padding: "14px", borderRadius: 12, border: "1px solid var(--color-border-secondary)", background: "var(--color-background-primary)", color: "var(--color-text-primary)", fontSize: 15, lineHeight: 1.6, resize: "vertical", boxSizing: "border-box", fontFamily: "'DM Sans', sans-serif", outline: "none" }} />
              <button onClick={submitAnswer} disabled={!answer.trim()}
                style={{ width: "100%", marginTop: "0.75rem", padding: "13px", borderRadius: 12, border: "none", background: answer.trim() ? "linear-gradient(135deg, #6366F1, #8B5CF6)" : "var(--color-background-secondary)", color: answer.trim() ? "#fff" : "var(--color-text-secondary)", fontSize: 15, fontWeight: 600, cursor: answer.trim() ? "pointer" : "not-allowed", transition: "all 0.2s" }}>
                Submit Answer
              </button>
            </>
          )}

          {phase === "feedback" && feedback && (
            <div style={{ marginTop: "0.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: 16, padding: "1.25rem", marginBottom: "1rem" }}>
                <div style={{ width: 64, height: 64, borderRadius: 16, background: scoreBg(feedback.score), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <span style={{ fontSize: 24, fontWeight: 700, color: scoreColor(feedback.score) }}>{feedback.score}</span>
                  <span style={{ fontSize: 11, color: scoreColor(feedback.score) }}>/ 10</span>
                </div>
                <div>
                  <p style={{ margin: "0 0 4px", fontWeight: 600, fontSize: 15, color: "var(--color-text-primary)" }}>
                    {feedback.score >= 8 ? "Excellent answer!" : feedback.score >= 5 ? "Good attempt!" : "Needs improvement"}
                  </p>
                  <p style={{ margin: 0, fontSize: 13, color: "var(--color-text-secondary)" }}>Time taken: {formatTime(timer)}</p>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: "1rem" }}>
                <div style={{ background: "#F0FDF4", border: "0.5px solid #BBF7D0", borderRadius: 12, padding: "1rem" }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: "#15803D", margin: "0 0 8px", textTransform: "uppercase", letterSpacing: "0.05em" }}>Strengths</p>
                  {feedback.strengths?.map((s, i) => (
                    <div key={i} style={{ display: "flex", gap: 6, marginBottom: 4, fontSize: 13, color: "#166534" }}>
                      <i className="ti ti-check" style={{ fontSize: 14, flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
                      {s}
                    </div>
                  ))}
                </div>
                <div style={{ background: "#FFF7ED", border: "0.5px solid #FED7AA", borderRadius: 12, padding: "1rem" }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: "#C2410C", margin: "0 0 8px", textTransform: "uppercase", letterSpacing: "0.05em" }}>Improve</p>
                  {feedback.improvements?.map((s, i) => (
                    <div key={i} style={{ display: "flex", gap: 6, marginBottom: 4, fontSize: 13, color: "#9A3412" }}>
                      <i className="ti ti-bulb" style={{ fontSize: 14, flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
                      {s}
                    </div>
                  ))}
                </div>
              </div>

              <details style={{ background: "var(--color-background-secondary)", borderRadius: 12, padding: "1rem", marginBottom: "1rem" }}>
                <summary style={{ cursor: "pointer", fontSize: 14, fontWeight: 500, color: "#6366F1" }}>View model answer</summary>
                <p style={{ margin: "10px 0 0", fontSize: 14, color: "var(--color-text-primary)", lineHeight: 1.7 }}>{feedback.model_answer}</p>
              </details>

              <button onClick={nextQuestion}
                style={{ width: "100%", padding: "13px", borderRadius: 12, border: "none", background: "linear-gradient(135deg, #6366F1, #8B5CF6)", color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer", boxShadow: "0 4px 16px rgba(99,102,241,0.3)" }}>
                {qCount >= 4 ? "View Session Results" : "Next Question →"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );

  if (screen === "results") return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", maxWidth: 640, margin: "0 auto", padding: "1.5rem 1rem" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet" />
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/dist/tabler-icons.min.css" />

      <div style={{ textAlign: "center", marginBottom: "2rem" }}>
        <div style={{ width: 80, height: 80, borderRadius: "50%", background: scoreBg(avgScore), border: `4px solid ${scoreColor(avgScore)}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", margin: "0 auto 1rem" }}>
          <span style={{ fontSize: 28, fontWeight: 700, color: scoreColor(avgScore) }}>{avgScore}</span>
          <span style={{ fontSize: 11, color: scoreColor(avgScore) }}>avg</span>
        </div>
        <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 22, fontWeight: 700, color: "var(--color-text-primary)", margin: "0 0 0.5rem" }}>Session Complete!</h2>
        <p style={{ color: "var(--color-text-secondary)", fontSize: 15, margin: 0 }}>
          {avgScore >= 8 ? "Outstanding performance! You're interview-ready." : avgScore >= 5 ? "Good effort! Keep practicing to sharpen your answers." : "Keep going! Practice makes perfect."}
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: "1.5rem" }}>
        {[
          ["ti-help-circle", "Questions", sessionData.length],
          ["ti-star", "Avg Score", `${avgScore}/10`],
          ["ti-clock", "Total Time", formatTime(sessionData.reduce((s, d) => s + d.time, 0))],
        ].map(([icon, label, val]) => (
          <div key={label} style={{ background: "var(--color-background-secondary)", borderRadius: 12, padding: "1rem", textAlign: "center" }}>
            <i className={`ti ${icon}`} style={{ fontSize: 20, color: "#6366F1" }} aria-hidden="true" />
            <p style={{ fontSize: 20, fontWeight: 600, color: "var(--color-text-primary)", margin: "6px 0 2px" }}>{val}</p>
            <p style={{ fontSize: 12, color: "var(--color-text-secondary)", margin: 0 }}>{label}</p>
          </div>
        ))}
      </div>

      <div style={{ marginBottom: "1.5rem" }}>
        {sessionData.map((d, i) => (
          <div key={i} style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: 12, padding: "1rem", marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
              <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 500, color: "var(--color-text-primary)", flex: 1 }}>{d.question.question}</p>
              <span style={{ fontSize: 16, fontWeight: 700, color: scoreColor(d.feedback.score), background: scoreBg(d.feedback.score), padding: "2px 10px", borderRadius: 8, flexShrink: 0 }}>{d.feedback.score}/10</span>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: "var(--color-text-secondary)" }}>Time: {formatTime(d.time)}</p>
          </div>
        ))}
      </div>

      <button onClick={() => { setScreen("home"); setSessionData([]); setQCount(0); }}
        style={{ width: "100%", padding: "13px", borderRadius: 12, border: "none", background: "linear-gradient(135deg, #6366F1, #8B5CF6)", color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer", boxShadow: "0 4px 16px rgba(99,102,241,0.3)" }}>
        Practice Again
      </button>
    </div>
  );
}
