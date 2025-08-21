import React, { useEffect, useRef, useState } from "react";
import { Button, GhostButton, Card } from "../App";
import { EyebrowTitle, EmptyState } from "./ui";

/* ========================================================================
   QuizzSection
   ======================================================================== */

// move pushPreviousQuiz() here if it only serves quizzes
export default function QuizzesSection(props) {
  // ====== Type picker (no auto-generate) ======
  const ENABLE_AUDIO_ANSWERS = false;
  // Controlled via props with safe fallbacks
  const [selectedTypeLocal, setSelectedTypeLocal] = useState("MCQ");
  const selectedType = (props?.selectedType ?? selectedTypeLocal);
  const setSelectedType = (props?.setSelectedType ?? setSelectedTypeLocal);


  // Anchor to scroll to the Generator section
  const generatorRef = useRef(null);
  function scrollToGenerator() {
    try {
      generatorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch { }
  }

  // ====== Focus block ======
  // Multi-select Source chips: notes | files | weaknesses | goals
  const SOURCE_OPTIONS = [
    { key: "notes", label: "Notes" },
    { key: "files", label: "Files" },
    { key: "weaknesses", label: "Weaknesses" },
    { key: "goals", label: "Goals" },
  ];
  const [focusSources, setFocusSources] = useState(["notes"]);
  function toggleSource(key) {
    setFocusSources((prev) => {
      const has = prev.includes(key);
      if (has) {
        if (prev.length === 1) return prev; // keep at least one
        return prev.filter((k) => k !== key);
      }
      return [...prev, key];
    });
  }

  const [focusDescription, setFocusDescription] = useState(""); // free-form instructions/style
  const [focusTopicsLocal, setFocusTopicsLocal] = useState(""); // optional keywords
  const focusTopics = (props?.focusTopics ?? focusTopicsLocal);
  const setFocusTopics = (props?.setFocusTopics ?? setFocusTopicsLocal);


  // # Questions: typed (no arrows), soft placeholder, clamped
  const MAX_QUESTIONS = 50;
  const [focusCountLocal, setFocusCountLocal] = useState(10);
  const focusCount = (props?.focusCount ?? focusCountLocal);
  const setFocusCount = (props?.setFocusCount ?? setFocusCountLocal);
  const [focusCountStr, setFocusCountStr] = useState(String(focusCount));
  useEffect(() => { setFocusCountStr(String(focusCount)); }, [focusCount]);


  const maxLen = String(MAX_QUESTIONS).length;
  function onChangeCount(e) {
    const digits = e.target.value.replace(/\D/g, "").slice(0, maxLen);
    setFocusCountStr(digits);
    if (digits) {
      const n = Math.max(1, Math.min(MAX_QUESTIONS, Number(digits)));
      setFocusCount(n);
    }
  }
  function onBlurCount() {
    if (!focusCountStr) {
      setFocusCount(1);
      setFocusCountStr("1");
    } else {
      const n = Math.max(1, Math.min(MAX_QUESTIONS, Number(focusCountStr)));
      setFocusCount(n);
      setFocusCountStr(String(n));
    }
  }

  // ====== Files (shown only when Source includes "files") ======
  const [showAdditionalFiles, setShowAdditionalFiles] = useState(false);
  const [additionalFiles, setAdditionalFiles] = useState([]); // Array<File>
  const [saveAdditionalToCourse, setSaveAdditionalToCourse] = useState(false);
  const addFileInputRef = useRef(null);

  function bytesToString(b) {
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  }
  function onPickAdditionalFiles(e) {
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;
    setAdditionalFiles((prev) => {
      const dedup = new Map(prev.map((f) => [`${f.name}__${f.size}`, f]));
      for (const f of picked) dedup.set(`${f.name}__${f.size}`, f);
      return Array.from(dedup.values());
    });
    e.target.value = ""; // allow re-selecting same files
  }
  function removeAdditionalAt(idx) {
    setAdditionalFiles((prev) => prev.filter((_, i) => i !== idx));
  }
  function clearAllAdditional() {
    setAdditionalFiles([]);
    setSaveAdditionalToCourse(false);
  }

  // ====== Generating state: darken Practice card + spinner ======
  const [isGenerating, setIsGenerating] = useState(false);
  function handleGenerate() {
    setIsGenerating(true);
    // TODO: integrate real generator using:
    // selectedType, focusSources, focusDescription, focusTopics, focusCount,
    // additionalFiles, saveAdditionalToCourse
    setTimeout(() => {
      setIsGenerating(false);
      // TODO: if saveAdditionalToCourse, merge additionalFiles into course files here.
      // TODO: hydrate Practice UI with generated set here.
    }, 1400);
  }

  // ====== Previous exams/quizzes (persisted) ======
  const [previousQuizzes, setPreviousQuizzes] = useState(() => {
    try { return JSON.parse(localStorage.getItem("previousQuizzes") || "[]"); }
    catch { return []; }
  });
  function pushPreviousQuiz(entry) {
    const MAX = 10;
    setPreviousQuizzes((prev) => {
      const next = [entry, ...prev].slice(0, MAX);
      try { localStorage.setItem("previousQuizzes", JSON.stringify(next)); } catch { }
      return next;
    });
  }
  function toggleReviewed(id) {
    setPreviousQuizzes((prev) => {
      const next = prev.map((x) => (x.id === id ? { ...x, reviewed: !x.reviewed } : x));
      try { localStorage.setItem("previousQuizzes", JSON.stringify(next)); } catch { }
      return next;
    });
  }

  // Review/Summarize overlay
  const [reviewItem, setReviewItem] = useState(null);
  function openReview(item) { setReviewItem(item); }
  function closeReview() { setReviewItem(null); }
  function summarizeExam(item) {
    const withSummary = item.summary && item.summary.trim()
      ? item
      : { ...item, summary: "Auto-summary: focus on weak areas; revisit missed concepts and try spaced practice." };
    setReviewItem(withSummary);
  }

  /* Hook into your Practice "grade()" flow like this:
     pushPreviousQuiz({
       id: "q_" + Date.now(),
       when: Date.now(),
       type: selectedType,
       count: focusCount,
       score, total,
       reviewed: false,
       summary: weakTopics?.length
         ? `Weak: ${weakTopics.slice(0,3).join(", ")}${weakTopics.length>3?"…":""}`
         : "Solid overall",
     });
  */

  // ====== UI ======
  return (
    <div id="quizzes" className="space-y-6">
      {/* ================== Previous exams (same title spacing; shorter row) ================== */}
      <Card className="p-6">
        {/* Title uses same component as Generator/Practice for consistent spacing */}
        <EyebrowTitle title="Previous exams" />

        {/* Empty state: right-aligned button, vertically centered row; compact height */}
        {previousQuizzes.length === 0 ? (
          <div className="mt-3 flex items-center justify-between">
            <div className="text-sm text-slate-400">
              You haven’t taken any exams yet. Create your first one below.
            </div>
            <Button onClick={scrollToGenerator}>Start one</Button>
          </div>
        ) : (
          // Mini-cards row: tighter padding and spacing to reduce overall height
          <div className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
            {previousQuizzes.map((q) => {
              const dateStr = new Date(q.when).toLocaleDateString();
              const title = `${q.type} • ${q.count}Q`;
              const scoreStr =
                typeof q.score === "number" && typeof q.total === "number"
                  ? `${q.score}/${q.total}`
                  : "—";
              return (
                <Card key={q.id} className="min-w-[240px] snap-start p-3 is-hoverable">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-white">{title}</div>
                      <div className="mt-0.5 text-xs text-slate-400">{dateStr}</div>
                    </div>
                    <div className="shrink-0 rounded-lg border border-white/10 bg-slate-900/60 px-2 py-0.5 text-xs text-slate-200">
                      {scoreStr}
                    </div>
                  </div>
                  {q.summary && (
                    <div className="mt-2 line-clamp-2 text-[13px] leading-snug text-slate-300">
                      {q.summary}
                    </div>
                  )}
                  <div className="mt-2 flex items-center justify-end gap-2">
                    <GhostButton onClick={() => openReview(q)}>Review</GhostButton>
                    <GhostButton onClick={() => summarizeExam(q)}>Summarize</GhostButton>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </Card>

      {/* ================== Two-card layout: Generator (left) | Practice (right) ================== */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* -------- Generator -------- */}
        <div ref={generatorRef} id="quizzes-generator">
          <Card className="p-6">
            {/* Title only (removed eyebrow "Quiz") */}
            <EyebrowTitle title="Generator" />

            {/* Type buttons (choose; do not generate) */}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Button onClick={() => setSelectedType("MCQ")}>MCQ</Button>
              <Button onClick={() => setSelectedType("Fill in the blank")}>Fill in the blank</Button>
              <Button onClick={() => setSelectedType("Short Answer")}>Short Answer</Button>
              {ENABLE_AUDIO_ANSWERS && (
                <Button onClick={() => alert("Audio answer mode on (demo)")}>Audio answers</Button>
              )}
            </div>

            {/* Slim gradient divider (breathing room) */}
            <div className="my-4 h-px bg-gradient-to-r from-indigo-500/0 via-indigo-500/40 to-indigo-500/0" />

            {/* Focus (Source chips → Description → # Questions → Topics → Files) */}
            <div className="space-y-3 text-sm">
              {/* Source — themed multi-select chips */}
              <div>
                <div className="mb-1 text-slate-300">Source</div>
                <div className="inline-flex rounded-2xl border border-white/10 bg-slate-900/50 p-1">
                  {SOURCE_OPTIONS.map((opt) => {
                    const active = focusSources.includes(opt.key);
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => toggleSource(opt.key)}
                        className={`rounded-xl px-3 py-1.5 text-sm font-medium ${active ? "bg-indigo-600 text-white" : "text-indigo-200/90 hover:bg-white/5"
                          }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Description / instructions */}
              <div>
                <label className="mb-1 block text-slate-300">Description</label>
                <textarea
                  value={focusDescription}
                  onChange={(e) => setFocusDescription(e.target.value)}
                  placeholder="Instructions or style (e.g., open-book vibe, real-world scenarios, Bloom level...) (optional)"
                  rows={3}
                  className="w-full rounded-xl border border-white/10 bg-slate-900/50 px-3 py-2 text-sm text-white placeholder-slate-500"
                />
              </div>

              {/* # Questions (typed, clamped; soft placeholder) */}
              <div className="flex items-center gap-3">
                <label className="w-24 text-slate-300"># Questions</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={focusCountStr}
                  onChange={onChangeCount}
                  onBlur={onBlurCount}
                  placeholder="00"
                  className="w-32 rounded-xl border border-white/10 bg-slate-900/50 px-3 py-2 text-white placeholder-slate-500"
                />
                <div className="text-xs text-slate-400">max {MAX_QUESTIONS}</div>
              </div>

              {/* Topics (optional) */}
              <div className="flex items-center gap-3">
                <label className="w-24 text-slate-300">Topics</label>
                <input
                  value={focusTopics}
                  onChange={(e) => setFocusTopics(e.target.value)}
                  placeholder="comma-separated (optional)"
                  className="flex-1 rounded-xl border border-white/10 bg-slate-900/50 px-3 py-2 text-white placeholder-slate-500"
                />
              </div>

              {/* Files area — single unified "Additional files" block */}
              {focusSources.includes("files") && (
                <div className="rounded-xl border border-white/10 bg-slate-900/50">
                  {/* Header row: label left + Add/Hide on right */}
                  <div className="flex items-center justify-between px-3 py-2">
                    <div className="text-slate-300">Additional files</div>
                    <GhostButton onClick={() => setShowAdditionalFiles((s) => !s)}>
                      {showAdditionalFiles ? "Hide" : "Add"}
                    </GhostButton>
                  </div>

                  {/* Content */}
                  {showAdditionalFiles && (
                    <div className="border-t border-white/10 p-3">
                      <div className="flex items-center gap-3">
                        <Button onClick={() => addFileInputRef.current?.click()}>Upload files</Button>
                        <input
                          ref={addFileInputRef}
                          type="file"
                          multiple
                          className="hidden"
                          onChange={onPickAdditionalFiles}
                        />
                        <div className="text-xs text-slate-400">
                          {additionalFiles.length > 0
                            ? `${additionalFiles.length} file(s) selected`
                            : "Optional"}
                        </div>
                      </div>

                      {additionalFiles.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {additionalFiles.map((f, i) => (
                            <div
                              key={`${f.name}-${f.size}-${i}`}
                              className="flex items-center justify-between rounded-lg border border-white/10 bg-slate-900/40 px-3 py-2"
                            >
                              <div className="min-w-0 pr-3">
                                <div className="truncate text-sm text-white">{f.name}</div>
                                <div className="text-xs text-slate-400">{bytesToString(f.size)}</div>
                              </div>
                              <GhostButton onClick={() => removeAdditionalAt(i)}>Remove</GhostButton>
                            </div>
                          ))}
                          <div className="flex items-center justify-between">
                            <label className="flex items-center gap-2 text-xs text-slate-300">
                              <input
                                type="checkbox"
                                checked={saveAdditionalToCourse}
                                onChange={(e) => setSaveAdditionalToCourse(e.target.checked)}
                                className="h-4 w-4 rounded border-white/10 bg-slate-900/50"
                              />
                              Save to course files after generation
                            </label>
                            <GhostButton onClick={clearAllAdditional}>Clear all</GhostButton>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Generate */}
              <div className="pt-1">
                <Button onClick={handleGenerate} disabled={isGenerating}>
                  {isGenerating ? "Generating…" : "Generate"}
                </Button>
              </div>
            </div>
          </Card>
        </div>

        {/* -------- Practice (shows loading state when generating) -------- */}
        <div className="relative">
          <Card className="p-6">
            {/* Title only (removed eyebrow "Quiz") */}
            <EyebrowTitle title="Practice" />
            {/* Your existing practice UI goes here */}
            <div className="mt-3 text-sm text-slate-400">
              Start a generated set or use your saved practice.
            </div>
          </Card>

          {/* Darken + spinner on top-right while generating */}
          {isGenerating && (
            <div className="pointer-events-none absolute inset-0 rounded-2xl bg-black/40">
              <div className="pointer-events-none absolute right-4 top-4 flex items-center gap-2 rounded-full border border-white/10 bg-slate-900/70 px-3 py-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" />
                <span className="text-xs text-slate-200">Generating…</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ================== Review/Summary overlay ================== */}
      {reviewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          onClick={(e) => { if (e.target === e.currentTarget) closeReview(); }}
        >
          <div className="w-full max-w-3xl px-4">
            <Card className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="font-semibold text-white">
                  {reviewItem.type} • {reviewItem.count}Q — {new Date(reviewItem.when).toLocaleString()}
                </div>
                <GhostButton onClick={closeReview}>Close</GhostButton>
              </div>
              <div className="space-y-2 text-sm text-slate-300">
                {"score" in reviewItem && "total" in reviewItem && (
                  <div>Score: {reviewItem.score}/{reviewItem.total}</div>
                )}
                {reviewItem.summary && <div>{reviewItem.summary}</div>}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

