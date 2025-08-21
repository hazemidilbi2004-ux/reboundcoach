// src/LandingPage.jsx
import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { createPortal } from "react-dom";
import { brand, Button, GhostButton, Badge, Card, useAppState } from "./App";
import { PLANS } from "./plans";

/* ---------- Small helpers ---------- */

function SectionTitleC({ eyebrow, title, right }) {
  return (
    <div className="mb-6 flex flex-col items-center justify-center text-center">
      {eyebrow && (
        <div className="mb-2 text-xs uppercase tracking-widest text-indigo-300/80">
          {eyebrow}
        </div>
      )}
      <h2 className="text-2xl font-bold text-white">{title}</h2>
      {right && <div className="mt-2">{right}</div>}
    </div>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 text-indigo-300">
      <path
        fill="currentColor"
        d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"
      />
    </svg>
  );
}

function ArrowRight() {
  return (
    <svg className="h-6 w-6 text-indigo-300" viewBox="0 0 24 24">
      <path fill="currentColor" d="M10 17l5-5-5-5v10z" />
    </svg>
  );
}

function Divider({ className = "" }) {
  // Hairline gradient line that works on dark and light
  return (
    <div
      aria-hidden="true"
      className={`mx-auto my-10 h-px w-full max-w-5xl
                  bg-gradient-to-r from-transparent via-white/15 to-transparent
                  dark:via-slate-700/40 ${className}`}
    />
  );
}


/* ===================================================================== */
/*                                PAGE                                    */
/* ===================================================================== */

