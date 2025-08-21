// src/Dashboard.jsx
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Routes, Route, useNavigate, useParams } from "react-router-dom";
import { brand, Button, GhostButton, Badge, Card, useAppState } from "./App";
import { getLimit, PLANS_BY_KEY } from "./plans";
import { supabase } from "./lib/supabaseClient";


// Sections + shared UI atoms
import {
  CourseOverview,
  FilesSection,
  NotesSection,
  ChatSection,
  QuizzesSection,
  ProgressSection,
  GoalsSection,
  EyebrowTitle, // used in DashboardHome header/CTAs
  // EmptyState, FileIcon // <- available too if you ever need them here
} from "./dashSections";



export default function Dashboard() {
  return (
    <Routes>
      <Route index element={<DashboardHome />} />
      <Route path="course/:courseId" element={<CoursePage />} />
    </Routes>
  );
}

const ENABLE_REFLECTION = false; // ← hard OFF for now

/* ========================================================================
   Dashboard Home (empty state or courses grid)
   ======================================================================== */
function DashboardHome() {
  const nav = useNavigate();
  const { authed, plan } = useAppState();
  const OWNER = "demo"; // dev-only; we'll replace with real auth later


  // Courses state (starts empty)
  const [courses, setCourses] = useState([]);
  // course_id -> percentage complete (0..100) from DB view
  const [progressByCourse, setProgressByCourse] = useState({});

  useEffect(() => {
    let on = true;
    (async () => {
      const { data, error } = await supabase
        .from("course_progress")
        .select("course_id, pct, owner")
        .eq("owner", OWNER); // OWNER = "demo" from earlier steps

      if (!error && on) {
        const map = Object.fromEntries((data || []).map(r => [r.course_id, r.pct]));
        setProgressByCourse(map);
      } else if (error) {
        console.error("load progress error", error);
      }
    })();
    return () => { on = false; };
  }, []); // run on mount



  // Map courseId -> number of files (from localStorage shim until FilesSection is DB-backed)
  const filesCountById = React.useMemo(() => {
    try {
      const list = JSON.parse(localStorage.getItem("courses") || "[]");
      const m = {};
      for (const c of list) m[c.id] = Array.isArray(c.files) ? c.files.length : 0;
      return m;
    } catch {
      return {};
    }
  }, [courses.length]); // recompute when courses change


  useEffect(() => {
    let on = true;
    (async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("*")
        .eq("owner", OWNER)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("load courses error", error);
        return;
      }
      if (on) setCourses(data || []);
    })();
    return () => { on = false; };
  }, []);


  // --- Upgrade banner (Free plan) ---
  const [showUpgradeBanner, setShowUpgradeBanner] = useState(false);
  const ENABLE_UPGRADE_BANNER = true;
  const isFilesUpsellOpen = false;

  // Show banner again on fresh login
  const prevAuthedRef = useRef(false);
  // Feature flags

  useEffect(() => {
    const wants = sessionStorage.getItem("afterLoginCreateCourse") === "1";
    if (!wants) return;

    const prefillTitle = sessionStorage.getItem("afterLoginCreateCourseTitle") || "";

    // Open the create modal at Step 1 and prefill Title, if any
    setCreateStep(1);
    setShowCreateModal(true);
    if (prefillTitle) setCcTitle(prefillTitle);

    // One-shot: clear flags so refresh doesn’t re-open
    sessionStorage.removeItem("afterLoginCreateCourse");
    sessionStorage.removeItem("afterLoginCreateCourseTitle");
  }, []);


  useEffect(() => {
    if (!ENABLE_UPGRADE_BANNER) return setShowUpgradeBanner(false);
    if (!authed || plan !== "free") return setShowUpgradeBanner(false);
    const dismissed = sessionStorage.getItem("upgradeBannerDismissed") === "1";
    setShowUpgradeBanner(!dismissed && !isFilesUpsellOpen);
  }, [authed, plan, isFilesUpsellOpen]);

  // Upgrade banner controller: shows once per real login in this tab.
  // - First Dashboard mount after login: clear the old dismissal and show (if Free)
  // - After dismiss: it stays hidden until you sign out (or refresh)
  useEffect(() => {
    if (!authed) return;

    const handledKey = "bannerLoginHandled";
    const dismissedKey = "upgradeBannerDismissed";

    // First mount after a real login in this tab?
    const firstLoginThisTab = !sessionStorage.getItem(handledKey);
    if (firstLoginThisTab) {
      sessionStorage.setItem(handledKey, "1");
      // New session -> forget any prior dismissal from a previous user session
      sessionStorage.removeItem(dismissedKey);
    }

    const dismissed = sessionStorage.getItem(dismissedKey) === "1";

    setShowUpgradeBanner(
      ENABLE_UPGRADE_BANNER &&
      plan === "free" &&
      !isFilesUpsellOpen &&
      !dismissed
    );
  }, [authed, plan, isFilesUpsellOpen]);

  // ----- Edit course (title + description) -----
  const [showEditCourseModal, setShowEditCourseModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");

  function openEditCourse(c) {
    setEditId(c.id);
    setEditTitle(c.title || "");
    setEditDesc(c.description || "");
    setShowEditCourseModal(true);
  }

  function cancelEditCourse() {
    setShowEditCourseModal(false);
    setEditId(null);
    setEditTitle("");
    setEditDesc("");
  }

  async function saveEditCourse() {
    if (!editId) return;

    const updates = {
      title: (editTitle || "Untitled Course").trim(),
      description: (editDesc || "").trim(),
    };

    // If you've wired Supabase already, update DB (OWNER from earlier steps)
    // Remove/skip this block if you haven't added Supabase yet.
    try {
      if (typeof supabase !== "undefined") {
        const { error } = await supabase
          .from("courses")
          .update(updates)
          .eq("id", editId)
          .eq("owner", OWNER); // dev-only owner; will be auth.uid() later
        if (error) throw error;
      }
    } catch (err) {
      console.error("saveEditCourse error", err);
      alert("Could not save changes (DB). Check console.");
      return;
    }

    // Update UI list
    setCourses(prev => prev.map(c => (c.id === editId ? { ...c, ...updates } : c)));

    // (Optional) Keep your localStorage shim in sync until CoursePage is DB-backed
    try {
      const list = JSON.parse(localStorage.getItem("courses") || "[]");
      const next = list.map(c => (c.id === editId ? { ...c, ...updates } : c));
      localStorage.setItem("courses", JSON.stringify(next));
    } catch { }

    cancelEditCourse();
  }



  const hasCourses = courses.length > 0;

  /* ==========================
     Delete modal (matches Sign out)
     ========================== */
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);

  function handleDeleteCourse(courseId) {
    setPendingDeleteId(courseId);
    setShowDeleteModal(true);
  }
  async function confirmDeleteCourse() {
    if (!pendingDeleteId) return;

    // 1) delete in DB
    const { error } = await supabase
      .from("courses")
      .delete()
      .eq("id", pendingDeleteId)
      .eq("owner", OWNER);

    if (error) {
      alert("Could not delete course (DB). Check console.");
      console.error(error);
      return;
    }

    // 2) update UI
    setCourses((prev) => prev.filter((c) => c.id !== pendingDeleteId));
    setShowDeleteModal(false);
    setPendingDeleteId(null);

    // 3) (compat shim) mirror the deletion to localStorage
    try {
      const raw = localStorage.getItem("courses") || "[]";
      const list = JSON.parse(raw);
      const next = list.filter((c) => c.id !== pendingDeleteId);
      localStorage.setItem("courses", JSON.stringify(next));
    } catch (_) { }
  }

  function cancelDeleteCourse() {
    setShowDeleteModal(false);
    setPendingDeleteId(null);
  }

  /* ==========================
     Create Course modal (2 steps, skippable)
     ========================== */
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createStep, setCreateStep] = useState(1);

  // Step 1 fields
  const [ccTitle, setCcTitle] = useState("");
  const [ccDesc, setCcDesc] = useState("");
  const [ccFiles, setCcFiles] = useState([]); // Array<File>
  const fileInputRef = useRef(null);

  // Step 2 fields (optional)
  // Goals: multiple (textarea). First shows ＋; additional show a trash icon.
  const [ccGoals, setCcGoals] = useState([""]);
  function addGoal() {
    setCcGoals((g) => [...g, ""]);
  }
  function setGoalAt(i, v) {
    setCcGoals((g) => g.map((x, idx) => (idx === i ? v : x)));
  }
  function removeGoalAt(i) {
    setCcGoals((g) => g.filter((_, idx) => idx !== i));
  }

  // Deadline as typed DD / MM / YYYY (no calendar; auto-advance + arrows)
  const [ccTargetDate, setCcTargetDate] = useState("");
  const [ccDay, setCcDay] = useState("");
  const [ccMonth, setCcMonth] = useState("");
  const [ccYear, setCcYear] = useState("");
  const dayRef = useRef(null);
  const monthRef = useRef(null);
  const yearRef = useRef(null);

  function assembleDate(d, m, y) {
    const dd = d.padStart(2, "0");
    const mm = m.padStart(2, "0");
    const yyyy = y;
    const valid = yyyy.length === 4 && mm.length >= 1 && dd.length >= 1;
    setCcTargetDate(valid ? `${yyyy}-${mm}-${dd}` : "");
  }
  function onPartChange(which, value) {
    const digits = value.replace(/\D/g, "");
    if (which === "d") {
      const v = digits.slice(0, 2);
      setCcDay(v);
      assembleDate(v, ccMonth, ccYear);
      if (v.length === 2) monthRef.current?.focus();
    } else if (which === "m") {
      const v = digits.slice(0, 2);
      setCcMonth(v);
      assembleDate(ccDay, v, ccYear);
      if (v.length === 2) yearRef.current?.focus();
    } else {
      const v = digits.slice(0, 4);
      setCcYear(v);
      assembleDate(ccDay, ccMonth, v);
    }
  }
  function onPartKeyDown(e, which) {
    const pos = e.target.selectionStart ?? 0;
    const len = e.target.value.length;
    if (e.key === "ArrowRight" && pos === len) {
      if (which === "d") monthRef.current?.focus();
      else if (which === "m") yearRef.current?.focus();
    }
    if (e.key === "ArrowLeft" && pos === 0) {
      if (which === "m") dayRef.current?.focus();
      else if (which === "y") monthRef.current?.focus();
    }
  }

  function openCreateModal() {
    setCreateStep(1);
    setShowCreateModal(true);
  }
  function resetCreateModal() {
    setShowCreateModal(false);
    setCreateStep(1);
    setCcTitle("");
    setCcDesc("");
    setCcFiles([]);
    setCcGoals([""]);
    setCcDay(""); setCcMonth(""); setCcYear(""); setCcTargetDate("");
  }

  async function handleCreateCourse() {
    const id = crypto.randomUUID();
    const title = (ccTitle || "Untitled Course").trim();

    // Shape for DB (must match your SQL columns)
    const dbCourse = {
      id,
      owner: OWNER,
      title,
      description: ccDesc.trim(),
      sections: 0,
      xp: 0,
      streak: 0,
      goals: ccGoals.map((g) => g.trim()).filter(Boolean),
      target_date: ccTargetDate || null, // yyyy-mm-dd or null
    };

    // 1) write to DB
    const { data, error } = await supabase
      .from("courses")
      .insert([dbCourse])
      .select()
      .single();

    if (error) {
      alert("Could not create course (DB). Check console.");
      console.error(error);
      return;
    }

    // 2) update UI list (prepend)
    setCourses((prev) => [data, ...prev]);

    // 3) (compat shim) keep localStorage updated until CoursePage is migrated
    try {
      const lsCourse = {
        id,
        title,
        description: ccDesc.trim(),
        createdAt: Date.now(),
        goals: dbCourse.goals,
        targetDate: dbCourse.target_date,
        sections: 0,
        xp: 0,
        streak: 0,
        files: ccFiles.map((f) => ({
          id: id + "_" + f.name + "_" + f.size,
          name: f.name,
          size: f.size,
        })),
      };
      const raw = localStorage.getItem("courses") || "[]";
      const list = JSON.parse(raw);
      list.push(lsCourse);
      localStorage.setItem("courses", JSON.stringify(list));
    } catch (_) { }

    // 4) open the new course
    nav(`/dashboard/course/${id}`);

    // 5) reset/close
    resetCreateModal();
  }


  async function handleExploreDemoCreate() {
    const id = "c_demo_" + Date.now();

    // DB row
    const dbCourse = {
      id,
      owner: OWNER,
      title: "Psychology 210 (Demo copy)",
      description: "A personal copy of the Psych 210 demo you can edit.",
      sections: 5,
      xp: 10,
      streak: 1,
      goals: ["Finish Chapter 1 summary", "Conditioning practice set"],
      target_date: null,
    };

    const { data, error } = await supabase
      .from("courses")
      .insert([dbCourse])
      .select()
      .single();

    if (error) {
      console.error("explore demo insert error", error);
    } else {
      setCourses((prev) => [data, ...prev]);
    }

    // (compat shim) also keep localStorage in sync for CoursePage title
    try {
      const lsCourse = {
        id,
        title: dbCourse.title,
        description: dbCourse.description,
        createdAt: Date.now(),
        goals: dbCourse.goals,
        targetDate: null,
        sections: 5,
        xp: 10,
        streak: 1,
        lastActive: new Date().toISOString(),
      };
      const raw = localStorage.getItem("courses") || "[]";
      const list = JSON.parse(raw);
      list.push(lsCourse);
      localStorage.setItem("courses", JSON.stringify(list));
    } catch (_) { }

    // Open seeded course
    nav(`/dashboard/course/${id}?seed=psych210`);
  }



  return (
    <div className="space-y-6 md:space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-400">
            Welcome {authed ? "back" : "guest"}!{" "}
            {hasCourses ? "Pick up where you left off." : "Let’s start your first course."}
          </p>
        </div>

        {hasCourses && (
          <div className="flex gap-3">
            <Button onClick={openCreateModal}>Create course</Button>
          </div>
        )}

      </div>

      {/* Slim Upgrade banner (free plan; shows per login/per tab session until dismissed) */}
      {ENABLE_UPGRADE_BANNER &&
        showUpgradeBanner &&
        plan === "free" &&
        !isFilesUpsellOpen && (
          <Card
            className="
              p-4
              border-amber-400/50           /* gold border */
              ring-1 ring-inset ring-amber-300/80
              shadow-[0_0_0_1px_rgba(251,191,36,0.25),0_10px_30px_-10px_rgba(251,191,36,0.35)]"
          >


            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <div>
                <div className="font-semibold text-white">You’re on Free.</div>
                <div className="text-slate-400">
                  Upgrade to Premium to support development and raise limits.
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => nav("/upgrade")}
                  className="bg-yellow-500 hover:bg-yellow-100 active:bg-yellow-300 text-slate-200"
                >
                  Upgrade
                </Button>
                <GhostButton
                  onClick={() => {
                    setShowUpgradeBanner(false);
                    sessionStorage.setItem("upgradeBannerDismissed", "1");
                  }}
                >
                  Dismiss
                </GhostButton>
              </div>
            </div>
          </Card>
        )}

      {!hasCourses ? (
        <Card className="p-10 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-200 ring-1 ring-white/10">
            <svg className="h-6 w-6" viewBox="0 0 24 24">
              <path fill="currentColor" d="M19 13H5v-2h14v2Zm0 4H5v-2h14v2ZM5 7h14v2H5V7Z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-white">No courses yet</h2>
          <p className="mx-auto mt-1 max-w-xl text-sm text-slate-400">
            Create your first course to start uploading files, generating notes, and tracking progress.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <Button onClick={openCreateModal}>Create course</Button>
            <GhostButton onClick={handleExploreDemoCreate}>Explore demo</GhostButton>
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 items-start">
          {courses.map((c) => (
            <Card key={c.id} className="p-6 is-hoverable">

              <div className="mb-3 flex items-start justify-between gap-3">
                {/* Title + description (clamped to ~2 lines) */}
                <div className="min-w-0">
                  <div className="text-lg font-bold text-white">{c.title}</div>
                  {c.description ? (
                    <p
                      className="mt-1 text-sm text-slate-300"
                      style={{
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                      title={c.description} // full text on hover
                    >
                      {c.description}
                    </p>
                  ) : null}
                </div>

                {/* Right side: files count + (keep streak) */}
                <div className="flex shrink-0 items-center gap-2 text-xs text-indigo-200/80">
                  <Badge>{(c.files_count ?? filesCountById[c.id] ?? 0)} files</Badge>
                  <Badge>{c.streak}🔥</Badge>
                </div>
              </div>

              <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-indigo-500"
                  style={{ width: `${Math.max(0, Math.min(100, progressByCourse[c.id] ?? 0))}%` }}
                  aria-label={`${progressByCourse[c.id] ?? 0}% complete`}
                />
              </div>

              <div className="mt-4 flex items-center justify-between">
                {/* Left side: Edit */}
                <div className="flex items-center gap-2">
                  <GhostButton onClick={() => openEditCourse(c)}>Edit</GhostButton>
                </div>

                {/* Right side: Delete + Open */}
                <div className="flex items-center gap-2">
                  <GhostButton onClick={() => handleDeleteCourse(c.id)}>Delete</GhostButton>
                  <Button onClick={() => nav(`/dashboard/course/${c.id}`)}>Open</Button>
                </div>
              </div>

            </Card>
          ))}
        </div>
      )}

      {/* Delete confirmation modal */}
      {showDeleteModal && (
        <DeleteCourseModal onCancel={cancelDeleteCourse} onConfirm={confirmDeleteCourse} />
      )}

      {showEditCourseModal && (
        <EditCourseModal
          title={editTitle}
          description={editDesc}
          setTitle={setEditTitle}
          setDescription={setEditDesc}
          onCancel={cancelEditCourse}
          onSave={saveEditCourse}
        />
      )}


      {/* Create Course modal (2 steps, skippable; goals + deadline only) */}
      {showCreateModal && (
        <CreateCourseModal
          step={createStep}
          setStep={setCreateStep}
          onCancel={resetCreateModal}
          onCreate={handleCreateCourse}
          // step 1
          ccTitle={ccTitle}
          setCcTitle={setCcTitle}
          ccDesc={ccDesc}
          setCcDesc={setCcDesc}
          ccFiles={ccFiles}
          setCcFiles={setCcFiles}
          fileInputRef={fileInputRef}
          // step 2 (goals + deadline)
          ccGoals={ccGoals}
          setGoalAt={setGoalAt}
          addGoal={addGoal}
          removeGoalAt={removeGoalAt}
          // deadline pieces
          ccDay={ccDay}
          ccMonth={ccMonth}
          ccYear={ccYear}
          setDay={(v) => onPartChange("d", v)}
          setMonth={(v) => onPartChange("m", v)}
          setYear={(v) => onPartChange("y", v)}
          onDateKeyDown={onPartKeyDown}
          dayRef={dayRef}
          monthRef={monthRef}
          yearRef={yearRef}
        />
      )}
    </div>
  );
}

