import React, { useEffect, useMemo, useState } from "react";

type StatusLabel = "Confirmed" | "Unclear" | "Missing";
type ExportMode = "email" | "whatsapp";
type TrackerStatus =
  | "Drafted"
  | "Sent (Awaiting Reply)"
  | "Replied"
  | "Confirmed";

interface RequirementItem {
  id: string;
  category: "Deliverables" | "Features" | "Timeline" | "Content" | "Budget" | "Definition of Done";
  status: StatusLabel;
  summary: string;
  quote: string;
  quoteVerified: boolean;
  question: string;
  resolvedValue: string;
  checked: boolean;
}

interface SavedBrief {
  id: string;
  title: string;
  rawText: string;
  trackerStatus: TrackerStatus;
  updatedAt: string;
}

const VAGUE_TERMS: Record<string, string> = {
  modern: "Subjective design style — ask for 2–3 reference links.",
  simple: "Unclear scope — confirm exact pages/features included.",
  clean: "Subjective layout preference — ask for visual examples.",
  quickly: "No deadline date — ask for exact target launch date.",
  asap: "No concrete due date — confirm date and priority order.",
  soon: "Open-ended timeline — set a specific date or milestone.",
  "will reply soon": "Follow-up risk — set a reminder and confirm decision deadline.",
  "user-friendly": "Needs measurable UX expectations or user flows.",
  responsive: "Confirm mobile, tablet, and desktop breakpoints.",
  nice: "Subjective aesthetic — ask for concrete references.",
};

const SAMPLE_REQUESTS = {
  freelance:
    "Hi, we need to build a modern, simple website quickly for our startup launch. It should look clean and be user-friendly. We want a Home page, About page, and Contact form. Will reply soon with the logo and budget details. Please share it ASAP!",
  iitEvent:
    "Hey Mahek, we need posters and a registration website for our upcoming society workshop soon. Make it look modern and clean. Speaker details and final venue are pending, will reply soon. Need registration form and schedule section. Final deadline is before next weekend.",
};

function verifySubstring(rawText: string, quote: string): boolean {
  if (!quote.trim()) return true;
  return rawText.toLowerCase().includes(quote.trim().toLowerCase());
}