export default function LandingPage() {
  const nav = useNavigate();
  const location = useLocation();
  const { authed, setAuthed } = useAppState();

  // Search bar (hero) demo value
  const [query, setQuery] = useState("Psych 210 | Classical Conditioning");

  // Auth modal state
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState("signup"); // "signup" | "login"

  // Form state (controlled)
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  // Password visibility (both hidden initially)
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  // Inline errors
  const [errors, setErrors] = useState({});

  // Open modal when navbar navigates to /?auth=login or /?auth=signup
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const m = params.get("auth");
    if (m === "login" || m === "signup") {
      setAuthMode(m);
      setShowAuthModal(true);
    }
  }, [location.search]);

  /* ---------- Actions ---------- */

  function handleExploreDemo() {
    // Demo mode: in-memory, no persistence
    nav("/dashboard/course/psych210?demo=1");
  }


  // NEW: Create from typing box -> sets flags so Dashboard opens Create Course modal
  function handleCreateFromTypingBox() {
    const typed = (query || "").trim();
    try {
      sessionStorage.setItem("afterLoginCreateCourse", "1");
      sessionStorage.setItem("afterLoginCreateCourseTitle", typed || "");
    } catch { }
    if (authed) nav("/dashboard");
    else {
      setAuthMode("signup");
      setShowAuthModal(true);
    }
  }

  // NEW: Go to Dashboard (no modal) -> clears flags
  function handleGoToDashboard() {
    try {
      sessionStorage.removeItem("afterLoginCreateCourse");
      sessionStorage.removeItem("afterLoginCreateCourseTitle");
    } catch { }
    if (authed) nav("/dashboard");
    else {
      setAuthMode("signup");
      setShowAuthModal(true);
    }
  }

  function openSignup() {
    setAuthMode("signup");
    setShowAuthModal(true);
  }

  function openUpgradeFlow() {
    if (authed) nav("/upgrade");
    else openSignup();
  }

  function closeModal() {
    setShowAuthModal(false);
    setErrors({});
    // clean querystring if we opened via /?auth=...
    if (location.search.includes("auth=")) {
      nav("/", { replace: true });
    }
  }

  function switchMode(next) {
    setAuthMode(next);
    setErrors({});
  }

  function validate() {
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

  function submitAuth(e) {
    e.preventDefault();
    if (!validate()) return;
    // Demo success path
    setAuthed(true);
    setShowAuthModal(false);
    nav("/dashboard");
  }

  /* ---------- Render ---------- */

  return (
    <div>
      {/* Hero */}
      <section className="mb-14">
        <Card className={`p-8 md:p-12 ${brand.panel}`}>
          <div className="flex flex-col items-start gap-8 md:flex-row md:items-center md:gap-12">
            <div className="flex-1">
              <h1 className="mb-4 text-4xl font-extrabold leading-tight text-white md:text-5xl">
                Learn faster. Remember longer.{" "}
                <span className={brand.accent}>Ship your exams.</span>
              </h1>
              <p className="mb-6 max-w-2xl text-slate-300">
                Drop your files, get clean notes, auto-generate quizzes, track weak
                spots, and build a study plan that actually sticks.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                {/* CHANGED: this used to be “Create Section”; now Go to Dashboard (no modal) */}
                <Button onClick={handleGoToDashboard}>Go to Dashboard</Button>
                <GhostButton onClick={handleExploreDemo}>Try Psych 210 demo</GhostButton>
              </div>
            </div>

            <div className="w-full max-w-md">
              <label className="mb-2 block text-sm font-medium text-indigo-200/80">
                Search or start a section
              </label>
              <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/60 px-3 py-3">
                <svg viewBox="0 0 24 24" className="h-5 w-5 text-indigo-300">
                  <path
                    fill="currentColor"
                    d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16a6.471 6.471 0 0 0 4.23-1.57l.27.28v.79l5 4.99L20.49 19Zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14Z"
                  />
                </svg>
                <input
                  className="w-full bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
                  placeholder="e.g. Psych 210 • Chapter 3, or ‘Neural Networks’"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {/* CHANGED: still “Create Section”, but this is the modal path via sessionStorage flags */}
                <Button className="shrink-0" onClick={handleCreateFromTypingBox}>
                  Create Section
                </Button>
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Examples: “Phil 201: Ethics”, “OS Midterm Units 1–3”, “Halal finance basics”
              </p>
            </div>
          </div>
        </Card>
      </section>
      <Divider />

      {/* Agent workflow */}
      <section className="mb-16">
        <SectionTitleC eyebrow="Agent workflow" title="From file to mastery — in one flow" />
        <Workflow />
      </section>
      <Divider />


      {/* Product features (pillars) */}
      <section className="mb-20 space-y-8">
        <SectionTitleC eyebrow="Product" title="Everything you need to study like a pro" />
        <FeatureGrid />
      </section>
      <Divider />

      {/* Pricing (sync with plans.js; keep border ring and 'Popular' for Premium) */}
      <section className="mb-24">
        <Pricing
          authed={authed}
          onStartFree={() => (authed ? nav("/dashboard") : openSignup())}
          onUpgrade={openUpgradeFlow}
        />
      </section>
      <Divider />

      {/* Guest CTA at bottom (Part 3) */}
      {!authed && (
        <section className="mb-24">
          <Card className="p-8 md:p-10 text-center">
            <div className="mb-2 text-xs uppercase tracking-widest text-indigo-300/80">
              Get started
            </div>
            <h3 className="text-2xl font-bold text-white">
              Start creating your own courses
            </h3>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-300">
              Sign up now and turn your notes into a personal learning system —
              track XP, streaks, and crush your goals.
            </p>
            <div className="mt-5">
              <Button onClick={openSignup}>Create your free account</Button>
            </div>
          </Card>
        </section>
      )}

      {/* Auth Modal */}
      {showAuthModal && (
        <AuthModal
          mode={authMode}
          onSwitchMode={switchMode}
          onClose={closeModal}
          onSubmit={submitAuth}
          // controlled fields
          firstName={firstName}
          lastName={lastName}
          email={email}
          password={password}
          confirm={confirm}
          setFirstName={setFirstName}
          setLastName={setLastName}
          setEmail={setEmail}
          setPassword={setPassword}
          setConfirm={setConfirm}
          showPw={showPw}
          setShowPw={setShowPw}
          showConfirmPw={showConfirmPw}
          setShowConfirmPw={setShowConfirmPw}
          errors={errors}
        />
      )}
    </div>
  );
}

/* ===================================================================== */
/*                        PAGE-LOCAL COMPONENTS                           */
/* ===================================================================== */

