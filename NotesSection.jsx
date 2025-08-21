// src/dashSections/NotesSection.jsx
import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Button, GhostButton, Card } from "../App";
import { EyebrowTitle } from "./ui";
import { supabase } from "../lib/supabaseClient";


/* ========================================================================
   Notes — now with Export modal (PDF / DOCX / MD / TXT)
   ======================================================================== */

export default function NotesSection({ courseId }) {
  // Sample copy (keep or replace with your data)

  const location = useLocation?.();
  const qs = new URLSearchParams(location?.search || "");
  const isDemo = courseId === "psych210" || qs.get("demo") === "1";
  const seedPsych = qs.get("seed") === "psych210";

  const sampleNotes = `# Classical Conditioning
- **UCS** → food
- **UCR** → salivation
- **CS**  → bell
- **CR**  → salivation to bell

> Pairing neutral stimulus with UCS repeatedly produces learned response.`;

  const demoManual = `# Psych 210 — Week 1 (demo)
- Classical vs. operant conditioning
- Acquisition → Extinction → Spontaneous recovery
- Generalization & discrimination
- Example: bell → salivation`;

  const demoAi = `# Demo Notes — Conditioning
- UCS: food → UCR: salivation
- CS: bell + UCS → CR: salivation to bell
- Key ideas: acquisition, extinction, generalization, discrimination
- Tip: Pair consistently, then test without UCS`;


  const sampleSummary = `**Summary:**
Classical conditioning forms associations between stimuli. After repeated pairings, a neutral stimulus becomes conditioned, eliciting a learned response (salivation).`;

  // State
  const [manual, setManual] = useState("");
  const [ai, setAi] = useState("");

  const firstRunManual = useRef(true);
  const firstRunAi = useRef(true);

  useEffect(() => {
    if (!courseId) return;
    let on = true;
    (async () => {
      const { data, error } = await supabase
        .from("notes")
        .select("kind, content")
        .eq("course_id", courseId)
        .in("kind", ["manual", "ai"]);

      if (error) {
        console.error("load notes error", error);
        return;
      }

      const map = Object.fromEntries((data || []).map(r => [r.kind, r.content]));
      // Fallbacks: only if DB returned empty
      setManual(map.manual ?? (isDemo || seedPsych
        ? demoManual
        : "# My raw notes\n- Pavlov dogs example\n- Acquisition vs. extinction"));
      setAi(map.ai ?? (isDemo || seedPsych ? demoAi : sampleNotes));

      // Prevent first autosave firing immediately after load
      firstRunManual.current = true;
      firstRunAi.current = true;
    })();
    return () => { on = false; };
  }, [courseId]);

  useEffect(() => {
    if (!courseId) return;
    if (firstRunManual.current) { firstRunManual.current = false; return; }

    const t = setTimeout(async () => {
      const payload = {
        course_id: courseId,
        kind: "manual",
        content: manual,
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase
        .from("notes")
        .upsert(payload, { onConflict: "course_id,kind" });
      if (error) console.error("save manual error", error);
    }, 600);

    return () => clearTimeout(t);
  }, [manual, courseId]);



  useEffect(() => {
    if (!courseId) return;
    if (firstRunAi.current) { firstRunAi.current = false; return; }

    const t = setTimeout(async () => {
      const payload = {
        course_id: courseId,
        kind: "ai",
        content: ai,
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase
        .from("notes")
        .upsert(payload, { onConflict: "course_id,kind" });
      if (error) console.error("save ai error", error);
    }, 600);

    return () => clearTimeout(t);
  }, [ai, courseId]);





  // Export modal state
  const [showExport, setShowExport] = useState(false);
  const [exportFormat, setExportFormat] = useState("pdf"); // pdf | docx | md | txt
  const [exportName, setExportName] = useState("notes");
  const [exportTarget, setExportTarget] = useState("manual"); // manual | ai

  // Refs to preserve caret/scroll on programmatic edits
  const manualRef = useRef(null);
  const aiRef = useRef(null);

  // Helpers to apply text transforms while preserving caret + scroll
  function applyWithCaret(ref, setFn, transform) {
    const el = ref.current;
    const selStart = el?.selectionStart ?? null;
    const selEnd = el?.selectionEnd ?? null;
    const prevScroll = el?.scrollTop ?? 0;

    setFn((prev) => transform(prev));

    // Restore in next frame after DOM updates
    requestAnimationFrame(() => {
      const el2 = ref.current;
      if (!el2) return;
      const len = el2.value.length;
      if (selStart !== null && selEnd !== null) {
        const s = Math.min(selStart, len);
        const e = Math.min(selEnd, len);
        try {
          el2.setSelectionRange(s, e);
        } catch { }
      }
      el2.scrollTop = prevScroll;
      // keep focus where it was
      if (document.activeElement !== el2) el2.focus();
    });
  }

  // Actions
  const cleanManual = () =>
    applyWithCaret(manualRef, setManual, (m) =>
      m.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim()
    );

  const summarizeManual = () =>
    applyWithCaret(
      manualRef,
      setManual,
      (m) => (m.endsWith("\n") ? m : m + "\n") + "\n" + sampleSummary
    );

  const reformatAi = () =>
    applyWithCaret(
      aiRef,
      setAi,
      (m) => (m.endsWith("\n") ? m : m + "\n") + "\n— Reformatted with headings, bullets, quotes."
    );

  const regenerateAi = () => applyWithCaret(aiRef, setAi, () => sampleNotes);

  // ---------- Card Focus ----------
  const [focusedNotes, setFocusedNotes] = useState(null); // null | "manual" | "ai"

  // Guards: ignore double-tap on interactive elements
  const requestManualFocus = (e) => {
    if (e.target.closest?.("textarea,button,[role='button'],a,input,label,svg,path,pre"))
      return;
    setFocusedNotes("manual");
  };
  const requestAiFocus = (e) => {
    if (e.target.closest?.("textarea,pre,button,[role='button'],a,input,label,svg,path"))
      return;
    setFocusedNotes("ai");
  };

  // Lock body scroll while focused
  useEffect(() => {
    if (!focusedNotes) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [focusedNotes]);

  // Esc to close
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setFocusedNotes(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Use "\t" for a real tab stop. Prefer 2 spaces? set TAB = "  " instead.
  const TAB = "\t";

  function handleNotesTab(e, ref, draft, setDraft) {
    if (e.key !== "Tab") return;

    // We own Tab inside these textareas
    e.preventDefault();
    e.stopPropagation();

    const el = ref.current;
    if (!el) return;

    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const val = draft ?? "";

    // Single-caret: insert a tab at cursor
    if (start === end) {
      const next = val.slice(0, start) + TAB + val.slice(end);
      setDraft(next);
      requestAnimationFrame(() => {
        const el2 = ref.current;
        if (!el2) return;
        const pos = start + TAB.length;
        el2.selectionStart = el2.selectionEnd = pos;
      });
      return;
    }

    // Multi-line selection: indent (Tab) / outdent (Shift+Tab)
    const lineStart = val.lastIndexOf("\n", start - 1) + 1;
    const lineEnd = end;
    const block = val.slice(lineStart, lineEnd);
    const lines = block.split("\n");

    if (!e.shiftKey) {
      // INDENT: prepend TAB to every selected line
      const indented = lines.map((l) => TAB + l).join("\n");
      const next = val.slice(0, lineStart) + indented + val.slice(lineEnd);
      setDraft(next);
      requestAnimationFrame(() => {
        const el2 = ref.current;
        if (!el2) return;
        el2.selectionStart = start + TAB.length;
        el2.selectionEnd = end + TAB.length * lines.length;
      });
    } else {
      // OUTDENT: remove one leading TAB or up to 2 spaces per line
      let removedFirst = 0,
        removedTotal = 0;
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
      requestAnimationFrame(() => {
        const el2 = ref.current;
        if (!el2) return;
        const newStart = Math.max(lineStart, start - removedFirst);
        const newEnd = Math.max(lineStart, end - removedTotal);
        el2.selectionStart = newStart;
        el2.selectionEnd = newEnd;
      });
    }
  }

  // -------------------------- Export helpers --------------------------
  function openExport(target) {
    setExportTarget(target);
    setExportName(target === "ai" ? "generated-notes" : "notes");
    setShowExport(true);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function exportNotes({ format, name, content }) {
    const safe = (name || "notes").replace(/[^\w\-]+/g, "_");
    const text = String(content ?? "").replace(/\r\n/g, "\n");

    if (format === "txt" || format === "md") {
      const mime =
        format === "md"
          ? "text/markdown;charset=utf-8"
          : "text/plain;charset=utf-8";
      downloadBlob(new Blob([text], { type: mime }), `${safe}.${format}`);
      return;
    }

    if (format === "docx") {
      try {
        const docx = await import(/* @vite-ignore */ "https://esm.sh/docx@8?bundle");

        const { Document, Packer, Paragraph } = docx;
        const paragraphs = text.split("\n").map((line) => new Paragraph(line || " "));
        const doc = new Document({ sections: [{ children: paragraphs }] });
        const blob = await Packer.toBlob(doc);
        downloadBlob(blob, `${safe}.docx`);
      } catch (e) {
        alert("DOCX export requires the 'docx' package. Run: npm i docx");
      }
      return;
    }

    if (format === "pdf") {
      try {
        const { jsPDF } = await import(/* @vite-ignore */ "https://esm.sh/jspdf@2.5.1?bundle");
        const doc = new jsPDF({ unit: "pt", format: "a4" });
        doc.setFontSize(12);
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 40;
        const maxWidth = pageWidth - margin * 2;
        const lines = doc.splitTextToSize(text, maxWidth);
        let y = 60;
        const lineHeight = 16;

        lines.forEach((line) => {
          if (y > pageHeight - 60) {
            doc.addPage();
            y = 60;
          }
          doc.text(line, margin, y);
          y += lineHeight;
        });

        doc.save(`${safe}.pdf`);
      } catch (e) {
        // Fallback: open print window so user can "Save as PDF"
        const w = window.open("", "_blank");
        w.document.write(
          `<pre style="white-space:pre-wrap;font:14px/1.5 system-ui, -apple-system, Segoe UI, Roboto, sans-serif; padding:24px; color:#111;">${text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")}</pre>`
        );
        w.document.close();
        w.focus();
        w.print();
      }
      return;
    }
  }

  // ------------------------------- UI -------------------------------
  return (
    <div className="space-y-6">
      {/* IMPORTANT: when focused, do NOT render background grid to avoid duplicate inputs */}
      {!focusedNotes && (
        <div className="grid gap-6 md:grid-cols-2">
          <div onDoubleClick={requestManualFocus}>
            <ManualNotesCard
              textareaRef={manualRef}
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              onExport={() => openExport("manual")}
              onClean={cleanManual}
              onSummarize={summarizeManual}
              onKeyDown={(e) => handleNotesTab(e, manualRef, manual, setManual)}
            />
          </div>
          <div onDoubleClick={requestAiFocus}>
            <AiNotesCard
              textareaRef={aiRef}
              value={ai}
              onChange={(e) => setAi(e.target.value)}
              onExport={() => openExport("ai")}
              onReformat={reformatAi}
              onRegenerate={regenerateAi}
              onKeyDown={(e) => handleNotesTab(e, aiRef, ai, setAi)}
            />
          </div>
        </div>
      )}

      {/* Focus overlay — darker backdrop + ring to emphasize border */}
      {focusedNotes && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFocusedNotes(null);
          }}
          onDoubleClick={(e) => {
            if (!e.target.closest?.("textarea,pre,button,[role='button'],a,input,label,svg,path")) {
              setFocusedNotes(null);
            }
          }}
        >
          <div className="w-full max-w-5xl px-4">
            <div className="rounded-2xl ring-1 ring-white/20">
              {focusedNotes === "manual" ? (
                <ManualNotesCard
                  textareaRef={manualRef}
                  value={manual}
                  onChange={(e) => setManual(e.target.value)}
                  onExport={() => exportText("manual")}
                  onClean={cleanManual}
                  onSummarize={summarizeManual}
                />
              ) : (
                <AiNotesCard
                  textareaRef={aiRef}
                  value={ai}
                  onChange={(e) => setAi(e.target.value)}
                  onExport={() => exportText("ai")}
                  onReformat={reformatAi}
                  onRegenerate={regenerateAi}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---------- Export Modal ---------- */}
      {showExport && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setShowExport(false)}
          />
          {/* Panel */}
          <Card
            className="relative z-10 w-full max-w-md p-6 md:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-semibold text-white">Export notes</h3>
            <p className="mt-1 text-sm text-slate-400">
              {exportTarget === "ai" ? "Generated notes" : "My notes"}
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <label className="text-sm text-slate-300">File name</label>
                <input
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900/50 px-3 py-2 text-sm text-white placeholder:text-slate-500"
                  value={exportName}
                  onChange={(e) => setExportName(e.target.value)}
                  placeholder="notes"
                />
              </div>
              <div>
                <label className="text-sm text-slate-300">Format</label>
                <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                  {["pdf", "docx", "md", "txt"].map((fmt) => (
                    <button
                      key={fmt}
                      onClick={() => setExportFormat(fmt)}
                      className={`rounded-xl border px-3 py-2 ${exportFormat === fmt
                        ? "border-indigo-400 bg-indigo-500/10 text-white"
                        : "border-white/10 text-slate-300 hover:bg-white/5"
                        }`}
                    >
                      {fmt.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <GhostButton onClick={() => setShowExport(false)}>Cancel</GhostButton>
              <Button
                onClick={async () => {
                  const content =
                    exportTarget === "ai" ? String(ai || "") : String(manual || "");
                  if (!content.trim()) {
                    alert("No notes to export.");
                    return;
                  }
                  await exportNotes({
                    format: exportFormat,
                    name: exportName,
                    content,
                  });
                  setShowExport(false);
                }}
              >
                Export
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

/* ---------- Stable card components (outside NotesSection to avoid remounts) ---------- */
const ManualNotesCard = React.memo(function ManualNotesCard({
  textareaRef,
  value,
  onChange,
  onExport,
  onClean,
  onSummarize,
  onKeyDown,
}) {
  return (
    <Card className="p-6">
      <EyebrowTitle
        eyebrow="Manual"
        title="My Notes"
        right={<Button onClick={onExport}>Export</Button>}
      />

      <textarea
        ref={textareaRef}
        className="h-72 w-full resize-y rounded-2xl border border-white/10 bg-slate-900/60 p-4 text-sm text-white placeholder:text-slate-500 focus:outline-none"
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        placeholder="Write or paste your notes…"
      />
      <div className="mt-3 flex gap-2">
        <GhostButton onClick={onClean}>Clean this note</GhostButton>
        <GhostButton onClick={onSummarize}>Summarize</GhostButton>
      </div>
    </Card>
  );
});

const AiNotesCard = React.memo(function AiNotesCard({
  textareaRef,
  value,
  onChange,
  onExport,
  onReformat,
  onRegenerate,
  onKeyDown,
}) {
  return (
    <Card className="p-6">
      <EyebrowTitle
        eyebrow="AI"
        title="My Notes"
        right={<Button onClick={onExport}>Export</Button>}
      />

      <textarea
        ref={textareaRef}
        className="h-72 w-full resize-y rounded-2xl border border-white/10 bg-slate-900/60 p-4 text-sm text-white placeholder:text-slate-500 focus:outline-none"
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        placeholder="Edit or extend the generated notes…"
      />
      <div className="mt-3 flex gap-2">
        <GhostButton onClick={onReformat}>Reformat</GhostButton>
        <GhostButton onClick={onRegenerate}>Regenerate</GhostButton>
      </div>
    </Card>
  );
});
