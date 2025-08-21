// src/App.jsx
import React, { createContext, useContext, useMemo, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { createPortal } from "react-dom";
import { DEFAULT_PLAN, isPremium } from "./plans";

//HAHAHAHAHAHHAHAHAHIAHIHAIAHIAH\
// Lazy-load pages
const LandingPage = React.lazy(() => import("./LandingPage"));
const Dashboard = React.lazy(() => import("./Dashboard"));
const Profile = React.lazy(() => import("./Profile"));
const Upgrade = React.lazy(() => import("./Upgrade"));

/* ============================== Theme ============================== */
export const brand = {
  bg: "bg-gradient-to-b from-indigo-900 via-slate-950 to-slate-950",
  panel: "bg-slate-900/60 backdrop-blur",
  card: "bg-slate-900/40 backdrop-blur",
  accent: "text-indigo-300",
  btn: "bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700",
  ring: "focus:ring focus:ring-indigo-400/50",
};

/* ========================= UI Primitives =========================== */
export const Button = ({ children, className = "", ...props }) => (
  <button
    className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold text-white shadow-sm
      ${brand.btn}
      transform-gpu transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] hover:shadow-lg
      focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400/50
      disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    {...props}
  >
    {children}
  </button>
);

export const GhostButton = ({ children, className = "", ...props }) => (
  <button
    className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold text-indigo-200/90
      hover:text-white hover:bg-white/5
      transform-gpu transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]
      focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400/50
      ${className}`}
    {...props}
  >
    {children}
  </button>
);


export const Badge = ({ children }) => (
  <span className="rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-medium text-indigo-200">{children}</span>
);

export const Card = ({ children, className = "" }) => (
  <div className={`rounded-3xl ${brand.card} border border-white/5 shadow-xl ${className}`}>{children}</div>
);

/* ============================ App State ============================ */
const AppStateContext = createContext(null);
export const useAppState = () => useContext(AppStateContext);

/* ============================== Navbar ============================= */
function Navbar() {
  const nav = useNavigate();
  const { authed, setAuthed, xp, streak, plan } = useAppState();
  const premium = isPremium(plan);
  const [showSignOut, setShowSignOut] = useState(false);

  // Display override for guests
  const displayXp = authed ? xp : "";
  const displayStreak = authed ? streak : 0;

  // Leveling? <span className="font-semibold text-white">{displayXp}</span>

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/70 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          {/* Logo: go to dashboard if authed, else landing */}
          <button onClick={() => nav(authed ? "/dashboard" : "/")} className="group inline-flex items-center gap-2">
            <Logo className="h-7 w-7" />
            <span className="text-lg font-bold text-white group-hover:text-indigo-200"> NoteNest (demo) </span>
          </button>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-3 md:flex">
              <div className="rounded-xl border border-white/10 px-3 py-1 text-xs text-indigo-200/90">
                Leveling? 
              </div>
              <div className="rounded-xl border border-white/10 px-3 py-1 text-xs text-indigo-200/90">
                Streak: <span className="font-semibold text-white">{displayStreak}🔥</span>
              </div>
            </div>

            {authed ? (
              <>
                <GhostButton className="hidden md:inline-flex" onClick={() => nav("/dashboard")}>
                  Dashboard
                </GhostButton>
                <button
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full
              bg-indigo-600/30 ring-2 ${premium
                      ? "ring-amber-400 shadow-[0_0_0_2px_rgba(251,191,36,0.25)]"
                      : "ring-white/10"
                    }`}
                  onClick={() => nav("/profile")}
                  title="Profile"
                >

                  <svg viewBox="0 0 24 24" className="h-5 w-5 text-indigo-200">
                    <path fill="currentColor" d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5Zm0 2c-5.33 0-8 2.67-8 6a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1c0-3.33-2.67-6-8-6Z" />
                  </svg>
                </button>
                <Button onClick={() => setShowSignOut(true)} className="bg-slate-800 hover:bg-slate-700">
                  Sign out
                </Button>
              </>
            ) : (
              <Button onClick={() => nav("/?auth=login")}>
                <svg viewBox="0 0 24 24" className="h-4 w-4">
                  <path fill="currentColor" d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5Zm0 2c-5.33 0-8 2.67-8 6a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1c0-3.33-2.67-6-8-6Z" />
                </svg>
                Sign in
              </Button>
            )}
          </div>
        </div>
      </header>

      {showSignOut && (
  <SignOutModal
    onCancel={() => setShowSignOut(false)}
    onConfirm={() => {
      setShowSignOut(false);
      // clean up banner state so next login is considered "fresh"
      try {
        sessionStorage.removeItem("upgradeBannerDismissed");
        sessionStorage.removeItem("bannerLoginHandled");   // <— new
      } catch {}
      setAuthed(false);
      nav("/");
    }}
  />
)}


    </>
  );
}

