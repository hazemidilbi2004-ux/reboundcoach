import React from "react";
import { useParams, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { Button, GhostButton, Card } from "../App";
import { EyebrowTitle, CheckIcon } from "./ui";
import { goalsStore, todosStore } from "./ui/persist";

// CAN IT GET MUCH HIGHYAAAA

/* ========================================================================
   Goals
   ======================================================================== */

// Hairline gradient divider (dark/light friendly)
function Divider({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`mx-auto my-10 h-px w-full max-w-5xl
                  bg-gradient-to-r from-transparent via-white/15 to-transparent
                  dark:via-slate-700/40 ${className}`}
    />
  );
}

function SegmentedDate({
  dd, mm, yyyy,
  setDD, setMM, setYYYY,
  ddRef, mmRef, yyyyRef,
  titleRef,
  autoFocusFirst
}) {
  const base = "w-16";
  const yearW = "w-24";

  // Local copy of segment styles (keeps visuals identical)
  const FIELD_SEG =
    "rounded-xl border border-white/10 bg-white/5 text-slate-100 placeholder:text-slate-400 " +
    "px-3 py-2 text-center tracking-wider focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/60";

  // Sanitize -> digits only, clamp length
  const sanitize = (v, max) => v.replace(/\D/g, "").slice(0, max);
  const onDDChange = (e) => setDD(sanitize(e.target.value, 2));
  const onMMChange = (e) => setMM(sanitize(e.target.value, 2));
  const onYYYYChange = (e) => setYYYY(sanitize(e.target.value, 4));

  // Focus-safe auto-advance (only when the *active* field just reached its max length)
  const ddPrevLen = React.useRef((dd || "").length);
  const mmPrevLen = React.useRef((mm || "").length);

  React.useEffect(() => {
    const prev = ddPrevLen.current;
    const curr = (dd || "").length;
    ddPrevLen.current = curr;
    if (prev !== curr && curr === 2 && document.activeElement === ddRef?.current) {
      requestAnimationFrame(() => mmRef?.current?.focus());
    }
  }, [dd]);

  React.useEffect(() => {
    const prev = mmPrevLen.current;
    const curr = (mm || "").length;
    mmPrevLen.current = curr;
    if (prev !== curr && curr === 2 && document.activeElement === mmRef?.current) {
      requestAnimationFrame(() => yyyyRef?.current?.focus());
    }
  }, [mm]);

  // Arrow navigation + "/" jump + backspace cross-field
  const onKeyDown = (e, which, value) => {
    const prevRef = which === "dd" ? null : which === "mm" ? ddRef : mmRef;
    const nextRef = which === "dd" ? mmRef : which === "mm" ? yyyyRef : null;
    const el = e.currentTarget;
    const caretStart = el.selectionStart ?? 0;
    const caretEnd = el.selectionEnd ?? 0;
    const atStart = caretStart === 0 && caretEnd === 0;
    const atEnd = caretStart === (value?.length || 0) && caretEnd === (value?.length || 0);

    if (e.key === "Enter") return;
    if (e.key === "ArrowUp" && titleRef?.current) {
      e.preventDefault();
      const t = titleRef.current; t.focus();
      try { const L = t.value.length; t.setSelectionRange(L, L); } catch { }
      return;
    }
    if (e.key === "/") { e.preventDefault(); nextRef?.current?.focus(); return; }
    if (e.key === "ArrowLeft" && atStart && prevRef) {
      e.preventDefault();
      const p = prevRef.current; p?.focus();
      try { const L = p.value.length; p.setSelectionRange(L, L); } catch { }
      return;
    }
    if (e.key === "ArrowRight" && atEnd && nextRef) {
      e.preventDefault();
      const n = nextRef.current; n?.focus();
      try { n.setSelectionRange(0, 0); } catch { }
      return;
    }
    if (e.key === "Backspace" && value === "" && prevRef) {
      e.preventDefault();
      const p = prevRef.current; p?.focus();
      try { const L = p.value.length; p.setSelectionRange(L, L); } catch { }
      return;
    }
  };

  // Paste "dd/mm/yyyy" or similar
  const onPaste = (e) => {
    const text = (e.clipboardData?.getData("text") || "").trim();
    const m = text.match(/^(\d{1,2})[\/\-\.\s]?(\d{1,2})[\/\-\.\s]?(\d{2,4})$/);
    if (!m) return;
    e.preventDefault();
    setDD(sanitize(m[1], 2));
    setMM(sanitize(m[2], 2));
    setYYYY(sanitize(m[3], 4));
    requestAnimationFrame(() => yyyyRef?.current?.focus());
  };

  return (
    <div className="flex items-center gap-2" onPaste={onPaste}>
      <input
        ref={ddRef}
        autoFocus={!!autoFocusFirst}
        type="text"
        inputMode="numeric"
        value={dd}
        onChange={onDDChange}
        onKeyDown={(e) => onKeyDown(e, "dd", dd)}
        placeholder="DD"
        maxLength={2}
        className={`${FIELD_SEG} ${base}`}
      />
      <span className="text-slate-400">/</span>
      <input
        ref={mmRef}
        type="text"
        inputMode="numeric"
        value={mm}
        onChange={onMMChange}
        onKeyDown={(e) => onKeyDown(e, "mm", mm)}
        placeholder="MM"
        maxLength={2}
        className={`${FIELD_SEG} ${base}`}
      />
      <span className="text-slate-400">/</span>
      <input
        ref={yyyyRef}
        type="text"
        inputMode="numeric"
        value={yyyy}
        onChange={onYYYYChange}
        onKeyDown={(e) => onKeyDown(e, "yyyy", yyyy)}
        placeholder="YYYY"
        maxLength={4}
        className={`${FIELD_SEG} ${yearW}`}
      />
    </div>
  );
}

