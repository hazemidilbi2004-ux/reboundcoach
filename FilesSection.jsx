// src/dashSections/FilesSection.jsx
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, GhostButton, Card, useAppState } from "../App";
import { EyebrowTitle, EmptyState, FileIcon } from "./ui";
import { getLimit, PLANS_BY_KEY } from "../plans";
import { supabase } from "../lib/supabaseClient";

const BUCKET = "course-files";

// --- local modal styles (match your app theme) ---
const MODAL_CARD =
  "relative z-10 w-full max-w-md rounded-2xl border border-white/10 bg-slate-900/90 p-6 md:p-7 shadow-xl";
const FIELD =
  "rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40";
const BTN_CANCEL = "text-indigo-300 hover:text-indigo-200";

export default function FilesSection() {
  const nav = useNavigate();
  const { courseId } = useParams();
  const { plan } = useAppState();

  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showUpsell, setShowUpsell] = useState(false);
  const inputRef = useRef(null);

  // ⋯ menu state
  const [menuOpenId, setMenuOpenId] = useState(null);

  // Rename modal state
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameRow, setRenameRow] = useState(null);
  const [renameName, setRenameName] = useState("");
  const renameInputRef = useRef(null);

  // Delete modal state
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteRow, setDeleteRow] = useState(null);

  // Plan limits
  const maxFiles = getLimit(plan, "maxFiles");
  const isCapped = Number.isFinite(maxFiles);
  const reachedLimit = isCapped && files.length >= maxFiles;

  // Autofocus rename input
  useEffect(() => {
    if (!renameOpen) return;
    const id = setTimeout(() => {
      const el = renameInputRef.current;
      if (el) {
        el.focus();
        try {
          el.setSelectionRange(0, el.value.length);
        } catch {}
      }
    }, 0);
    return () => clearTimeout(id);
  }, [renameOpen]);

  // Load files for course
  useEffect(() => {
    let active = true;
    async function load() {
      if (!courseId) return;
      setLoading(true);
      const { data, error } = await supabase
        .from("files")
        .select("*")
        .eq("course_id", courseId)
        .order("created_at", { ascending: false });
      if (!active) return;
      if (error) {
        console.error("load files error", error);
        alert("Could not load files.");
        setFiles([]);
      } else {
        setFiles(data || []);
      }
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [courseId]);

  // Upload one file (Storage -> DB row)
  async function uploadOne(file) {
    const safeName = sanitizeName(file.name);
    const key = `${courseId}/${crypto?.randomUUID?.() || Date.now()}_${safeName}`;

    // 1) storage
    const { error: sErr } = await supabase
      .storage
      .from(BUCKET)
      .upload(key, file, {
        upsert: false,
        contentType: file.type || guessType(file.name),
      });
    if (sErr) {
      console.error("storage.upload error", sErr);
      sErr._stage = "storage.upload";
      throw sErr;
    }

    // 2) db row
    const { data, error: dErr } = await supabase
      .from("files")
      .insert([
        {
          course_id: courseId,
          name: file.name,
          path: key,
          mime: file.type || guessType(file.name),
          size_bytes: file.size,
        },
      ])
      .select("*")
      .single();

    if (dErr) {
      console.error("db insert error", dErr);
      dErr._stage = "db.insert";
      throw dErr;
    }
    return data;
  }

  function isVideoFile(file) {
    const t = (file?.type || "").toLowerCase();
    if (t.startsWith("video/")) return true;
    const ext = (file?.name || "").split(".").pop()?.toLowerCase();
    return ["mp4", "mov", "m4v", "avi", "mkv", "webm", "wmv"].includes(ext || "");
  }

  async function onUpload(e) {
    const incoming = Array.from(e.target.files || []);
    if (e.target) e.target.value = ""; // reset

    if (!incoming.length) return;
    if (!courseId) return alert("Open a course first.");

    // Reject videos
    const rejected = [];
    const nonVideo = incoming.filter((f) => {
      const bad = isVideoFile(f);
      if (bad) rejected.push(f.name);
      return !bad;
    });
    if (rejected.length) {
      alert(
        `Videos are not supported:\n• ${rejected
          .slice(0, 5)
          .join("\n• ")}${rejected.length > 5 ? "\n• ..." : ""}`
      );
    }
    if (!nonVideo.length) return;

    // Respect plan cap
    let allowed = nonVideo;
    if (isCapped) {
      const remaining = maxFiles - files.length;
      if (remaining <= 0) {
        setShowUpsell(true);
        return;
      }
      if (nonVideo.length > remaining) {
        allowed = nonVideo.slice(0, remaining);
        setShowUpsell(true);
      }
    }

    setUploading(true);
    try {
      const inserted = [];
      for (const f of allowed) {
        const row = await uploadOne(f);
        inserted.push(row);
      }
      setFiles((prev) => [...inserted, ...prev]); // prepend
    } catch (err) {
      console.error("upload error", err);
      const msg =
        (err && (err.message || err.error_description || err._stage)) ||
        "Unknown error";
      alert(`Upload failed (${err?._stage || "unknown stage"}): ${msg}`);
    } finally {
      setUploading(false);
    }
  }

  async function openFile(row) {
    const { data, error } = await supabase
      .storage
      .from(BUCKET)
      .createSignedUrl(row.path, 60);
    if (error) {
      console.error("open file error", error);
      alert("Could not open file.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noreferrer");
  }

  // Delete flow (modal) -> perform deletion helper
  async function performDelete(row) {
    // 1) remove from storage
    const { error: sErr } = await supabase.storage.from(BUCKET).remove([row.path]);
    if (sErr) {
      console.error("storage delete error", sErr);
      alert("Could not delete from storage.");
      return;
    }
    // 2) remove db row
    const { error: dErr } = await supabase.from("files").delete().eq("id", row.id);
    if (dErr) {
      console.error("db delete error", dErr);
      alert("Deleted from storage but not DB; try refresh.");
      return;
    }
    // 3) update UI
    setFiles((prev) => prev.filter((f) => f.id !== row.id));
  }

  function openDelete(row) {
    setMenuOpenId(null);
    setDeleteRow(row);
    setDeleteOpen(true);
  }
  async function confirmDelete() {
    if (!deleteRow) return;
    await performDelete(deleteRow);
    setDeleteOpen(false);
  }

  // Rename flow
  async function renameFile(row, nextName) {
    const next = (nextName || "").trim();
    if (!row || !next || next === row.name) return;
    const { error } = await supabase.from("files").update({ name: next }).eq("id", row.id);
    if (error) {
      console.error("rename error", error);
      alert("Could not rename.");
      return;
    }
    setFiles((prev) => prev.map((f) => (f.id === row.id ? { ...f, name: next } : f)));
  }
  function openRename(row) {
    setMenuOpenId(null);
    setRenameRow(row);
    const base = row?.name || "";
    const i = base.lastIndexOf(".");
    setRenameName(i > 0 ? base.slice(0, i) : base); // prefill without extension
    setRenameOpen(true);
  }
  function confirmRename(e) {
    e?.preventDefault?.();
    const safeName = ensureExtension(renameName.trim(), renameRow?.name, renameRow?.mime);
    renameFile(renameRow, safeName);
    setRenameOpen(false);
  }

  const premium = PLANS_BY_KEY.premium;

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {/* Uploader */}
      <Card className="p-6 md:col-span-1">
        <EyebrowTitle
          eyebrow="Upload"
          title="Files"
          right={
            <input
              ref={inputRef}
              type="file"
              multiple
              className="hidden"
              onChange={onUpload}
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,image/*" /* videos excluded */
            />
          }
        />
        <Button
          onClick={() => inputRef.current?.click()}
          disabled={reachedLimit || uploading}
          title={
            reachedLimit
              ? "Plan limit reached"
              : uploading
              ? "Uploading..."
              : "Upload files"
          }
        >
          {uploading ? "Uploading..." : "Upload files"}
        </Button>
        <p className="mt-3 text-xs text-slate-400">
          PDF, DOCX, PPTX supported.
          {isCapped && (
            <>
              {" "}
              <span className="text-amber-300">
                Free plan limit: {maxFiles} files.
              </span>
            </>
          )}
        </p>

        {/* Inline upsell */}
        {isCapped && (reachedLimit || showUpsell) && (
          <div className="mt-4 rounded-2xl border border-amber-400/20 bg-amber-500/10 p-4 text-sm text-amber-100">
            <div className="font-semibold text-amber-200">
              {premium.name} — {premium.priceDisplay}
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {premium.perks.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <div className="mt-3 flex gap-2">
              <Button
                onClick={() => nav("/upgrade")}
                className="bg-amber-600 hover:bg-amber-500 active:bg-amber-700"
              >
                Upgrade now
              </Button>
              <GhostButton
                onClick={() => setShowUpsell(false)}
                className="text-amber-200 hover:text-white hover:bg-amber-500/10"
              >
                Keep exploring
              </GhostButton>
            </div>
          </div>
        )}
      </Card>

      {/* Library */}
      <Card className="p-6 md:col-span-2">
        <EyebrowTitle eyebrow="Library" title="Course files" />
        {loading ? (
          <div className="text-sm text-slate-400">Loading…</div>
        ) : files.length === 0 ? (
          <EmptyState icon={<span aria-hidden>📄</span>} title="No files yet">
            Upload to begin.
          </EmptyState>
        ) : (
          <div className="space-y-3">
            {files.map((f) => (
              <div
                key={f.id}
                className="group flex items-center justify-between rounded-2xl border border-white/10 bg-slate-900/50 p-3 transition hover:bg-white/5"
              >
                <div className="flex items-center gap-3">
                  <FileIcon ext={extOf(f.name) || extFromMime(f.mime)} />
                  <div>
                    <div className="text-sm font-medium text-white">{f.name}</div>
                    <div className="text-xs text-slate-400">
                      {f.mime || "file"} • {fmtSize(f.size_bytes)} •{" "}
                      {new Date(f.created_at).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="relative flex items-center gap-2">
                  <GhostButton onClick={() => openFile(f)}>Open</GhostButton>

                  {/* More (⋯) */}
                  <GhostButton
                    aria-label="More actions"
                    title="More"
                    onClick={() =>
                      setMenuOpenId((id) => (id === f.id ? null : f.id))
                    }
                    className="px-2"
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                      <circle cx="5" cy="12" r="2" fill="currentColor" />
                      <circle cx="12" cy="12" r="2" fill="currentColor" />
                      <circle cx="19" cy="12" r="2" fill="currentColor" />
                    </svg>
                  </GhostButton>

                  {/* Popover menu */}
                  {menuOpenId === f.id && (
                    <div
                      className="absolute right-0 top-8 z-20 w-36 rounded-xl border border-white/10 bg-slate-900/95 p-1 text-sm shadow-lg backdrop-blur"
                      onMouseLeave={() => setMenuOpenId(null)}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        className="w-full rounded-lg px-3 py-2 text-left text-slate-200 hover:bg-white/5"
                        onClick={() => openRename(f)}
                      >
                        Rename
                      </button>
                      <button
                        className="w-full rounded-lg px-3 py-2 text-left text-rose-300 hover:bg-rose-500/10 hover:text-rose-200"
                        onClick={() => openDelete(f)}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Rename Modal */}
      {renameOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setRenameOpen(false)}
          />
          {/* Panel */}
          <div className={MODAL_CARD} role="dialog" aria-modal="true" aria-label="Rename file">
            <h3 className="text-xl font-semibold text-white">Rename file</h3>

            <form className="mt-4 space-y-4" onSubmit={confirmRename}>
              <div>
                <div className="mb-1 text-sm text-slate-300">New name</div>
                <input
                  ref={renameInputRef}
                  value={renameName}
                  onChange={(e) => setRenameName(e.target.value)}
                  placeholder="e.g., Lecture 3 notes.pdf"
                  className={`${FIELD} w-full`}
                />
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <GhostButton
                  type="button"
                  className={BTN_CANCEL}
                  onClick={() => setRenameOpen(false)}
                >
                  Cancel
                </GhostButton>
                <Button type="submit">Save</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deleteOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setDeleteOpen(false)}
          />
          {/* Panel */}
          <div className={MODAL_CARD} role="dialog" aria-modal="true" aria-label="Delete file">
            <h3 className="text-xl font-semibold text-white">Delete file</h3>
            <div className="mt-3 text-sm text-slate-300">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-white">{deleteRow?.name}</span>?
              <br />
              This will remove it from storage and your library.
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <GhostButton
                type="button"
                className={BTN_CANCEL}
                onClick={() => setDeleteOpen(false)}
              >
                Cancel
              </GhostButton>
              <Button
                onClick={confirmDelete}
                className="bg-rose-600 hover:bg-rose-500 active:bg-rose-700"
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function sanitizeName(name) {
  return (name || "").replace(/[^\w.\-]+/g, "_");
}
function extOf(name) {
  const s = String(name || "");
  const i = s.lastIndexOf(".");
  if (i <= 0 || i === s.length - 1) return "";
  return s.slice(i + 1).toLowerCase();
}
function extFromMime(mime) {
  const m = String(mime || "").toLowerCase();
  if (!m) return "";
  if (m === "application/pdf") return "pdf";
  if (m.includes("wordprocessingml")) return "docx";
  if (m.includes("presentationml")) return "pptx";
  if (m === "text/plain") return "txt";
  if (m.startsWith("image/")) return m.replace("image/", ""); // png, jpeg, webp, gif...
  return "";
}
function ensureExtension(name, prevName, mime) {
  const hasNewExt = !!extOf(name);
  if (hasNewExt) return name; // user typed extension
  const prevExt = extOf(prevName) || extFromMime(mime);
  return prevExt ? `${name}.${prevExt}` : name;
}
function guessType(name) {
  const ext = extOf(name);
  if (ext === "pdf") return "application/pdf";
  if (ext === "docx") return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (ext === "doc") return "application/msword";
  if (ext === "pptx") return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  if (ext === "ppt") return "application/vnd.ms-powerpoint";
  if (ext === "txt") return "text/plain";
  if (["png", "jpg", "jpeg", "gif", "webp"].includes(ext)) return `image/${ext === "jpg" ? "jpeg" : ext}`;
  return "application/octet-stream";
}
function fmtSize(bytes) {
  const n = Number(bytes || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