function SignOutModal({ onCancel, onConfirm }) {
  const modal = (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-black/60" onClick={onCancel} />
      <Card className="relative z-10 w-full max-w-md p-6 md:p-7">
        <h3 className="text-xl font-semibold text-white">Are you sure you want to sign out?</h3>
        <p className="mt-2 text-sm text-slate-300">You can always sign back in to continue where you left off.</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <GhostButton onClick={onCancel}>Stay signed in</GhostButton>
          <Button onClick={onConfirm} className="bg-rose-600 hover:bg-rose-500 active:bg-rose-700">
            Log out
          </Button>
        </div>
      </Card>
    </div>
  );
  return createPortal(modal, document.body);
}

function Logo({ className = "h-6 w-6" }) {
  return (
    <svg viewBox="0 0 200 200" className={className}>
      <defs>
        <linearGradient id="g" x1="0" x2="1">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r="92" fill="url(#g)" opacity="0.15" />
      <path d="M50 120c40-10 60-10 100 0" stroke="url(#g)" strokeWidth="10" fill="none" strokeLinecap="round" />
      <path d="M60 85h80" stroke="url(#g)" strokeWidth="10" strokeLinecap="round" />
      <circle cx="60" cy="85" r="5" fill="#818cf8" />
      <circle cx="140" cy="85" r="5" fill="#22d3ee" />
    </svg>
  );
}

/* ============================== App Root ============================ */
export default function App() {
  const [authed, setAuthed] = useState(false);
  const [xp, setXp] = useState(120);
  const [streak, setStreak] = useState(3);
  const [plan, setPlan] = useState(DEFAULT_PLAN); // "free" | "premium"

  const ctx = useMemo(
    () => ({ authed, setAuthed, xp, setXp, streak, setStreak, plan, setPlan }),
    [authed, xp, streak, plan]
  );

  return (
    <div className={`min-h-screen ${brand.bg} text-slate-200`}>
      <AppStateContext.Provider value={ctx}>
        <BrowserRouter>
          <Navbar />
          <main className="mx-auto max-w-7xl px-4 pb-28 pt-10 md:pt-14">
            <React.Suspense fallback={<Skeleton />}>
              <Routes>
                {/* Authed users should not see landing; redirect to /dashboard */}
                <Route
                  path="/"
                  element={authed ? <Navigate to="/dashboard" replace /> : <LandingPage />}
                />
                <Route
                  path="/dashboard/*"
                  element={
                    <RequireAuth>
                      <Dashboard />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <RequireAuth>
                      <Profile />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/upgrade"
                  element={
                    <RequireAuth>
                      <Upgrade />
                    </RequireAuth>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </React.Suspense>
          </main>
          <Footer />
        </BrowserRouter>

        {/* Global focus/tint backdrop (hidden by default).
            Chat focus will toggle this element's visibility. */}
        <div
          id="global-focus-backdrop"
          className="fixed inset-0 z-[200] hidden bg-black/70"
          aria-hidden="true"
        />
      </AppStateContext.Provider>
    </div>
  );
}


/* ============================= Route Guards ========================= */
function RequireAuth({ children }) {
  const { authed } = useAppState();
  const location = useLocation();
  // Allow unauthenticated access ONLY to the demo course route
  const isDemoCourse = location.pathname.startsWith("/dashboard/course/psych210");
  if (authed || isDemoCourse) return children;
  return <Navigate to="/" replace />;
}

/* ============================== Footer ============================== */
function Footer() {
  return (
    <footer className="border-t border-white/10 py-10 text-center text-sm text-slate-400">
      Built for Hazem • NoteNest (demo) © {new Date().getFullYear()}
    </footer>
  );
}

/* ============================= Skeleton ============================= */
function Skeleton() {
  return (
    <div className="animate-pulse rounded-3xl border border-white/10 bg-slate-900/40 p-8">
      <div className="mb-4 h-6 w-56 rounded bg-white/10" />
      <div className="mb-2 h-4 w-full rounded bg-white/5" />
      <div className="mb-2 h-4 w-11/12 rounded bg-white/5" />
      <div className="h-4 w-10/12 rounded bg-white/5" />
    </div>
  );
}