export default function GoalsSection() {
  const { courseId } = useParams?.() || {};
  const location = useLocation?.();
  const qs = new URLSearchParams(location?.search || "");
  const isDemo = courseId === "psych210" || qs.get("demo") === "1";      // in-memory
  const seedPsych = qs.get("seed") === "psych210";                       // seed-once




  // ---------- Small helpers ----------
  function toIsoDate(d) {
    try {
      return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
        .toISOString()
        .slice(0, 10); // YYYY-MM-DD
    } catch { return null; }
  }
  function formatDDMMYYYY(iso) {
    if (!iso) return "—";
    const [y, m, d] = String(iso).split("-");
    return `${d}/${m}/${y}`; // dd/mm/yyyy
  }
  function isoFromSegments(dd, mm, yyyy) {
    const d = Number((dd || "").trim());
    const m = Number((mm || "").trim());
    const y = Number((yyyy || "").trim());
    if (!dd && !mm && !yyyy) return null;
    if (![d, m, y].every(Number.isInteger)) return null;
    if (String(y).length !== 4) return null;
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
    return dt.toISOString().slice(0, 10);
  }
  function segmentsFromIso(iso) {
    if (!iso) return { dd: "", mm: "", yyyy: "" };
    const [y, m, d] = String(iso).split("-");
    return { dd: d, mm: m, yyyy: y };
  }

  // ---------- Themed field classes ----------
  const FIELD =
    "rounded-xl border border-white/10 bg-white/5 text-slate-100 placeholder:text-slate-400 " +
    "px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/60";
  const FIELD_SEG =
    "rounded-xl border border-white/10 bg-white/5 text-slate-100 placeholder:text-slate-400 " +
    "px-3 py-2 text-center tracking-wider focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/60";

  // Buttons (colors only)
  const BTN_CANCEL = "text-indigo-300 hover:text-indigo-200";
  const BTN_DELETE = "bg-rose-600 hover:bg-rose-500 text-white border border-rose-600 focus:ring-rose-400/40";

  // ---------- Shared modal card size (keep all modals identical to Add Goal) ----------
  const MODAL_CARD = "relative z-10 w-full max-w-md p-6 md:p-7";

  // ---------- Data ----------
  const seedGoals = [
    {
      id: "g_" + (globalThis.crypto?.randomUUID?.() || Date.now()),
      title: "Finish Chapter 3",
      targetDateIso: toIsoDate(new Date(Date.now() + 3 * 86400000)),
      createdAt: Date.now(),
      progress: 60,
      description: "",
      completed: false,
    },
    {
      id: "g_" + (globalThis.crypto?.randomUUID?.() || `${Date.now()}_2`),
      title: "Master Conditioning",
      targetDateIso: toIsoDate(new Date(Date.now() + 14 * 86400000)),
      createdAt: Date.now(),
      progress: 30,
      description: "",
      completed: false,
    },
  ];

  // Demo-only seeds (Psych 210) — not persisted
  const demoGoals = [
    {
      id: "g_demo_1",
      title: "Finish Chapter 1 summary",
      targetDateIso: toIsoDate(new Date(Date.now() + 2 * 86400000)),
      createdAt: Date.now(),
      progress: 50,
      completed: false,
      description: "Bullet key terms + 5 flashcards.",
    },
    {
      id: "g_demo_2",
      title: "Conditioning practice set",
      targetDateIso: toIsoDate(new Date(Date.now() + 5 * 86400000)),
      createdAt: Date.now(),
      progress: 20,
      completed: false,
      description: "Do problems 1–10 on classical vs operant.",
    },
  ];

  // (Optional) Demo todos. If you didn’t add the To-dos feature, you can skip this array.
  const demoTodos = [
    {
      id: "t_demo_1",
      title: "Review lecture 2 slides",
      description: "Skim and note 3 confusing parts.",
      doOnIso: toIsoDate(new Date(Date.now() + 1 * 86400000)),
      createdAt: Date.now(),
      completed: false,
    },
  ];


  function normalize(list) {
    return (Array.isArray(list) ? list : []).map((g) => ({
      id: g.id || "g_" + (globalThis.crypto?.randomUUID?.() || Date.now()),
      title: g.title || "",
      targetDateIso: g.targetDateIso ?? null,
      createdAt: g.createdAt || Date.now(),
      progress: g.progress === 0 || g.progress ? Math.max(0, Math.min(100, Number(g.progress))) : 0,
      completed: !!g.completed,
      description: typeof g.description === "string" ? g.description : "",
    }));
  }

  function normalizeTodos(list) {
    return (Array.isArray(list) ? list : []).map((t) => ({
      id: t.id || "t_" + (globalThis.crypto?.randomUUID?.() || Date.now()),
      title: t.title || "",
      description: typeof t.description === "string" ? t.description : "",
      doOnIso: t.doOnIso ?? null,   // YYYY-MM-DD
      createdAt: t.createdAt || Date.now(),
      completed: !!t.completed,
    }));
  }

  // Convert a DB row into the UI shape your component already uses
  function rowToGoal(r) {
    return {
      id: r.id,
      title: r.title || "",
      description: typeof r.description === "string" ? r.description : "",
      targetDateIso: r.target_date || null,                         // YYYY-MM-DD
      createdAt: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
      progress: (Number.isFinite(r.progress) ? Math.max(0, Math.min(100, r.progress)) : 0),
      completed: !!r.completed,
    };
  }

  function rowToTodo(r) {
    return {
      id: r.id,
      title: r.title || "",
      description: typeof r.description === "string" ? r.description : "",
      doOnIso: r.do_on || null,                                          // YYYY-MM-DD
      createdAt: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
      done: !!r.done,
    };
  }




  // State — use demo seeds when isDemo OR seedPsych, otherwise load from adapter
  const [goals, setGoals] = React.useState(() => {
    if (isDemo || seedPsych) return normalize(demoGoals);
    return []; // DB will load
  });

  React.useEffect(() => {
    if (isDemo || seedPsych) return; // demo stays client-only
    let on = true;
    (async () => {
      const { data, error } = await supabase
        .from("goals")
        .select("id, title, description, target_date, progress, completed, created_at")
        .eq("course_id", courseId)
        .order("created_at", { ascending: true });

      if (error) { console.error("load goals error", error); return; }
      if (on) setGoals((data || []).map(rowToGoal));
    })();
    return () => { on = false; };
  }, [courseId, isDemo, seedPsych]);


  React.useEffect(() => {
    if (isDemo || seedPsych) return; // keep demo client-only
    let on = true;
    (async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("id, title, description, do_on, done, created_at")
        .eq("course_id", courseId)
        .order("created_at", { ascending: true });

      if (error) {
        console.error("load todos error", error);
        return;
      }
      if (on) setTodos((data || []).map(rowToTodo));
    })();
    return () => { on = false; };
  }, [courseId, isDemo, seedPsych]);



  // Demo/seed stays the same; non-demo starts empty (DB will load)
  const [todos, setTodos] = React.useState(() =>
    (isDemo || seedPsych) ? normalizeTodos(demoTodos) : []
  );

  const [newTodoText, setNewTodoText] = React.useState("");

  React.useEffect(() => {
    if (isDemo || seedPsych) return; // keep demo client-only

    let on = true;
    (async () => {
      const { data, error } = await supabase
        .from("tasks")
        .eq("course_id", courseId)
        .order("created_at", { ascending: true });

      if (error) {
        console.error("load todos error", error);
        return;
      }
      if (on) setTodos(data || []);
    })();

    return () => { on = false; };
  }, [courseId, isDemo, seedPsych]);



  // Persist (skip in demo mode; allow normal saving for seedPsych)


  React.useEffect(() => {
    if (isDemo || seedPsych) {
      // only keep local persistence for demo/seed
      try { todosStore.save(todos); } catch { }
    }
  }, [todos, isDemo, seedPsych]);

  async function createTodo(e) {
    e?.preventDefault?.();
    const title = (newTodoText || "").trim();
    if (!title) return;
    const { data, error } = await supabase
      .from("tasks")
      .insert([{ course_id: courseId, title }])
      .select("id, title, description, do_on, done, created_at")
      .single();
    if (error) { console.error("add todo error", error); alert("Could not add to-do."); return; }
    setTodos(prev => [...prev, rowToTodo(data)]);
    setNewTodoText("");
  }

  async function toggleTodo(id, done) {
    const { data, error } = await supabase
      .from("tasks")
      .update({ done: !done })
      .eq("id", id)
      .select("id, done")
      .single();
    if (error) { console.error("toggle todo error", error); alert("Could not update to-do."); return; }
    setTodos(prev => prev.map(t => (t.id === id ? { ...t, done: data.done } : t)));
  }

  async function deleteTodo(id) {
    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (error) { console.error("delete todo error", error); alert("Could not delete to-do."); return; }
    setTodos(prev => prev.filter(t => t.id !== id));
  }



  // ---------- Modals ----------

  // Add Goal
  const [showAddGoal, setShowAddGoal] = React.useState(false);
  const [addTitle, setAddTitle] = React.useState("");
  const [addDesc, setAddDesc] = React.useState("");
  const [addDD, setAddDD] = React.useState("");
  const [addMM, setAddMM] = React.useState("");
  const [addYYYY, setAddYYYY] = React.useState("");

  // Refs (Add)
  const addTitleRef = React.useRef(null);
  const addDDRef = React.useRef(null);
  const addDescRef = React.useRef(null);
  const addMMRef = React.useRef(null);
  const addYYYYRef = React.useRef(null);

  // ---------- To-dos: Add ----------
  const [showAddTodo, setShowAddTodo] = React.useState(false);
  const [addTodoTitle, setAddTodoTitle] = React.useState("");
  const [addTodoDesc, setAddTodoDesc] = React.useState("");
  const [addTodoDD, setAddTodoDD] = React.useState("");
  const [addTodoMM, setAddTodoMM] = React.useState("");
  const [addTodoYYYY, setAddTodoYYYY] = React.useState("");

  // Refs (Add To-do)
  const addTodoTitleRef = React.useRef(null);
  const addTodoDescRef = React.useRef(null);
  const addTodoDDRef = React.useRef(null);
  const addTodoMMRef = React.useRef(null);
  const addTodoYYYYRef = React.useRef(null);

  async function handleAddTodoCreate() {
    const title = (newTodoText || "").trim();
    if (!title) return;

    const rawIso = isoFromSegments(addTodoDD, addTodoMM, addTodoYYYY);
    const hasAnyDate = !!(addTodoDD || addTodoMM || addTodoYYYY);
    const finalIso = hasAnyDate && !rawIso ? null : rawIso;

    const { data, error } = await supabase
      .from("tasks")
      .insert([{
        course_id: courseId,
        title,
        description: (addTodoDesc || "").trim(),
        do_on: finalIso,
        done: false,
      }])
      .select("id, title, description, do_on, done, created_at")
      .single();

    if (error) {
      console.error("add todo error", error);
      alert("Could not add to-do.");
      return;
    }

    setTodos((prev) => [...prev, rowToTodo(data)]);

    // Reset fields + close modal
    setNewTodoText("");
    setAddTodoDesc("");
    setAddTodoDD(""); setAddTodoMM(""); setAddTodoYYYY("");
    setShowAddTodo(false);
  }




  // ---------- To-dos: Edit ----------
  const [editTodoId, setEditTodoId] = React.useState(null);
  const [editTodoTitle, setEditTodoTitle] = React.useState("");
  const [editTodoDesc, setEditTodoDesc] = React.useState("");
  const [editTodoDD, setEditTodoDD] = React.useState("");
  const [editTodoMM, setEditTodoMM] = React.useState("");
  const [editTodoYYYY, setEditTodoYYYY] = React.useState("");

  // Refs (Edit To-do)
  const editTodoTitleRef = React.useRef(null);
  const editTodoDescRef = React.useRef(null);
  const editTodoDDRef = React.useRef(null);
  const editTodoMMRef = React.useRef(null);
  const editTodoYYYYRef = React.useRef(null);

  function openEditTodoModal(t) {
    setEditTodoId(t.id);
    setEditTodoTitle(t.title || "");
    setEditTodoDesc(typeof t.description === "string" ? t.description : "");
    const seg = segmentsFromIso(t.doOnIso);
    setEditTodoDD(seg.dd); setEditTodoMM(seg.mm); setEditTodoYYYY(seg.yyyy);
  }

  function closeEditTodoModal() {
    setEditTodoId(null);
    setEditTodoTitle(""); setEditTodoDesc("");
    setEditTodoDD(""); setEditTodoMM(""); setEditTodoYYYY("");
  }

  async function handleEditTodoSave() {
    const title = editTodoTitle.trim();
    if (!title) return;

    const rawIso = isoFromSegments(editTodoDD, editTodoMM, editTodoYYYY);
    const hasAnyDate = !!(editTodoDD || editTodoMM || editTodoYYYY);
    const finalIso = hasAnyDate && !rawIso ? null : rawIso;

    const updates = {
      title,
      description: (editTodoDesc || "").trim(),
      do_on: finalIso,
    };

    const { data, error } = await supabase
      .from("tasks")
      .update(updates)
      .eq("id", editTodoId)
      .select("id, title, description, do_on, done, created_at")
      .single();

    if (error) {
      console.error("update todo error", error);
      alert("Could not save to-do.");
      return;
    }

    const updated = rowToTodo(data);
    setTodos(prev => prev.map(t => (t.id === editTodoId ? { ...t, ...updated } : t)));
    closeEditTodoModal();
  }


  // ---------- To-dos: Delete ----------
  const [pendingTodoDelete, setPendingTodoDelete] = React.useState(null); // {id, title} | null
  function openDeleteTodoModal(t) { setPendingTodoDelete({ id: t.id, title: t.title }); }
  function closeDeleteTodoModal() { setPendingTodoDelete(null); }
  async function handleDeleteTodoConfirm() {
    if (!pendingTodoDelete) return;
    const { error } = await supabase.from("tasks").delete().eq("id", pendingTodoDelete.id);
    if (error) { console.error("delete todo error", error); alert("Could not delete to-do."); return; }
    setTodos(prev => prev.filter(t => t.id !== pendingTodoDelete.id));
    closeDeleteTodoModal();
  }


  // ---------- To-dos: Toggle completed ----------
  function toggleTodoCompleted(id) {
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  }


  async function handleAddCreate() {
    const title = addTitle.trim();
    if (!title) return;

    const iso = isoFromSegments(addDD, addMM, addYYYY);
    if ((addDD || addMM || addYYYY) && !iso) return;

    const { data, error } = await supabase
      .from("goals")
      .insert([{
        course_id: courseId,
        title,
        description: (addDesc || "").trim(),
        target_date: iso,
        progress: 0,
        completed: false,
      }])
      .select()
      .single();

    if (error) {
      console.error("add goal error", error);
      alert("Could not create goal.");
      return;
    }

    setGoals(prev => [...prev, rowToGoal(data)]);
    setShowAddGoal(false);
    setAddTitle(""); setAddDesc(""); setAddDD(""); setAddMM(""); setAddYYYY("");
  }


  // Adjust (title + date)
  const [editId, setEditId] = React.useState(null);
  const [editTitle, setEditTitle] = React.useState("");
  const [editDesc, setEditDesc] = React.useState("");
  const [editDD, setEditDD] = React.useState("");
  const [editMM, setEditMM] = React.useState("");
  const [editYYYY, setEditYYYY] = React.useState("");

  // Refs (Edit)
  const editTitleRef = React.useRef(null);
  const editDescRef = React.useRef(null);
  const editDDRef = React.useRef(null);
  const editMMRef = React.useRef(null);
  const editYYYYRef = React.useRef(null);

  function openAdjustModal(g) {
    setEditId(g.id);
    setEditTitle(g.title || "");
    setEditDesc(typeof g.description === "string" ? g.description : "");
    const seg = segmentsFromIso(g.targetDateIso);
    setEditDD(seg.dd); setEditMM(seg.mm); setEditYYYY(seg.yyyy);
  }
  function closeAdjustModal() {
    setEditId(null);
    setEditTitle("");
    setEditDesc("");
    setEditDD(""); setEditMM(""); setEditYYYY("");
  }
  async function handleAdjustSave() {
    const title = editTitle.trim();
    if (!title) return;

    const iso = isoFromSegments(editDD, editMM, editYYYY);
    if ((editDD || editMM || editYYYY) && !iso) return;

    const updates = {
      title,
      description: (editDesc || "").trim(),
      target_date: iso,
    };

    const { error } = await supabase
      .from("goals")
      .update(updates)
      .eq("id", editId);

    if (error) {
      console.error("update goal error", error);
      alert("Could not save changes.");
      return;
    }

    setGoals(prev =>
      prev.map(g => (g.id === editId ? { ...g, title, description: updates.description, targetDateIso: iso } : g))
    );
    closeAdjustModal();
  }


  // Delete confirm
  const [pendingDelete, setPendingDelete] = React.useState(null); // {id, title} | null
  function openDeleteModal(g) { setPendingDelete({ id: g.id, title: g.title }); }
  function closeDeleteModal() { setPendingDelete(null); }
  async function handleDeleteConfirm() {
    if (!pendingDelete) return;

    const { error } = await supabase
      .from("goals")
      .delete()
      .eq("id", pendingDelete.id);

    if (error) {
      console.error("delete goal error", error);
      alert("Could not delete goal.");
      return;
    }

    setGoals(prev => prev.filter(g => g.id !== pendingDelete.id));
    closeDeleteModal();
  }


  // ---------- Segmented date input ----------

  async function toggleCompleted(id) {
    const g = goals.find(x => x.id === id);
    if (!g) return;
    const next = !g.completed;

    const { error } = await supabase
      .from("goals")
      .update({ completed: next })
      .eq("id", id);

    if (error) {
      console.error("toggle completed error", error);
      alert("Could not update goal.");
      return;
    }

    setGoals(prev => prev.map(x => (x.id === id ? { ...x, completed: next } : x)));
  }




  // ---------- Render ----------
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <EyebrowTitle eyebrow="Planning" title="Goals" />
        <Button
          onClick={() => {
            setAddTitle(""); setAddDD(""); setAddMM(""); setAddYYYY("");
            setShowAddGoal(true);
          }}
        >
          Add goal
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 items-start">
        {goals.map((g) => (
          <div
            key={g.id}
            className={`rounded-2xl transition-colors ${g.completed ? "bg-emerald-400/5 ring-1 ring-emerald-400/30" : ""
              }`}
          >
            <Card className="p-5">
              <div className="mb-2 flex items-center justify-between">
                <div className="text-white">{g.title}</div>
                <div className="text-xs text-slate-400">
                  Deadline {formatDDMMYYYY(g.targetDateIso)}
                </div>
              </div>

              {/* 2-line description preview (matches To-dos) */}
              {g.description ? (
                <div className="mb-3 line-clamp-2 text-sm text-slate-300/90">
                  {g.description}
                </div>
              ) : null}

              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">

                <div
                  className="h-full bg-indigo-500"
                  style={{ width: `${Math.max(0, Math.min(100, g.progress ?? 0))}%` }}
                />
              </div>

              <div className="mt-3 flex gap-2">
                <GhostButton type="button" onClick={() => openAdjustModal(g)}>
                  Edit
                </GhostButton>
                <GhostButton type="button" onClick={() => openDeleteModal(g)}>
                  Delete
                </GhostButton>

                <GhostButton
                  type="button"
                  aria-pressed={!!g.completed}
                  title={g.completed ? "Mark as not done" : "Mark as done"}
                  onClick={() => toggleCompleted(g.id)}
                  className={`ml-auto ${g.completed
                    ? "text-emerald-300 hover:text-emerald-200"
                    : "text-slate-300 hover:text-emerald-300"
                    }`}
                >
                  <CheckIcon filled={!!g.completed} />
                </GhostButton>
              </div>
            </Card>
          </div>
        ))}
      </div>


      {/* Add Goal modal */}
      {showAddGoal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          <div className="absolute inset-0 bg-black/60" onClick={() => setShowAddGoal(false)} />
          <Card className={MODAL_CARD}>
            <h3 className="text-xl font-semibold text-white">Add goal</h3>

            <form className="mt-4 space-y-4" onSubmit={(e) => { e.preventDefault(); handleAddCreate(); }}>
              <div>
                <div className="mb-1 text-sm text-slate-300">Title</div>
                <input
                  ref={addTitleRef}
                  value={addTitle}
                  onChange={(e) => setAddTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") return; // let form submit
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      addDDRef.current?.focus();
                      try { addDDRef.current?.setSelectionRange(0, (addDDRef.current?.value || "").length); } catch { }
                    }
                    if (e.key === "ArrowRight") {
                      const el = e.currentTarget;
                      const atEnd = (el.selectionStart ?? 0) === (el.value?.length || 0)
                        && (el.selectionEnd ?? 0) === (el.value?.length || 0);
                      if (atEnd) {
                        e.preventDefault();
                        addDDRef.current?.focus();
                        try { addDDRef.current?.setSelectionRange(0, 0); } catch { }
                      }
                    }
                  }}
                  placeholder="e.g., Finish Chapter 5"
                  className={`${FIELD} w-full`}
                />
              </div>



              <div>
                <div className="mb-1 text-sm text-slate-300">Description</div>
                <textarea
                  ref={addDescRef}
                  value={addDesc}
                  onChange={(e) => setAddDesc(e.target.value)}
                  placeholder="e.g., Outline key theorems, make 10 flashcards, and solve 2 practice problems."
                  rows={3}
                  className={`${FIELD} w-full resize-y`}
                  onKeyDown={(e) => {
                    // smooth keyboard flow: Up → Title, Down → DD
                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      const t = addTitleRef.current; t?.focus();
                      try { const L = t.value.length; t.setSelectionRange(L, L); } catch { }
                    }
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      addDescRef.current?.focus();
                      try { const L = (addDescRef.current?.value || "").length; addDescRef.current?.setSelectionRange(L, L); } catch { }
                    }
                  }}
                />
              </div>


              <div>
                <div className="mb-1 text-sm text-slate-300">Deadline</div>
                <SegmentedDate
                  dd={addDD} mm={addMM} yyyy={addYYYY}
                  setDD={setAddDD} setMM={setAddMM} setYYYY={setAddYYYY}
                  ddRef={addDDRef} mmRef={addMMRef} yyyyRef={addYYYYRef}
                  titleRef={addDescRef}
                />
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <GhostButton type="button" className={BTN_CANCEL} onClick={() => setShowAddGoal(false)}>Cancel</GhostButton>
                <Button type="submit">Create</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Adjust (title + date) modal */}
      {editId && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          <div className="absolute inset-0 bg-black/60" onClick={closeAdjustModal} />
          <Card className={MODAL_CARD}>
            <h3 className="text-xl font-semibold text-white">Adjust pace</h3>

            <form className="mt-4 space-y-4" onSubmit={(e) => { e.preventDefault(); handleAdjustSave(); }}>
              <div>
                <div className="mb-1 text-sm text-slate-300">Title</div>
                <input
                  ref={editTitleRef}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") return; // let form submit
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      editDDRef.current?.focus();
                      try { const L = (editDescRef.current?.value || "").length; editDescRef.current?.setSelectionRange(L, L); } catch { }
                    }
                    if (e.key === "ArrowRight") {
                      const el = e.currentTarget;
                      const atEnd = (el.selectionStart ?? 0) === (el.value?.length || 0)
                        && (el.selectionEnd ?? 0) === (el.value?.length || 0);
                      if (atEnd) {
                        e.preventDefault();
                        editDDRef.current?.focus();
                        try { editDDRef.current?.setSelectionRange(0, 0); } catch { }
                      }
                    }
                  }}
                  placeholder="e.g., Finish Chapter 5"
                  className={`${FIELD} w-full`}
                />
              </div>


              <div>
                <div className="mb-1 text-sm text-slate-300">Description</div>
                <textarea
                  ref={editDescRef}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder="e.g., Outline key theorems, make 10 flashcards, and solve 2 practice problems."
                  rows={3}
                  className={`${FIELD} w-full resize-y`}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      const t = editTitleRef.current; t?.focus();
                      try { const L = t.value.length; t.setSelectionRange(L, L); } catch { }
                    }
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      editDDRef.current?.focus();
                      try { editDDRef.current?.setSelectionRange(0, (editDDRef.current?.value || "").length); } catch { }
                    }
                  }}
                />
              </div>






              <div>
                <div className="mb-1 text-sm text-slate-300">Deadline</div>
                <SegmentedDate
                  dd={editDD} mm={editMM} yyyy={editYYYY}
                  setDD={setEditDD} setMM={setEditMM} setYYYY={setEditYYYY}
                  ddRef={editDDRef} mmRef={editMMRef} yyyyRef={editYYYYRef}
                  titleRef={editDescRef}
                />
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <GhostButton type="button" className={BTN_CANCEL} onClick={closeAdjustModal}>Cancel</GhostButton>
                <Button type="submit">Save</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Delete confirmation modal (left as-is) */}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          <div className="absolute inset-0 bg-black/60" onClick={closeDeleteModal} />
          <Card className="relative z-10 w-full max-w-md p-6 md:p-7">
            <h3 className="text-xl font-semibold text-white">Delete goal</h3>
            <p className="mt-2 text-sm text-slate-300">
              Are you sure you want to delete “{pendingDelete.title}”? This can’t be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <GhostButton className={BTN_CANCEL} onClick={closeDeleteModal}>Cancel</GhostButton>
              <Button className={BTN_DELETE} onClick={handleDeleteConfirm}>Delete</Button>
            </div>
          </Card>
        </div>
      )}


      {/* Divider under Goals */}
      <Divider className="my-8" />

      {/* To-dos header row */}
      <div className="flex items-center justify-between">
        <EyebrowTitle eyebrow="Planning" title="To-dos" />
        <Button
          type="button"
          onClick={() => {
            setAddTodoTitle(""); setAddTodoDesc("");
            setAddTodoDD(""); setAddTodoMM(""); setAddTodoYYYY("");
            setShowAddTodo(true);
          }}
        >
          Add to-do
        </Button>
      </div>

      {/* To-dos grid */}
      <div className="mt-4 grid gap-4 md:grid-cols-2 items-start">

        {todos.map((t) => (
          <div
            key={t.id}
            className={`rounded-2xl transition-colors ${t.done ? "bg-emerald-400/5 ring-1 ring-emerald-400/30" : ""
              }`}
          >
            <Card className="p-5">
              <div className="mb-2 flex items-center justify-between">
                <div className="text-white">{t.title}</div>
                <div className="text-xs text-slate-400">
                  Do on {formatDDMMYYYY(t.doOnIso)}
                </div>
              </div>

              {/* Optional mini description preview */}
              {t.description ? (
                <div className="mb-3 line-clamp-2 text-sm text-slate-300/90">
                  {t.description}
                </div>
              ) : null}

              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div className="h-full bg-indigo-500" style={{ width: `${t.done ? 100 : 0}%` }} />
              </div>

              <div className="mt-3 flex gap-2">
                <GhostButton type="button" onClick={() => openEditTodoModal(t)}>Edit</GhostButton>
                <GhostButton type="button" onClick={() => openDeleteTodoModal(t)}>Delete</GhostButton>

                <GhostButton
                  type="button"
                  aria-pressed={!!t.done}
                  title={t.done ? "Mark as not done" : "Mark as done"}
                  onClick={() => toggleTodo(t.id, t.done)}
                  className={`ml-auto ${t.done ? "text-emerald-300 hover:text-emerald-200" : "text-slate-300 hover:text-emerald-300"}`}
                >
                  <CheckIcon filled={!!t.done} />
                </GhostButton>

              </div>
            </Card>
          </div>
        ))}
      </div>

      {/* Add To-do modal */}
      {showAddTodo && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          <div className="absolute inset-0 bg-black/60" onClick={() => setShowAddTodo(false)} />
          <Card className="relative z-10 w-full max-w-md p-6 md:p-7">
            <h3 className="text-xl font-semibold text-white">Add to-do</h3>

            <form className="mt-4 space-y-4" onSubmit={(e) => { e.preventDefault(); handleAddTodoCreate(); }}>
              {/* Title */}
              <div>
                <div className="mb-1 text-sm text-slate-300">Title</div>
                <input
                  ref={addTodoTitleRef}
                  value={newTodoText}
                  onChange={(e) => setNewTodoText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") return;
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      addTodoDescRef.current?.focus();
                      try {
                        const L = (addTodoDescRef.current?.value || "").length;
                        addTodoDescRef.current?.setSelectionRange(L, L);
                      } catch { }
                    }
                  }}
                  placeholder="Add a to-do"
                  className={`${FIELD} w-full`}
                />
              </div>

              {/* Description */}
              <div>
                <div className="mb-1 text-sm text-slate-300">Description</div>
                <textarea
                  ref={addTodoDescRef}
                  value={addTodoDesc}
                  onChange={(e) => setAddTodoDesc(e.target.value)}
                  placeholder="e.g., Summarize key ideas and write 3 flashcards."
                  rows={3}
                  className={`${FIELD} w-full resize-y`}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      const t = addTodoTitleRef.current; t?.focus();
                      try { const L = t.value.length; t.setSelectionRange(L, L); } catch { }
                    }
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      addTodoDDRef.current?.focus();
                      try {
                        addTodoDDRef.current?.setSelectionRange(0, (addTodoDDRef.current?.value || "").length);
                      } catch { }
                    }
                  }}
                />
              </div>

              {/* Date (use SegmentedDate) */}
              <div>
                <div className="mb-1 text-sm text-slate-300">Date</div>
                <SegmentedDate
                  dd={addTodoDD} mm={addTodoMM} yyyy={addTodoYYYY}
                  setDD={setAddTodoDD} setMM={setAddTodoMM} setYYYY={setAddTodoYYYY}
                  ddRef={addTodoDDRef} mmRef={addTodoMMRef} yyyyRef={addTodoYYYYRef}
                  titleRef={addTodoDescRef}
                />
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <GhostButton type="button" className="text-indigo-300 hover:text-indigo-200" onClick={() => setShowAddTodo(false)}>Cancel</GhostButton>
                <Button type="submit">Create</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Edit To-do modal */}
      {editTodoId && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          <div className="absolute inset-0 bg-black/60" onClick={closeEditTodoModal} />
          <Card className="relative z-10 w-full max-w-md p-6 md:p-7">
            <h3 className="text-xl font-semibold text-white">Edit to-do</h3>

            <form className="mt-4 space-y-4" onSubmit={(e) => { e.preventDefault(); handleEditTodoSave(); }}>
              {/* Title */}
              <div>
                <div className="mb-1 text-sm text-slate-300">Title</div>
                <input
                  ref={editTodoTitleRef}
                  value={editTodoTitle}
                  onChange={(e) => setEditTodoTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") return;
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      editTodoDescRef.current?.focus();
                      try { const L = (editTodoDescRef.current?.value || "").length; editTodoDescRef.current?.setSelectionRange(L, L); } catch { }
                    }
                  }}
                  placeholder="e.g., Review lecture notes"
                  className={`${FIELD} w-full`}
                />
              </div>

              {/* Description */}
              <div>
                <div className="mb-1 text-sm text-slate-300">Description</div>
                <textarea
                  ref={editTodoDescRef}
                  value={editTodoDesc}
                  onChange={(e) => setEditTodoDesc(e.target.value)}
                  placeholder="e.g., Summarize key ideas and write 3 flashcards."
                  rows={3}
                  className={`${FIELD} w-full resize-y`}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      const t = editTodoTitleRef.current; t?.focus();
                      try { const L = t.value.length; t.setSelectionRange(L, L); } catch { }
                    }
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      editTodoDDRef.current?.focus();
                      try { editTodoDDRef.current?.setSelectionRange(0, (editTodoDDRef.current?.value || "").length); } catch { }
                    }
                  }}
                />
              </div>

              {/* Date */}
              <div>
                <div className="mb-1 text-sm text-slate-300">Date</div>
                <SegmentedDate
                  dd={editTodoDD} mm={editTodoMM} yyyy={editTodoYYYY}
                  setDD={setEditTodoDD} setMM={setEditTodoMM} setYYYY={setEditTodoYYYY}
                  ddRef={editTodoDDRef} mmRef={editTodoMMRef} yyyyRef={editTodoYYYYRef}
                  titleRef={editTodoDescRef}
                />
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <GhostButton type="button" className="text-indigo-300 hover:text-indigo-200" onClick={closeEditTodoModal}>Cancel</GhostButton>
                <Button type="submit">Save</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {pendingTodoDelete && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          <div className="absolute inset-0 bg-black/60" onClick={closeDeleteTodoModal} />
          <Card className="relative z-10 w-full max-w-md p-6 md:p-7">
            <h3 className="text-xl font-semibold text-white">Delete to-do</h3>
            <p className="mt-2 text-sm text-slate-300">
              Are you sure you want to delete “{pendingTodoDelete.title}”? This can’t be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <GhostButton className="text-indigo-300 hover:text-indigo-200" onClick={closeDeleteTodoModal}>Cancel</GhostButton>
              <Button className="bg-rose-600 hover:bg-rose-500 text-white border border-rose-600 focus:ring-rose-400/40" onClick={handleDeleteTodoConfirm}>Delete</Button>
            </div>
          </Card>
        </div>
      )}









    </div>
  );
}