/* ---------------- Modal components (local to this file) --------------- */

function DeleteCourseModal({ onCancel, onConfirm }) {
  const modal = (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-black/60" onClick={onCancel} />
      <Card className="relative z-10 w-full max-w-md p-6 md:p-7">
        <h3 className="text-xl font-semibold text-white">Delete this course?</h3>
        <p className="mt-2 text-sm text-slate-300">This action cannot be undone.</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <GhostButton onClick={onCancel}>Cancel</GhostButton>
          <Button onClick={onConfirm} className="bg-rose-600 hover:bg-rose-500 active:bg-rose-700">
            Delete
          </Button>
        </div>
      </Card>
    </div>
  );
  return createPortal(modal, document.body);
}

function CreateCourseModal(props) {
  const {
    step, setStep, onCancel, onCreate,
    // step 1
    ccTitle, setCcTitle, ccDesc, setCcDesc,
    ccFiles, setCcFiles, fileInputRef,
    // step 2 (goals + deadline)
    ccGoals, setGoalAt, addGoal, removeGoalAt,
    ccDay, ccMonth, ccYear, setDay, setMonth, setYear, onDateKeyDown,
    dayRef, monthRef, yearRef,
  } = props;

  const modal = (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-black/60" onClick={onCancel} />
      <Card className="relative z-10 w-full max-w-lg p-6 md:p-7">
        {step === 1 ? (
          <>
            <h3 className="text-xl font-semibold text-white">New course (optional basics)</h3>
            <div className="mt-4 space-y-3">
              <input
                value={ccTitle}
                onChange={(e) => setCcTitle(e.target.value)}
                placeholder="Title (optional)"
                className="w-full rounded-xl border border-white/10 bg-slate-900/50 px-3 py-2 text-sm text-white placeholder-slate-500"
              />
              <textarea
                value={ccDesc}
                onChange={(e) => setCcDesc(e.target.value)}
                placeholder="Short description (optional)"
                rows={3}
                className="w-full rounded-xl border border-white/10 bg-slate-900/50 px-3 py-2 text-sm text-white placeholder-slate-500"
              />
              <div className="flex items-center gap-3">
                <Button onClick={() => fileInputRef.current?.click()}>Upload files</Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => setCcFiles(Array.from(e.target.files || []))}
                />
                <div className="text-xs text-slate-400">
                  {ccFiles.length > 0 ? `${ccFiles.length} file(s) selected` : "Optional"}
                </div>
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <GhostButton onClick={onCancel}>Cancel</GhostButton>
              <GhostButton onClick={onCreate}>Create now</GhostButton>
              <Button onClick={() => setStep(2)}>Next</Button>
            </div>
          </>
        ) : (
          <>
            <h3 className="text-xl font-semibold text-white">Focus (optional)</h3>

            <div className="mt-4 space-y-3">
              {/* Goals (multi) — first has ＋; additional have trash (inside textarea) */}
              {ccGoals.map((g, i) => (
                <div key={i} className="relative">
                  <textarea
                    value={g}
                    onChange={(e) => setGoalAt(i, e.target.value)}
                    placeholder={i === 0 ? "Goal (optional)" : "Additional goal (optional)"}
                    rows={2}
                    className="w-full rounded-xl border border-white/10 bg-slate-900/50 px-3 py-2 pr-12 text-sm text-white placeholder-slate-500"
                  />
                  {i === 0 ? (
                    <button
                      type="button"
                      onClick={addGoal}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-sm text-slate-300 hover:bg-white/5 hover:text-white"
                      aria-label="Add another goal"
                      title="Add goal"
                    >
                      ＋
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => removeGoalAt(i)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-300 hover:bg-white/5 hover:text-white"
                      aria-label="Remove this goal"
                      title="Remove goal"
                    >
                      {/* Trash can icon */}
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M9 3h6a1 1 0 0 1 1 1v1h4v2h-1v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7H4V5h4V4a1 1 0 0 1 1-1Zm1 2v0h4v0H10Zm-2 4h1v10H8V9Zm4 0h1v10h-1V9Zm4 0h1v10h-1V9Z" />
                      </svg>
                    </button>
                  )}
                </div>
              ))}

              {/* Deadline title + typed Date: DD / MM / YYYY (no calendar) */}
              <div>
                <label className="mb-1 block text-sm font-medium text-white/80">Deadline</label>
                <div className="flex items-center gap-2">
                  <input
                    ref={dayRef}
                    inputMode="numeric"
                    value={ccDay}
                    onChange={(e) => setDay(e.target.value)}
                    onKeyDown={(e) => onDateKeyDown(e, "d")}
                    placeholder="DD"
                    maxLength={2}
                    className="w-16 rounded-xl border border-white/10 bg-slate-900/50 px-3 py-2 text-sm text-white placeholder-slate-500 text-center"
                  />
                  <span className="text-slate-500">/</span>
                  <input
                    ref={monthRef}
                    inputMode="numeric"
                    value={ccMonth}
                    onChange={(e) => setMonth(e.target.value)}
                    onKeyDown={(e) => onDateKeyDown(e, "m")}
                    placeholder="MM"
                    maxLength={2}
                    className="w-16 rounded-xl border border-white/10 bg-slate-900/50 px-3 py-2 text-sm text-white placeholder-slate-500 text-center"
                  />
                  <span className="text-slate-500">/</span>
                  <input
                    ref={yearRef}
                    inputMode="numeric"
                    value={ccYear}
                    onChange={(e) => setYear(e.target.value)}
                    onKeyDown={(e) => onDateKeyDown(e, "y")}
                    placeholder="YYYY"
                    maxLength={4}
                    className="w-24 rounded-xl border border-white/10 bg-slate-900/50 px-3 py-2 text-sm text-white placeholder-slate-500 text-center"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <GhostButton onClick={() => setStep(1)}>Back</GhostButton>
              <GhostButton onClick={onCreate}>Skip</GhostButton>
              <Button onClick={onCreate}>Create course</Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
  return createPortal(modal, document.body);

}

function EditCourseModal({ title, description, setTitle, setDescription, onCancel, onSave }) {
  const modal = (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-black/60" onClick={onCancel} />
      <Card className="relative z-10 w-full max-w-lg p-6 md:p-7">
        <h3 className="text-xl font-semibold text-white">Edit course</h3>
        <div className="mt-4 space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="w-full rounded-xl border border-white/10 bg-slate-900/50 px-3 py-2 text-sm text-white placeholder-slate-500"
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description"
            rows={3}
            className="w-full rounded-xl border border-white/10 bg-slate-900/50 px-3 py-2 text-sm text-white placeholder-slate-500"
          />
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <GhostButton onClick={onCancel}>Cancel</GhostButton>
          <Button onClick={onSave}>Save changes</Button>
        </div>
      </Card>
    </div>
  );
  return createPortal(modal, document.body);
}




/* ========================================================================
   Course Page (tabs) — Reflection shows only when authed AND not demo
   ======================================================================== */

const ENABLE_SHARE = false;

function CoursePage() {
  const nav = useNavigate();
  const { courseId } = useParams();
  const { authed, setAuthed, setXp } = useAppState();
  const [tab, setTab] = useState("overview");
  const [title, setTitle] = useState(() => {
    if (courseId === "psych210") return "Psych 210";
    try {
      const list = JSON.parse(localStorage.getItem("courses") || "[]");
      const course = Array.isArray(list) ? list.find(c => c.id === courseId) : null;
      return (course?.title || "").trim() || "Untitled Course";
    } catch {
      return "Untitled Course";
    }
  });

  function handleRename(next) {
    // keep demo fixed
    if (courseId === "psych210") return;

    const value = (next || "").trim() || "Untitled Course";
    setTitle(value);
    try {
      const list = JSON.parse(localStorage.getItem("courses") || "[]");
      const idx = Array.isArray(list) ? list.findIndex(c => c.id === courseId) : -1;
      if (idx >= 0) {
        list[idx].title = value;
        localStorage.setItem("courses", JSON.stringify(list));
      }
    } catch { }
  }


  // Shared quiz focus state (Progress → Quizzes pre-fill)
  const [quizSelectedType, setQuizSelectedType] = useState("MCQ");
  const [quizFocusTopics, setQuizFocusTopics] = useState("");
  const [quizFocusCount, setQuizFocusCount] = useState(10);

  // After switching tabs, do a smooth scroll to the Quizzes generator
  const [pendingScrollToQuizzes, setPendingScrollToQuizzes] = useState(false);
  useEffect(() => {
    if (pendingScrollToQuizzes && tab === "quizzes") {
      const el = document.getElementById("quizzes-generator") || document.getElementById("quizzes");
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
      setPendingScrollToQuizzes(false);
    }
  }, [pendingScrollToQuizzes, tab]);

  // === Inline Auth (open sign-up modal over the demo)
  const [showAuthModal, setShowAuthModal] = React.useState(false);
  const [authMode, setAuthMode] = React.useState("signup"); // "signup" | "login"

  // Controlled fields
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");

  // UI toggles + errors
  const [showPw, setShowPw] = React.useState(false);
  const [showConfirmPw, setShowConfirmPw] = React.useState(false);
  const [errors, setErrors] = React.useState({});

  function openSignupInline() {
    setAuthMode("signup");
    setShowAuthModal(true);
  }
  function closeAuthInline() {
    setShowAuthModal(false);
    setErrors({});
  }

  function validateInline() {
    const e = {};
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

    if (authMode === "signup") {
      if (!firstName.trim()) e.firstName = "Please enter your first name.";
      if (!lastName.trim()) e.lastName = "Please enter your last name.";
      if (!email.trim() || !emailOk) e.email = "Please enter a valid email.";
      if (!password || password.length < 8) e.password = "Password must be at least 8 characters.";
      if (!confirm) e.confirm = "Please confirm your password.";
      if (confirm && password !== confirm) e.confirm = "Passwords don’t match.";
    } else {
      if (!email.trim() || !emailOk) e.email = "Please enter a valid email.";
      if (!password || password.length < 8) e.password = "Password must be at least 8 characters.";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function submitInlineAuth(e) {
    e.preventDefault();
    if (!validateInline()) return;

    // Demo success path: "sign up" → mark authed and stay on Dashboard
    setAuthed(true);
    setShowAuthModal(false);

    // Clear fields
    setFirstName(""); setLastName("");
    setEmail(""); setPassword(""); setConfirm("");
    setShowPw(false); setShowConfirmPw(false);
  }

  // Had this below share row <Button onClick={() => setXp((x) => x + 5)}>Quick +5 XP</Button>

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <GhostButton className="no-anim" onClick={() => nav("/dashboard")}>
            <svg className="h-4 w-4" viewBox="0 0 24 24">
              <path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
            </svg>
            Back
          </GhostButton>
          <h1 className="text-2xl font-bold text-white">{title}</h1>

        </div>
        <div className="flex items-center gap-3">
          {ENABLE_SHARE && (
            <GhostButton onClick={() => alert("Share link (demo)")}>Share</GhostButton>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="inline-flex gap-2 rounded-2xl border border-white/10 bg-slate-900/50 p-1">
          {[
            ["overview", "Overview"],
            ["files", "Files"],
            ["notes", "Notes"],
            ["chat", "Chat"],
            ["quizzes", "Quizzes"],
            ["progress", "Progress"],
            ["goals", "Goals"],
          ].map(([k, label]) => (
            <Tab key={k} active={tab === k} onClick={() => setTab(k)}>
              {label}
            </Tab>
          ))}
        </div>
      </div>
      {tab === "overview" && (
        <CourseOverview courseId={courseId} title={title} onRename={handleRename} />
      )}
      {tab === "files" && <FilesSection />}
      {tab === "notes" && <NotesSection courseId={courseId} />}
      {tab === "chat" && <ChatSection />}
      {tab === "quizzes" && (
        <QuizzesSection
          selectedType={quizSelectedType}
          setSelectedType={setQuizSelectedType}
          focusTopics={quizFocusTopics}
          setFocusTopics={setQuizFocusTopics}
          focusCount={quizFocusCount}
          setFocusCount={setQuizFocusCount}
        />
      )}
      {tab === "progress" && (
        <ProgressSection
          setSelectedType={setQuizSelectedType}
          setFocusTopics={setQuizFocusTopics}
          setFocusCount={setQuizFocusCount}
          goToQuizzes={() => { setTab("quizzes"); setPendingScrollToQuizzes(true); }}
        />
      )}


      {tab === "goals" && <GoalsSection />}

      {/* Guest CTA — show only when NOT authed */}
      {!authed && (
        <Card className="p-6">
          <EyebrowTitle eyebrow="Get started" title="Loved the demo? Start your own course" />
          <p className="mt-3 text-slate-300">
            Create a free account to save progress, earn XP, and track streaks.
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Button onClick={openSignupInline}>Create free account</Button>


            <GhostButton onClick={() => nav("/")}>Keep browsing</GhostButton>
          </div>
        </Card>
      )}

      {/* Reflection widget only for authed, non-demo courses */}
      {ENABLE_REFLECTION && authed && courseId !== "psych210" && <ReflectionWidget />}

      {/* Inline Auth Modal over the demo (uses same visual language as Landing) */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" aria-modal="true" role="dialog">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/60" onClick={closeAuthInline} />

          {/* Panel */}
          <Card className="relative z-10 w-full max-w-xl rounded-[28px] border border-white/10 bg-slate-900/70 p-6 shadow-2xl md:p-8" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-indigo-300/80">
              {authMode === "signup" ? "Sign up" : "Log in"}
            </div>

            <h3 className="text-3xl font-extrabold leading-tight text-white">
              {authMode === "signup" ? "Create your account" : "Welcome back"}
            </h3>
            <p className="mt-1 text-sm text-slate-300">
              {authMode === "signup" ? "Save progress, earn XP, and track streaks." : "Pick up where you left off."}
            </p>

            <form className="mt-6 space-y-3" onSubmit={submitInlineAuth}>
              {authMode === "signup" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <AuthField label="First name" value={firstName} onChange={setFirstName} error={errors.firstName} />
                  <AuthField label="Last name" value={lastName} onChange={setLastName} error={errors.lastName} />
                </div>
              )}

              <AuthField label="Email" type="email" value={email} onChange={setEmail} error={errors.email} />

              <PasswordField
                label="Password"
                value={password}
                onChange={setPassword}
                show={showPw}
                setShow={setShowPw}
                error={errors.password}
              />

              {authMode === "signup" && (
                <PasswordField
                  label="Confirm password"
                  value={confirm}
                  onChange={setConfirm}
                  show={showConfirmPw}
                  setShow={setShowConfirmPw}
                  error={errors.confirm}
                />
              )}

              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <GhostButton type="button" onClick={closeAuthInline}>Cancel</GhostButton>
                <Button type="submit">{authMode === "signup" ? "Create account" : "Log in"}</Button>
              </div>
            </form>

            <div className="mt-5 text-center text-sm text-slate-300">
              {authMode === "signup" ? (
                <>
                  Already have an account?{" "}
                  <button
                    className="font-semibold text-indigo-300 hover:underline"
                    onClick={() => { setAuthMode("login"); setErrors({}); }}
                    type="button"
                  >
                    Log in →
                  </button>
                </>
              ) : (
                <>
                  Don’t have an account?{" "}
                  <button
                    className="font-semibold text-indigo-300 hover:underline"
                    onClick={() => { setAuthMode("signup"); setErrors({}); }}
                    type="button"
                  >
                    Create one →
                  </button>
                </>
              )}
            </div>
          </Card>
        </div>
      )}



    </div>
  );
  function AuthField({ label, value, onChange, error, type = "text" }) {
    return (
      <div>
        <label className="mb-1 block text-xs font-medium text-indigo-200/80">{label}</label>
        <input
          type={type}
          className={`w-full rounded-2xl border ${error ? "border-rose-500/70" : "border-white/10"} bg-slate-900/60 px-3 py-2 text-sm text-white outline-none`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {error && <p className="mt-1 text-xs text-rose-300">{error}</p>}
      </div>
    );
  }

  function PasswordField({ label, value, onChange, show, setShow, error }) {
    return (
      <div>
        <label className="mb-1 block text-xs font-medium text-indigo-200/80">{label}</label>
        <div className={`flex items-center gap-2 rounded-2xl border ${error ? "border-rose-500/70" : "border-white/10"} bg-slate-900/60 px-3 py-2`}>
          <input
            type={show ? "text" : "password"}
            className="w-full bg-transparent text-sm text-white outline-none"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onMouseDown={(e) => e.stopPropagation()}
          />
          <button
            type="button"
            className="select-none text-xs font-semibold text-indigo-300 hover:text-indigo-200"
            onClick={() => setShow((s) => !s)}
            onMouseDown={(e) => e.preventDefault()}
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? "Hide" : "Show"}
          </button>
        </div>
        {error && <p className="mt-1 text-xs text-rose-300">{error}</p>}
      </div>
    );
  }

}


// Choose the tab effect: "ink" | "pill" | "lift"
const TAB_STYLE = "ink";

function Tab({ active, children, className = "", ...props }) {
  if (TAB_STYLE === "ink") {
    // Solid underline that grows from the center outward
    return (
      <button
        aria-current={active ? "page" : undefined}
        className={`group relative rounded-xl px-4 py-2 text-sm font-medium transition-all duration-200
          ${active ? "text-white" : "text-indigo-200/90 hover:text-white hover:bg-white/5"}
          ${className}`}
        {...props}
      >
        <span className="relative z-10">{children}</span>
        {/* center-growing underline */}
        <span
          className={`pointer-events-none absolute left-3 right-3 -bottom-1 h-[2px]
            bg-indigo-400 transition-transform duration-200 ease-out origin-center
            ${active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`}
        />
      </button>
    );
  }

  if (TAB_STYLE === "pill") {
    return (
      <button
        aria-current={active ? "page" : undefined}
        className={`rounded-xl px-4 py-2 text-sm font-medium transition-all duration-200
          ${active
            ? "text-white bg-indigo-600 shadow-md"
            : "text-indigo-200/90 hover:text-white hover:bg-white/5 hover:-translate-y-0.5"}
          ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }

  // TAB_STYLE === "lift"
  return (
    <button
      aria-current={active ? "page" : undefined}
      className={`rounded-xl px-4 py-2 text-sm font-medium transition-all duration-200
        ${active
          ? "text-white shadow-[inset_0_-2px_0_rgba(99,102,241,0.55)]"
          : "text-indigo-200/90 hover:text-white hover:-translate-y-0.5"}
        ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}




/* ========================================================================
   Reflection pop-up (muted by feature flag; authed-only when enabled)
   ======================================================================== */
function ReflectionWidget() {
  const { authed } = useAppState();

  // Double guard: if flag missing or false, or not authed → render nothing
  if (typeof ENABLE_REFLECTION === "undefined" || !ENABLE_REFLECTION || !authed) {
    return null;
  }

  const [open, setOpen] = useState(false);
  const [a1, setA1] = useState("");
  const [a2, setA2] = useState("");
  const [a3, setA3] = useState("");

  // Auto-open only when enabled
  useEffect(() => {
    const t = setTimeout(() => setOpen(true), 6000);
    return () => clearTimeout(t);
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
      <Card className="relative z-10 w-full max-w-xl p-6">
        <EyebrowTitle eyebrow="Reflection" title="Before you go — quick check-in" />
        <div className="space-y-3 text-sm">
          <label className="block">
            What did you learn today?
            <textarea
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900/60 p-2"
              rows={2}
              value={a1}
              onChange={(e) => setA1(e.target.value)}
            />
          </label>
          <label className="block">
            What confused you most?
            <textarea
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900/60 p-2"
              rows={2}
              value={a2}
              onChange={(e) => setA2(e.target.value)}
            />
          </label>
          <label className="block">
            What should we review tomorrow?
            <textarea
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900/60 p-2"
              rows={2}
              value={a3}
              onChange={(e) => setA3(e.target.value)}
            />
          </label>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <GhostButton onClick={() => setOpen(false)}>Later</GhostButton>
          <Button
            onClick={() => {
              setOpen(false);
              alert("Saved reflection and updated review plan.");
            }}
          >
            Save
          </Button>
        </div>
      </Card>
    </div>
  );
}

/* ========================================================================
   Small helpers
   ======================================================================== */

function Check() {
  return (
    <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 text-indigo-300">
      <path fill="currentColor" d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
    </svg>
  );
}

function inDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}
function formatDate(d) {
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}


/*

⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⣀⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⣾⣿⠟⢻⡀⠀⠀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠀⠀⠹⣿⣳⠖⠳⣄⡀⠀⠀⠀⠀⠀⠀
⠀⠀⠀⠀⡤⠒⠀⠂⡾⠉⠀⠀⠀⠀⠉⢳⡄⣄⡀⠀⠀
⠀⠀⠀⢸⡥⠀⣀⡼⢁⠀⢰⡄⠀⡄⠀⠀⣧⠀⠙⡆⠀
⠀⢀⣠⠼⠗⠚⠉⠠⠋⠀⠀⢷⣠⣧⠀⠀⠈⠳⢤⣇⠀
⠀⣾⣟⠒⠦⣄⠀⠀⠀⣠⡴⠋⠁⢈⠛⢦⣄⣠⣴⣾⣷
⢀⡟⠙⢶⣤⠬⠷⣼⡏⠉⠉⢩⡍⠹⠦⢤⣿⣤⣨⣿⠈
⡾⣡⠆⠁⠀⠀⠀⢠⡀⠀⠀⠀⢱⡀⠀⠂⠙⠎⠻⡅⠀
⢿⠁⠒⣤⠤⣤⣀⠀⢧⠀⠀⠀⣸⠃⠀⠀⠀⡶⣤⣽⠀
⠈⠳⣴⡇⠀⠀⠈⠛⢦⣄⣠⠾⢿⣄⣀⣠⠾⣡⠞⠁⠀
⠀⠀⠈⠉⠉⠉⠁⢧⢠⠟⣽⠀⢿⠀⢧⢰⡈⠀⠀⠀⠀
⠀⠀⠀⠀⠀⠀⠐⢫⠏⢸⠁⠀⠈⢳⠘⢧⣙⢦⠀

*/