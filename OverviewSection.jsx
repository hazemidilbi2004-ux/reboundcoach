import React from "react";
import { useParams, useLocation } from "react-router-dom";
import { Button, GhostButton, Card } from "../App";
import { EyebrowTitle, Check } from "./ui";

/* ========================================================================
   Overview (editable: Course title + description) + Highlights (3/2 split)
   - Avoids redeclaring `courseId` and `title` by renaming props internally.
   - Calls onRename() so the big header updates immediately.
   ======================================================================== */

export default function CourseOverview({
  courseId: propCourseId,
  title: headerTitle = "Untitled Course",
  onRename,
}) {
  // Route params (fallback if prop not supplied)
  const params = useParams?.() || {};
  const courseId = propCourseId ?? params.courseId;

  const location = useLocation?.();
  const qs = new URLSearchParams(location?.search || "");
  const isDemo = courseId === "psych210" || qs.get("demo") === "1";
  const seedPsych = qs.get("seed") === "psych210";
  const showDemo = isDemo || seedPsych;

  // Demo copy
  const demoIntro =
    "Welcome to the Psych 210 demo. You’ll see pre-filled goals, notes, and a sample study plan so you know what to expect.";
  const demoHighlights = [
    "Read Chapter 1 — Learning & Memory",
    "10-question MCQ on conditioning",
    "Reflection: classical vs operant (200 words)",
  ];
  const demoActivity = [
    "Uploaded Syllabus.pdf",
    "Generated Chapter 1 summary",
    "Quiz: Conditioning (8/10)",
  ];

  // -------- initial meta (seed from existing course if any) --------
  function readInitial() {
    try {
      const localKey = `courseMeta__${courseId || "default"}`;
      const rawMeta = localStorage.getItem(localKey);
      if (rawMeta) {
        const m = JSON.parse(rawMeta);
        return {
          metaTitle: (m?.title || "Course").trim(),
          description: (m?.description || "").trim(),
        };
      }
      // fall back to created course data (Dashboard stores under "courses")
      const courses = JSON.parse(localStorage.getItem("courses") || "[]");
      const found = courses.find((c) => c.id === courseId);
      if (found) {
        return {
          metaTitle: (found.title || "Course").trim(),
          description: (found.description || "").trim(),
        };
      }
    } catch {}
    // demo/default
    return showDemo
      ? { metaTitle: "Psychology 210 — Learning & Memory", description: "" }
      : { metaTitle: "Course", description: "" };
  }

  // Tab character for textarea indents
  const TAB = "\t";

  function handleTitleKeyDown(e) {
    if (e.key === "Tab") e.stopPropagation();
  }

  function handleDescKeyDown(e, draft, setDraft) {
    if (e.key !== "Tab") return;
    e.preventDefault();
    e.stopPropagation();

    const el = e.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const val = draft ?? "";

    if (start === end) {
      const next = val.slice(0, start) + TAB + val.slice(end);
      setDraft(next);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + TAB.length;
      });
      return;
    }

    const lineStart = val.lastIndexOf("\n", start - 1) + 1;
    const lineEnd = end;
    const block = val.slice(lineStart, lineEnd);
    const lines = block.split("\n");

    if (!e.shiftKey) {
      const indented = lines.map((l) => TAB + l).join("\n");
      const next = val.slice(0, lineStart) + indented + val.slice(lineEnd);
      setDraft(next);
      const newStart = start + TAB.length;
      const newEnd = end + TAB.length * lines.length;
      requestAnimationFrame(() => {
        el.selectionStart = newStart;
        el.selectionEnd = newEnd;
      });
    } else {
      let removedFirst = 0;
      let removedTotal = 0;
      const outdented = lines.map((l, idx) => {
        if (l.startsWith(TAB)) {
          if (idx === 0 && start === lineStart) removedFirst = TAB.length;
          removedTotal += TAB.length;
          return l.slice(TAB.length);
        }
        const m = l.match(/^ {1,2}/);
        if (m) {
          if (idx === 0 && start === lineStart) removedFirst = m[0].length;
          removedTotal += m[0].length;
          return l.slice(m[0].length);
        }
        return l;
      });

      const next = val.slice(0, lineStart) + outdented.join("\n") + val.slice(lineEnd);
      setDraft(next);
      const newStart = Math.max(lineStart, start - removedFirst);
      const newEnd = Math.max(lineStart, end - removedTotal);
      requestAnimationFrame(() => {
        el.selectionStart = newStart;
        el.selectionEnd = newEnd;
      });
    }
  }

  // Local meta state (renamed keys to avoid clashing with prop `title`)
  const [{ metaTitle, description }, setMeta] = React.useState(readInitial);

  // Persist whenever it changes (skip demo)
  React.useEffect(() => {
    if (showDemo) return;
    const localKey = `courseMeta__${courseId || "default"}`;
    try {
      localStorage.setItem(localKey, JSON.stringify({ title: metaTitle, description }));
    } catch {}
  }, [courseId, metaTitle, description, showDemo]);

  // Keep Dashboard list in sync for user-created courses
  function syncCoursesList(next) {
    try {
      const arr = JSON.parse(localStorage.getItem("courses") || "[]");
      const idx = arr.findIndex((c) => c.id === courseId);
      if (idx >= 0) {
        arr[idx] = { ...arr[idx], ...next };
        localStorage.setItem("courses", JSON.stringify(arr));
      }
    } catch {}
  }

  // -------- Edit modal --------
  const [showEdit, setShowEdit] = React.useState(false);
  const [draftTitle, setDraftTitle] = React.useState(headerTitle);
  const [draftDesc, setDraftDesc] = React.useState(description);

  function openEdit() {
    setDraftTitle(headerTitle);
    setDraftDesc(description);
    setShowEdit(true);
  }
  function closeEdit() {
    setShowEdit(false);
  }
  function saveEdit() {
    const cleanTitle = (draftTitle || "Course").trim();
    const cleanDesc = (draftDesc || "").trim();

    // Update local meta (for intro), keep list + header in sync
    setMeta({ metaTitle: cleanTitle, description: cleanDesc });
    syncCoursesList({ title: cleanTitle, description: cleanDesc });
    onRename?.(cleanTitle);

    setShowEdit(false);
  }

  return (
    <div className="grid gap-6 md:grid-cols-5">
      {/* LEFT: Class intro (spans 3) */}
      <Card className="p-6 md:col-span-3">
        <EyebrowTitle
          eyebrow="Class intro"
          title={headerTitle}
          right={
            <button
              type="button"
              onClick={openEdit}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-1.5 text-sm text-indigo-200/90 hover:bg-white/5 hover:text-white"
              aria-label="Edit course title & intro"
              title="Edit course title & intro"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25Zm15.71-9.04a1.004 1.004 0 0 0 0-1.42l-1.5-1.5a1.004 1.004 0 0 0-1.42 0l-1.12 1.12 3.75 3.75 1.29-1.29Z"
                />
              </svg>
              <span>Edit</span>
            </button>
          }
        />

        <p className="whitespace-pre-wrap text-sm text-slate-300">
          {showDemo
            ? demoIntro
            : (description || "No intro yet — click Edit to add your course description.")}
        </p>
      </Card>

      {/* RIGHT: Highlights (spans 2) */}
      <Card className="p-6 md:col-span-2">
        <EyebrowTitle eyebrow="Highlights" title="This week" />
        <ul className="space-y-2 text-sm text-slate-300">
          {(showDemo
            ? demoHighlights
            : ["Read Chapter 3", "Do 10-question MCQ", "Reflection prompts ×3"]
          ).map((h) => (
            <li key={h} className="flex items-center gap-2">
              <Check /> {h}
            </li>
          ))}
        </ul>
      </Card>

      {/* RECENT */}
      <Card className="p-6 md:col-span-5">
        <EyebrowTitle eyebrow="Recent" title="Activity timeline" />
        <div className="grid gap-4 md:grid-cols-3">
          {(showDemo
            ? demoActivity
            : ["Uploaded Lecture3.pdf", "Summarized Lecture2", "Quiz: Conditioning (7/10)"]
          ).map((x) => (
            <div
              key={x}
              className="rounded-2xl border border-white/10 bg-slate-900/40 p-4 text-sm text-slate-300"
            >
              {x}
            </div>
          ))}
        </div>
      </Card>

      {/* ---------- Edit Modal ---------- */}
      {showEdit && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/60" onClick={closeEdit} />
          {/* Panel */}
          <Card
            className="relative z-10 w-full max-w-lg p-6 md:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-semibold text-white">Edit course</h3>

            <div className="mt-4 space-y-3">
              <div className="relative">
                <input
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  onKeyDown={handleTitleKeyDown}
                  placeholder="Course title"
                  className="w-full rounded-xl border border-white/10 bg-slate-900/50 px-3 py-2 pr-12 text-sm text-white placeholder-slate-500"
                />
              </div>
              <div className="relative">
                <textarea
                  value={draftDesc}
                  onChange={(e) => setDraftDesc(e.target.value)}
                  onKeyDown={(e) => handleDescKeyDown(e, draftDesc, setDraftDesc)}
                  placeholder="Class intro (optional)"
                  rows={3}
                  className="w-full rounded-xl border border-white/10 bg-slate-900/50 px-3 py-2 pr-12 text-sm text-white placeholder-slate-500"
                />
              </div>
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
