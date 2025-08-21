// src/dashSections/ui/persist.js
// Minimal adapter so UI never talks to localStorage directly.
// Later, swap these to real API calls without touching UI.

const safeParse = (raw, fallback) => {
  try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
};

export const goalsStore = {
  load() {
    return safeParse(localStorage.getItem("goals"), null);
  },
  save(goals) {
    try { localStorage.setItem("goals", JSON.stringify(goals)); } catch {}
  },
};

export const todosStore = {
  load() {
    return safeParse(localStorage.getItem("todos"), null);
  },
  save(todos) {
    try { localStorage.setItem("todos", JSON.stringify(todos)); } catch {}
  },
};

/*
  —— Later (backend) ——
  Replace with:
    - load(): await fetch('/api/goals?userId=...')
    - save(): await fetch('/api/goals/bulk', { method:'PUT', body: JSON.stringify(goals) })
  Optionally keep localStorage as offline cache (write-through).
*/