function Workflow() {
  const steps = [
    "Open course",
    "Upload files",
    "Generate clean notes",
    "Create quiz & answer",
    "Log weak areas",
    "Set goal & plan",
    "Reflect & level up",
  ];
  return (
    <div className="grid gap-4 md:grid-cols-7">
      {steps.map((label, i) => (
        <Card key={label} className="relative p-4 is-hoverable">
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500/30 text-sm font-bold text-indigo-200 ring-1 ring-white/10">
              {i + 1}
            </span>
            <div className="px-3 text-sm font-medium text-white">{label}</div>
          </div>
          {i < steps.length - 1 && (
            <div className="absolute -right-3 top-1/2 hidden -translate-y-1/2 md:block">
              <ArrowRight />
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}

function FeatureGrid() {
  const features = [
    {
      t: "Sections & File Intelligence",
      d: "Create courses (Psych 210, Phil 201) and keep files, notes, and chats scoped per section. Upload PDFs/DOCX/PPTX → we parse, preview, and let you summarize or rewrite into clean, structured notes.",
    },
    {
      t: "Smart Notes & Export",
      d: "Two lanes: Manual notes (your writing) + AI notes (from files or chat). Support headings, bullets, quotes; one-click clean-up and summary. Export to Markdown/PDF/Docx when you’re ready to share.",
    },
    {
      t: "Contextual AI Chat",
      d: "A coach that remembers each section. Ask questions, request rewrites, or generate study guides based on what you uploaded and learned. Tag chats by topic for quick review later.",
    },
    {
      t: "Custom Exams & Weakness Tracking",
      d: "Generate MCQ, fill-in-the-blank, and short-answer. Optional audio answers. We log mistakes, timing, and confidence signals to surface weak concepts automatically.",
    },
    {
      t: "Progress, Goals & Reminders",
      d: "See XP, streaks, time studied, and topics reviewed. Set goals like ‘Learn X in Y weeks’ — we split into milestones, adjust pacing, and (optionally) nudge you via reminders.",
    },
    {
      t: "Gamification & Talk-to-Learn",
      d: "Earn XP for quizzes, reviews, and goals. Track streaks and levels; cohorts can add leaderboards. Prefer speaking? Use Talk-to-Learn: think out loud → transcript → reflective prompts.",
    },
  ];

  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {features.map((f) => (
        <Card key={f.t} className="p-6 is-hoverable">
          <div className="mb-2 text-sm font-semibold text-indigo-200">{f.t}</div>
          <p className="text-sm text-slate-300">{f.d}</p>
        </Card>
      ))}
    </div>
  );
}

/* ---------- Pricing (uses PLANS from plans.js) ---------- */

function Pricing({ authed, onStartFree, onUpgrade }) {
  // Landing shows Free & Premium
  const plans = PLANS.filter((p) => p.key === "free" || p.key === "premium");

  // Gold frame + soft glow (same vibe as the dashboard banner)
  const premiumCardGlow =
    "border-amber-400/50 ring-1 ring-inset ring-amber-300/80 " +
    "shadow-[0_0_0_1px_rgba(251,191,36,0.25),0_10px_30px_-10px_rgba(251,191,36,0.35)]";

  // Less orange, more lemon-gold button
  const premiumBtnClass =
    "bg-yellow-500 hover:bg-yellow-100 active:bg-yellow-300 text-slate-200";


  return (
    <div>
      <SectionTitleC eyebrow="Pricing" title="Simple plans for serious students" />
      <div className="grid gap-6 md:grid-cols-2">
        {plans.map((p) => {
          const isPremium = p.key === "premium";
          const ctaLabel = isPremium
            ? authed
              ? "Manage plan"
              : "Upgrade now"
            : authed
              ? "Go to dashboard"
              : "Start free";
          const onClick = isPremium ? onUpgrade : onStartFree;

          return (
            <Card
              key={p.key}
              className={`p-6 ${isPremium ? "hover-lift-sm" : "is-hoverable"} ${isPremium ? premiumCardGlow : ""}`}
            >

              <div className="mb-4 flex items-center justify-between">
                <div className="text-lg font-bold text-white">{p.name}</div>
                {p.popular && <Badge>{p.badgeText || "Popular"}</Badge>}
              </div>

              <div className="mb-1 text-3xl font-extrabold text-white">
                {p.priceDisplay}
              </div>

              <ul className="mb-6 mt-4 space-y-2 text-sm text-slate-300">
                {p.perks.map((x) => (
                  <li key={x} className="flex items-start gap-2">
                    <Check /> <span>{x}</span>
                  </li>
                ))}
              </ul>

              <Button
                className={`w-full ${isPremium ? premiumBtnClass : ""}`}
                onClick={onClick}
              >
                {ctaLabel}
              </Button>
            </Card>
          );
        })}
      </div>
    </div>
  );

}

/* ---------- Auth Modal ---------- */

function AuthModal(props) {
  const {
    mode,
    onSwitchMode,
    onClose,
    onSubmit,
    firstName,
    lastName,
    email,
    password,
    confirm,
    setFirstName,
    setLastName,
    setEmail,
    setPassword,
    setConfirm,
    showPw,
    setShowPw,
    showConfirmPw,
    setShowConfirmPw,
    errors,
  } = props;

  const isSignup = mode === "signup";
  const eyebrow = isSignup ? "Sign up" : "Log in";
  const title = isSignup ? "Create your account" : "Welcome back";
  const blurb = isSignup
    ? "Save progress, earn XP, and track streaks."
    : "Pick up where you left off.";

  const panel = (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
      aria-modal="true"
      role="dialog"
    >
      {/* Backdrop — click outside to close */}
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      {/* Panel; clicks inside shouldn't close it */}
      <Card
        className="relative z-10 w-full max-w-xl rounded-[28px] border border-white/10 bg-slate-900/70 p-6 shadow-2xl md:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-indigo-300/80">
          {eyebrow}
        </div>

        <h3 className="text-3xl font-extrabold leading-tight text-white">
          {title}
        </h3>
        <p className="mt-1 text-sm text-slate-300">{blurb}</p>

        <form className="mt-6 space-y-3" onSubmit={onSubmit}>
          {isSignup && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="First name"
                value={firstName}
                onChange={setFirstName}
                error={errors.firstName}
              />
              <Field
                label="Last name"
                value={lastName}
                onChange={setLastName}
                error={errors.lastName}
              />
            </div>
          )}

          <Field
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            error={errors.email}
          />

          <PasswordField
            label="Password"
            value={password}
            onChange={setPassword}
            show={showPw}
            setShow={setShowPw}
            error={errors.password}
          />

          {isSignup && (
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
            <GhostButton type="button" onClick={onClose}>
              Cancel
            </GhostButton>
            <Button type="submit">
              {isSignup ? "Create account" : "Log in"}
            </Button>
          </div>
        </form>

        <div className="mt-5 text-center text-sm text-slate-300">
          {isSignup ? (
            <>
              Already have an account?{" "}
              <button
                className="font-semibold text-indigo-300 hover:underline"
                onClick={() => onSwitchMode("login")}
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
                onClick={() => onSwitchMode("signup")}
                type="button"
              >
                Create one →
              </button>
            </>
          )}
        </div>
      </Card>
    </div>
  );

  return createPortal(panel, document.body);
}

function Field({ label, value, onChange, error, type = "text" }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-indigo-200/80">
        {label}
      </label>
      <input
        type={type}
        className={`w-full rounded-2xl border ${error ? "border-rose-500/70" : "border-white/10"
          } bg-slate-900/60 px-3 py-2 text-sm text-white outline-none`}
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
      <label className="mb-1 block text-xs font-medium text-indigo-200/80">
        {label}
      </label>
      <div
        className={`flex items-center gap-2 rounded-2xl border ${error ? "border-rose-500/70" : "border-white/10"
          } bg-slate-900/60 px-3 py-2`}
      >
        <input
          type={show ? "text" : "password"}
          className="w-full bg-transparent text-sm text-white outline-none"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onMouseDown={(e) => e.stopPropagation()} // avoid backdrop clicks
        />
        <button
          type="button"
          className="select-none text-xs font-semibold text-indigo-300 hover:text-indigo-200"
          onClick={() => setShow((s) => !s)}
          onMouseDown={(e) => e.preventDefault()} // prevent focus jumps
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? "Hide" : "Show"}
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-rose-300">{error}</p>}
    </div>
  );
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