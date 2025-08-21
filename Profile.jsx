import React from "react";
import { useNavigate } from "react-router-dom";
import { GhostButton, Card, useAppState } from "./App";

export default function Profile() {
  const nav = useNavigate();
  const { xp, streak, plan } = useAppState();
  const isPremium = plan === "premium";

  // Demo stats — wire these to real data later
  const stats = [
    { label: "Total files uploaded", value: 12 },
    { label: "Quizzes completed", value: 9 },
    { label: "Total sections created", value: 3 },
    { label: "Leveling (xp)?", value: "-" },
    { label: "Current streak", value: `${streak}🔥` },
    { label: "Last active", value: new Date().toLocaleDateString() },
  ];

  return (
    <div className="space-y-8">
      {/* Page header (keeps it minimal/non-pushy) */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white">Profile</h1>
        <GhostButton onClick={() => nav("/upgrade")}>View membership plan</GhostButton>
      </div>

      {/* Membership section — simplified, no plan pill, no big upgrade box */}
      <Card className="p-6 md:p-7">
        <div className="mb-6">
          <div className="mb-2 text-xs uppercase tracking-widest text-indigo-300/80">Membership</div>
          <h2 className="text-2xl font-bold text-white">Your plan</h2>
          <p className="mt-2 text-sm text-slate-300">
            {isPremium
              ? "You’re on Premium. Enjoy unlimited files, deeper analytics, goals, and device sync."
              : "You’re on the Free plan. Great to get started and try things out."}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-5">
          <h3 className="text-lg font-semibold text-white">
            {isPremium ? "Included in Premium" : "Included in Free"}
          </h3>
          <ul className="mt-4 space-y-2 text-sm text-slate-300">
            {isPremium ? (
              <>
                <ListItem>Unlimited files</ListItem>
                <ListItem>Weakness tracking & analytics</ListItem>
                <ListItem>Goals & reminders</ListItem>
                <ListItem>Sync across devices</ListItem>
              </>
            ) : (
              <>
                <ListItem>3 files</ListItem>
                <ListItem>Basic notes & quizzes</ListItem>
                <ListItem>XP & streaks</ListItem>
              </>
            )}
          </ul>

          {/* Subtle link only — no primary upgrade button here */}
          <div className="mt-5">
            <GhostButton onClick={() => nav("/upgrade")}>
              {isPremium ? "Manage billing" : "See Premium benefits"}
            </GhostButton>
          </div>
        </div>
      </Card>

      {/* Stats grid */}
      <Card className="p-6">
        <div className="mb-6">
          <div className="mb-2 text-xs uppercase tracking-widest text-indigo-300/80">Stats</div>
          <h2 className="text-2xl font-bold text-white">Your activity</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-white/10 bg-slate-900/50 p-4">
              <div className="text-xs uppercase tracking-wide text-indigo-200/80">{s.label}</div>
              <div className="mt-2 text-2xl font-extrabold text-white">{s.value}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function ListItem({ children }) {
  return (
    <li className="flex items-start gap-2">
      <svg className="mt-0.5 h-4 w-4 text-indigo-300" viewBox="0 0 24 24">
        <path fill="currentColor" d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
      </svg>
      <span>{children}</span>
    </li>
  );
}
