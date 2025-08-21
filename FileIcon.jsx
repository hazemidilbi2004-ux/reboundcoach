// src/dashSections/ui/FileIcon.jsx
import React from "react";

/**
 * Usage:
 *   <FileIcon ext="pdf" /> or <FileIcon ext={extOf(name)} />
 * Colors are tuned to your dark theme.
 */
export default function FileIcon({ ext = "" }) {
  const e = String(ext || "").toLowerCase();

  // group some families together
  const family =
    e === "pdf" ? "pdf" :
    e === "doc" || e === "docx" ? "doc" :
    e === "ppt" || e === "pptx" ? "ppt" :
    e === "xls" || e === "xlsx" || e === "csv" ? "sheet" :
    e === "png" || e === "jpg" || e === "jpeg" || e === "gif" || e === "webp" ? "image" :
    e === "txt" || e === "md" ? "text" :
    e === "zip" || e === "rar" || e === "7z" ? "archive" :
    "other";

  const theme = {
    pdf:    "bg-rose-500/15 text-rose-300 ring-rose-400/25",
    doc:    "bg-blue-500/15 text-blue-300 ring-blue-400/25",
    ppt:    "bg-orange-500/15 text-orange-300 ring-orange-400/25",
    sheet:  "bg-emerald-500/15 text-emerald-300 ring-emerald-400/25",
    image:  "bg-indigo-500/15 text-indigo-300 ring-indigo-400/25",
    text:   "bg-slate-500/15 text-slate-200 ring-slate-400/20",
    archive:"bg-amber-500/15 text-amber-300 ring-amber-400/25",
    other:  "bg-slate-700/30 text-slate-300 ring-white/10",
  }[family];

  return (
    <div
      className={`grid h-10 w-10 place-items-center rounded-xl ring-1 ${theme}`}
      title={ext?.toUpperCase()}
    >
      <span className="text-[10px] font-bold tracking-wide">{(ext || "FILE").toUpperCase()}</span>
    </div>
  );
}