function analyzeRequest(rawText: string): {
  items: RequirementItem[];
  vagueHits: { term: string; reason: string }[];
} {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const vagueHits: { term: string; reason: string }[] = [];

  Object.entries(VAGUE_TERMS).forEach(([term, reason]) => {
    if (lower.includes(term)) {
      vagueHits.push({ term, reason });
    }
  });

  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const findQuote = (keywords: string[]): string => {
    const match = sentences.find((s) =>
      keywords.some((kw) => s.toLowerCase().includes(kw))
    );
    return match || "";
  };

  const items: RequirementItem[] = [];

  // Deliverables
  const delivQuote = findQuote([
    "page",
    "website",
    "poster",
    "app",
    "landing",
    "form",
    "deck",
    "logo",
  ]);
  items.push({
    id: "deliv",
    category: "Deliverables",
    status: delivQuote ? (/\b(home|about|contact|poster|form|schedule|page)\b/i.test(delivQuote) ? "Confirmed" : "Unclear") : "Missing",
    summary: delivQuote
      ? "Core deliverables mentioned in request."
      : "No concrete deliverables listed.",
    quote: delivQuote,
    quoteVerified: verifySubstring(text, delivQuote),
    question: "Can you confirm the exact list of deliverables/pages required?",
    resolvedValue: delivQuote ? delivQuote : "To be confirmed",
    checked: Boolean(delivQuote),
  });

  // Features / Functionality
  const featQuote = findQuote(["form", "registration", "login", "payment", "schedule", "search", "chat"]);
  items.push({
    id: "feat",
    category: "Features",
    status: featQuote ? "Confirmed" : "Missing",
    summary: featQuote
      ? "Functional requirements identified."
      : "No specific features or user actions specified.",
    quote: featQuote,
    quoteVerified: verifySubstring(text, featQuote),
    question: "What specific actions or features must users be able to perform?",
    resolvedValue: featQuote ? featQuote : "To be confirmed",
    checked: Boolean(featQuote),
  });

  // Timeline / Deadline
  const timeQuote = findQuote(["quickly", "asap", "soon", "weekend", "monday", "friday", "day", "week", "deadline", "by "]);
  const hasConcreteDate = /\b(\d{1,2}\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|\d{1,2}\/\d{1,2}|next\s+weekend|friday|monday)\b/i.test(
    timeQuote
  );
  items.push({
    id: "time",
    category: "Timeline",
    status: !timeQuote ? "Missing" : hasConcreteDate ? "Confirmed" : "Unclear",
    summary: !timeQuote
      ? "No deadline or launch date stated."
      : hasConcreteDate
      ? "Target deadline mentioned."
      : "Vague urgency stated without an exact date.",
    quote: timeQuote,
    quoteVerified: verifySubstring(text, timeQuote),
    question: "What is the exact target date and time for final delivery?",
    resolvedValue: hasConcreteDate ? timeQuote : "To be confirmed",
    checked: hasConcreteDate,
  });

  // Content & Ownership
  const contentQuote = findQuote(["content", "copy", "text", "logo", "image", "speaker", "venue", "pending"]);
  const isPending = /pending|will reply soon|later|tbd/i.test(contentQuote);
  items.push({
    id: "content",
    category: "Content",
    status: !contentQuote ? "Missing" : isPending ? "Unclear" : "Confirmed",
    summary: !contentQuote
      ? "Content ownership is not mentioned."
      : isPending
      ? "Content/assets are noted as pending."
      : "Content inputs referenced.",
    quote: contentQuote,
    quoteVerified: verifySubstring(text, contentQuote),
    question: "Who will provide the final text, logos, and assets — and by when?",
    resolvedValue: contentQuote && !isPending ? contentQuote : "To be confirmed",
    checked: Boolean(contentQuote && !isPending),
  });

  // Budget
  const budgetQuote = findQuote(["budget", "₹", "$", "rs", "price", "cost", "pay", "quote"]);
  const hasAmount = /\d+/.test(budgetQuote);
  items.push({
    id: "budget",
    category: "Budget",
    status: !budgetQuote ? "Missing" : hasAmount ? "Confirmed" : "Unclear",
    summary: !budgetQuote
      ? "No budget or pricing range provided."
      : hasAmount
      ? "Budget figure referenced."
      : "Budget mentioned without an amount.",
    quote: budgetQuote,
    quoteVerified: verifySubstring(text, budgetQuote),
    question: "Do you have an approved budget range for this project?",
    resolvedValue: hasAmount ? budgetQuote : "To be confirmed",
    checked: hasAmount,
  });

  // Definition of Done
  const dodQuote = findQuote(["approval", "review", "done", "deploy", "live", "print", "final"]);
  items.push({
    id: "dod",
    category: "Definition of Done",
    status: dodQuote ? "Unclear" : "Missing",
    summary: dodQuote
      ? "Final sign-off or handoff mentioned, criteria still open."
      : "No definition of done or approval criteria stated.",
    quote: dodQuote,
    quoteVerified: verifySubstring(text, dodQuote),
    question: "How many revision rounds are included, and who gives final sign-off?",
    resolvedValue: "To be confirmed",
    checked: false,
  });

  return { items, vagueHits };
}

