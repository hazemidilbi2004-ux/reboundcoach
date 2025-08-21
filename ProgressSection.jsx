import React from "react";
import { useParams, useLocation } from "react-router-dom";
import { Button, GhostButton, Card } from "../App";
import { EyebrowTitle } from "./ui";

/* ========================================================================
   Progress (now with editable "Weakest concepts")
   ======================================================================== */

export default function ProgressSection({
  setSelectedType,
  setFocusTopics,
  setFocusCount,
  goToQuizzes,
}) {
  const { courseId } = useParams?.() || {};
  const location = useLocation?.();
  const qs = new URLSearchParams(location?.search || "");
  const isDemo = courseId === "psych210" || qs.get("demo") === "1";
  const seedPsych = qs.get("seed") === "psych210";
  const showDemo = isDemo || seedPsych;




  // ---------- Per-course storage helpers ----------
  const STORAGE_KEY = `weakestConcepts__${courseId || "default"}`;
  const seed =
    courseId === "psych210"
      ? ["Extinction", "Generalization", "Spontaneous recovery"]
      : ["Examples", "Definitions", "Key formulas"];

  const [weakest, setWeakest] = React.useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const list = JSON.parse(raw || "[]");
      return Array.isArray(list) && list.length ? list : seed;
    } catch {
      return seed;
    }
  });

  // Skip saving in demo; otherwise persist per course
  React.useEffect(() => {
    if (showDemo) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(weakest));
    } catch { }
  }, [STORAGE_KEY, weakest, showDemo]);

  // ---------- Stats (unchanged) ----------

  const stats = showDemo
    ? [
      { label: "Leveling (xp)?", value: "-" },
      { label: "Current streak", value: 2 },
      { label: "Time studied", value: "1h 55m" },
    ]
    : [
      { label: "Leveling (xp)?", value: "-" },
      { label: "Current streak", value: 3 },
      { label: "Time studied", value: "2h 40m" },
    ];

  // Use a separate view variable to avoid redeclaration
  const demoWeakest = ["Extinction", "Generalization", "Discrimination"];
  const viewWeakest = showDemo ? demoWeakest : weakest;

  // ---------- Generate from weakest ----------
  function handleGenerateFromWeakConcepts() {
    const topics = Array.from(new Set((weakest || []).map((x) => x.trim()).filter(Boolean))).join(", ");
    setSelectedType?.("MCQ");
    setFocusTopics?.(topics);
    setFocusCount?.(10);
    goToQuizzes?.();
  }

  // ---------- Edit modal (matches your “Focus (optional)” style) ----------
  const [showEdit, setShowEdit] = React.useState(false);
  const [draft, setDraft] = React.useState(() => weakest);

  function openEdit() {
    setDraft(weakest.length ? weakest : [""]);
    setShowEdit(true);
  }
  function closeEdit() {
    setShowEdit(false);
  }
  function setAt(i, v) {
    setDraft((arr) => arr.map((x, idx) => (idx === i ? v : x)));
  }
  function addField() {
    setDraft((arr) => [...arr, ""]);
  }
  function removeAt(i) {
    setDraft((arr) => arr.filter((_, idx) => idx !== i));
  }
  function saveEdit() {
    const clean = Array.from(
      new Set(draft.map((x) => x.trim()).filter(Boolean))
    ).slice(0, 20); // soft cap
    setWeakest(clean.length ? clean : []);
    setShowEdit(false);
  }

  // ---------- UI ----------
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {stats.map((s) => (
        <Card key={s.label} className="p-6">
          <div className="text-sm text-indigo-200/80">{s.label}</div>
          <div className="mt-2 text-3xl font-extrabold text-white">{s.value}</div>
        </Card>
      ))}

      <Card className="p-6 md:col-span-3">
        <EyebrowTitle
          eyebrow="Focus"
          title="Weakest concepts"
          right={
            <button
              type="button"
              onClick={openEdit}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-1.5 text-sm text-indigo-200/90 hover:bg-white/5 hover:text-white"
              title="Edit weakest concepts"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25Zm15.71-9.04a1.004 1.004 0 0 0 0-1.42l-1.5-1.5a1.004 1.004 0 0 0-1.42 0l-1.12 1.12 3.75 3.75 1.29-1.29Z"
                />
              </svg>
              Edit
            </button>
          }
        />

        <div className="flex flex-wrap gap-2">
          {(weakest.length ? weakest : []).map((w) => (
            <span
              key={w}
              className="rounded-full border border-white/10 bg-slate-900/60 px-3 py-1 text-sm text-slate-200"
            >
              {w}
            </span>
          ))}
          {(!weakest || weakest.length === 0) && (
            <span className="text-sm text-slate-400">No concepts yet — click Edit to add.</span>
          )}
        </div>

        <div className="mt-4">
          <Button onClick={handleGenerateFromWeakConcepts}>Generate quiz</Button>
        </div>
      </Card>

      {/* ---------- Edit Modal ---------- */}
      {showEdit && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/60" onClick={closeEdit} />
          {/* Panel (same look/spacing as your Focus step modal) */}
          <Card
            className="relative z-10 w-full max-w-lg p-6 md:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-semibold text-white">Focus (optional)</h3>

            <div className="mt-4 space-y-3">
              {draft.map((val, i) => (
                <div key={i} className="relative">
                  <textarea
                    value={val}
                    onChange={(e) => setAt(i, e.target.value)}
                    placeholder={
                      i === 0 ? "Concept (optional)" : "Additional concept (optional)"
                    }
                    rows={2}
                    className="w-full rounded-xl border border-white/10 bg-slate-900/50 px-3 py-2 pr-12 text-sm text-white placeholder-slate-500"
                  />
                  {i === 0 ? (
                    <button
                      type="button"
                      onClick={addField}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-sm text-slate-300 hover:bg-white/5 hover:text-white"
                      aria-label="Add another concept"
                      title="Add concept"
                    >
                      ＋
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => removeAt(i)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-300 hover:bg-white/5 hover:text-white"
                      aria-label="Remove this concept"
                      title="Remove"
                    >
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M9 3h6a1 1 0 0 1 1 1v1h4v2h-1v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7H4V5h4V4a1 1 0 0 1 1-1Zm1 2v0h4v0H10Zm-2 4h1v10H8V9Zm4 0h1v10h-1V9Zm4 0h1v10h-1V9Z" />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <GhostButton type="button" onClick={closeEdit}>
                Cancel
              </GhostButton>
              <Button type="button" onClick={saveEdit}>
                Save
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