function HighlightedText({ text }: { text: string }) {
  const terms = Object.keys(VAGUE_TERMS).sort((a, b) => b.length - a.length);
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);

  return (
    <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.7, fontSize: 14, color: "#1e293b" }}>
      {parts.map((part, idx) => {
        const key = part.toLowerCase();
        if (VAGUE_TERMS[key]) {
          return (
            <mark
              key={idx}
              title={`Vague term: ${VAGUE_TERMS[key]}`}
              style={{
                backgroundColor: "#fef08a",
                color: "#854d0e",
                padding: "1px 4px",
                borderRadius: 4,
                fontWeight: 600,
                cursor: "help",
              }}
            >
              {part}
            </mark>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </div>
  );
}

const STORAGE_KEY = "briefready_saved_briefs_v1";

export default function App() {
  const [title, setTitle] = useState("Startup Launch Website");
  const [rawText, setRawText] = useState(SAMPLE_REQUESTS.freelance);
  const [items, setItems] = useState<RequirementItem[]>([]);
  const [vagueHits, setVagueHits] = useState<{ term: string; reason: string }[]>([]);
  const [exportMode, setExportMode] = useState<ExportMode>("whatsapp");
  const [trackerStatus, setTrackerStatus] = useState<TrackerStatus>("Drafted");
  const [copiedMsg, setCopiedMsg] = useState("");
  const [savedBriefs, setSavedBriefs] = useState<SavedBrief[]>([]);
  const [activeTab, setActiveTab] = useState<"review" | "brief" | "questions">("review");

  useEffect(() => {
    const result = analyzeRequest(rawText);
    setItems(result.items);
    setVagueHits(result.vagueHits);
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setSavedBriefs(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleAnalyze = () => {
    const result = analyzeRequest(rawText);
    setItems(result.items);
    setVagueHits(result.vagueHits);
    setActiveTab("review");
  };

  const handleSaveDraft = () => {
    const next: SavedBrief = {
      id: Date.now().toString(),
      title: title.trim() || "Untitled Brief",
      rawText,
      trackerStatus,
      updatedAt: new Date().toLocaleString(),
    };
    const updated = [next, ...savedBriefs.filter((b) => b.title !== next.title)].slice(0, 6);
    setSavedBriefs(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setCopiedMsg("Saved locally!");
    setTimeout(() => setCopiedMsg(""), 1800);
  };

  const missingOrUnclear = useMemo(
    () => items.filter((i) => i.status !== "Confirmed" && i.resolvedValue === "To be confirmed"),
    [items]
  );

  const clientMessage = useMemo(() => {
    const questions = missingOrUnclear.map((i, idx) => `${idx + 1}. ${i.question}`);
    if (questions.length === 0) {
      return exportMode === "email"
        ? `Subject: Confirmed Project Brief — ${title}\n\nHi,\n\nThanks for sharing the details! All key items look confirmed on my end. Please reply with a quick "Approved" so we can begin.\n\nBest regards,`
        : `Hey! Thanks for sharing the details for *${title}* — everything looks clear and confirmed. Just reply "Go ahead" and I'll start!`;
    }

    if (exportMode === "email") {
      return `Subject: Quick Clarifications Needed — ${title}\n\nHi,\n\nThank you for sharing the request for "${title}". Before I lock the timeline and start work, could you please confirm the following points?\n\n${questions.join("\n")}\n\nOnce confirmed, I will share the final scope and begin immediately.\n\nBest regards,`;
    }
    return `Hey! Got your message for *${title}*.\nBefore I start, could you quickly confirm these?\n\n${questions.join("\n")}\n\nLet me know once you get a chance!`;
  }, [exportMode, missingOrUnclear, title]);

  const nudgeMessage = useMemo(() => {
    if (exportMode === "email") {
      return `Subject: Gentle Follow-up — ${title}\n\nHi,\n\nJust checking in on the ${missingOrUnclear.length} open point(s) for "${title}" so we can stay on schedule. Whenever you have a minute, a quick reply would help us move forward!\n\nBest regards,`;
    }
    return `Hey! Just a quick nudge on the ${missingOrUnclear.length} open question(s) for *${title}* whenever you're free, so we don't slip on the timeline.`;
  }, [exportMode, missingOrUnclear.length, title]);

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMsg(label);
    setTimeout(() => setCopiedMsg(""), 1800);
  };

  const updateItem = (id: string, patch: Partial<RequirementItem>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const riskLevel =
    missingOrUnclear.length >= 4
      ? { label: "High Ambiguity — Do not quote fixed price yet", bg: "#fee2e2", fg: "#991b1b" }
      : missingOrUnclear.length >= 2
      ? { label: "Medium Ambiguity — Clarify before starting", bg: "#fef3c7", fg: "#92400e" }
      : { label: "Low Ambiguity — Nearly ready to start", bg: "#dcfce7", fg: "#166534" };

  return (
    <div style={{ fontFamily: "system-ui, -apple-system, sans-serif", background: "#f8fafc", minHeight: "100vh", color: "#0f172a" }}>
      {/* Header */}
      <header style={{ background: "#0f172a", color: "#fff", padding: "14px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 20, letterSpacing: "-0.02em", color: "#ffffff" }}>BriefReady</h1>
          <p style={{ margin: 0, fontSize: 12, color: "#cbd5e1" }}>
            Turn messy requests into verified, editable briefs — zero silent assumptions.
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <select
            value={trackerStatus}
            onChange={(e) => setTrackerStatus(e.target.value as TrackerStatus)}
            style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #334155", background: "#1e293b", color: "#f8fafc", fontSize: 13 }}
          >
            <option>Drafted</option>
            <option>Sent (Awaiting Reply)</option>
            <option>Replied</option>
            <option>Confirmed</option>
          </select>
          <button
            onClick={handleSaveDraft}
            style={{ padding: "6px 12px", borderRadius: 6, border: "none", background: "#38bdf8", color: "#0f172a", fontWeight: 600, cursor: "pointer", fontSize: 13 }}
          >
            Save Draft
          </button>
          {copiedMsg && <span style={{ fontSize: 12, color: "#86efac", fontWeight: 600 }}>{copiedMsg}</span>}
        </div>
      </header>

      {/* Main Split Workspace */}
      <main style={{ maxWidth: 1280, margin: "0 auto", padding: 20, display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: 20 }}>
        {/* Left Pane: Original Request */}
        <section style={{ background: "#fff", borderRadius: 12, padding: 18, border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 16 }}>1. Original Request</h2>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                onClick={() => {
                  setTitle("Startup Launch Website");
                  setRawText(SAMPLE_REQUESTS.freelance);
                }}
                style={{ fontSize: 11, padding: "4px 8px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#f1f5f9", cursor: "pointer" }}
              >
                Sample: Freelance
              </button>
              <button
                onClick={() => {
                  setTitle("IIT Delhi Society Workshop");
                  setRawText(SAMPLE_REQUESTS.iitEvent);
                }}
                style={{ fontSize: 11, padding: "4px 8px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#f1f5f9", cursor: "pointer" }}
              >
                Sample: Event
              </button>
            </div>
          </div>

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Project title..."
            style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 14, fontWeight: 600 }}
          />

          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={6}
            placeholder="Paste the raw WhatsApp or Email request here..."
            style={{ width: "100%", boxSizing: "border-box", padding: 10, borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 14, lineHeight: 1.5, resize: "vertical" }}
          />

          <button
            onClick={handleAnalyze}
            style={{ padding: "10px 14px", borderRadius: 8, border: "none", background: "#0f172a", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
          >
            Analyze Request
          </button>

          <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 6 }}>
              Verbatim View (Yellow = Vague wording flagged)
            </div>
            <HighlightedText text={rawText} />
          </div>

          {vagueHits.length > 0 && (
            <div style={{ fontSize: 12, color: "#854d0e", background: "#fefce8", border: "1px solid #fef08a", borderRadius: 8, padding: 10 }}>
              <strong>{vagueHits.length} vague term(s) flagged:</strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                {vagueHits.map((v) => (
                  <li key={v.term}>
                    <strong>"{v.term}"</strong> — {v.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {savedBriefs.length > 0 && (
            <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                Saved Briefs (Browser localStorage)
              </div>
              {savedBriefs.map((b) => (
                <div
                  key={b.id}
                  onClick={() => {
                    setTitle(b.title);
                    setRawText(b.rawText);
                    setTrackerStatus(b.trackerStatus);
                    const res = analyzeRequest(b.rawText);
                    setItems(res.items);
                    setVagueHits(res.vagueHits);
                  }}
                  style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "6px 8px", borderRadius: 6, background: "#f1f5f9", marginBottom: 4, cursor: "pointer" }}
                >
                  <span><strong>{b.title}</strong></span>
                  <span style={{ color: "#334155" }}>{b.trackerStatus}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right Pane: Structured Review / Editable Brief / Client Questions */}
        <section style={{ background: "#fff", borderRadius: 12, padding: 18, border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Ambiguity Score Banner */}
          <div style={{ background: riskLevel.bg, color: riskLevel.fg, padding: "10px 14px", borderRadius: 8, fontWeight: 700, fontSize: 13, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>{riskLevel.label}</span>
            <span>{missingOrUnclear.length} open item(s)</span>
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", gap: 8, borderBottom: "1px solid #e2e8f0", paddingBottom: 10 }}>
            {(
              [
                ["review", "Structured Review"],
                ["brief", "Editable Brief & Checklist"],
                ["questions", `Client Questions (${missingOrUnclear.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                style={{
                  padding: "7px 12px",
                  borderRadius: 6,
                  border: "none",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 600,
                  background: activeTab === key ? "#0f172a" : "#f1f5f9",
                  color: activeTab === key ? "#fff" : "#334155",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Tab 1: Review */}
          {activeTab === "review" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {items.map((item) => {
                const badgeStyle =
                  item.status === "Confirmed"
                    ? { bg: "#dcfce7", fg: "#166534" }
                    : item.status === "Unclear"
                    ? { bg: "#fef3c7", fg: "#92400e" }
                    : { bg: "#fee2e2", fg: "#991b1b" };

                return (
                  <div key={item.id} style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                      <strong style={{ fontSize: 14 }}>{item.category}</strong>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: badgeStyle.bg, color: badgeStyle.fg }}>
                        {item.status}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, color: "#334155", marginBottom: 6 }}>{item.summary}</div>
                    {item.quote && (
                      <div style={{ fontSize: 12, background: "#f8fafc", borderLeft: "3px solid #64748b", padding: "6px 10px", fontStyle: "italic", color: "#334155" }}>
                        "{item.quote}"{" "}
                        <span style={{ fontStyle: "normal", fontWeight: 600, color: item.quoteVerified ? "#166534" : "#991b1b" }}>
                          {item.quoteVerified ? "✓ Quote Verified" : "✗ Quote Mismatch"}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Tab 2: Editable Brief */}
          {activeTab === "brief" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
                Edit any field below. Replacing <strong>"To be confirmed"</strong> automatically removes that item from Client Questions.
              </p>
              {items.map((item) => (
                <div key={item.id} style={{ display: "flex", gap: 10, alignItems: "flex-start", border: "1px solid #e2e8f0", borderRadius: 8, padding: 10 }}>
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => updateItem(item.id, { checked: e.target.checked })}
                    style={{ marginTop: 4 }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>{item.category}</div>
                    <input
                      value={item.resolvedValue}
                      onChange={(e) => updateItem(item.id, { resolvedValue: e.target.value })}
                      style={{
                        width: "100%",
                        boxSizing: "border-box",
                        padding: "6px 8px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 13,
                        color: item.resolvedValue === "To be confirmed" ? "#991b1b" : "#0f172a",
                        fontWeight: item.resolvedValue === "To be confirmed" ? 600 : 400,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Tab 3: Dual-Mode Client Questions & Follow-up */}
          {activeTab === "questions" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#475569" }}>Tone Mode:</span>
                <button
                  onClick={() => setExportMode("whatsapp")}
                  style={{ padding: "5px 12px", borderRadius: 6, border: "1px solid #cbd5e1", cursor: "pointer", fontSize: 12, fontWeight: 600, background: exportMode === "whatsapp" ? "#dcfce7" : "#fff" }}
                >
                  Casual WhatsApp
                </button>
                <button
                  onClick={() => setExportMode("email")}
                  style={{ padding: "5px 12px", borderRadius: 6, border: "1px solid #cbd5e1", cursor: "pointer", fontSize: 12, fontWeight: 600, background: exportMode === "email" ? "#dbeafe" : "#fff" }}
                >
                  Formal Email
                </button>
              </div>

              <textarea
                readOnly
                value={clientMessage}
                rows={8}
                style={{ width: "100%", boxSizing: "border-box", padding: 10, borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13, lineHeight: 1.5, background: "#f8fafc" }}
              />
              <button
                onClick={() => copyText(clientMessage, "Questions copied!")}
                style={{ padding: "9px 14px", borderRadius: 8, border: "none", background: "#0f172a", color: "#fff", fontWeight: 600, cursor: "pointer", fontSize: 13 }}
              >
                Copy {exportMode === "email" ? "Email" : "WhatsApp"} Message
              </button>

              {missingOrUnclear.length > 0 && (
                <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 12 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                    Polite Follow-up Nudge (for "will reply soon" delays)
                  </div>
                  <div style={{ fontSize: 13, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 10, whiteSpace: "pre-wrap", marginBottom: 8 }}>
                    {nudgeMessage}
                  </div>
                  <button
                    onClick={() => copyText(nudgeMessage, "Follow-up copied!")}
                    style={{ padding: "6px 12px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", fontWeight: 600, cursor: "pointer", fontSize: 12 }}
                  >
                    Copy Follow-up Nudge
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}