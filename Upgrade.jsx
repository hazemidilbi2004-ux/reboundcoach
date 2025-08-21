// src/Upgrade.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, GhostButton, Badge, Card, useAppState } from "./App";
import { PLANS, PLAN_KEYS, PLANS_BY_KEY } from "./plans";

export default function Upgrade() {
  const nav = useNavigate();
  const { plan, setPlan } = useAppState();
  const [modal, setModal] = useState(null); // { kind: 'upgrade'|'downgrade', planKey: 'premium'|'free' }

  function upgrade() {
    setPlan(PLAN_KEYS.PREMIUM);
    setModal({ kind: "upgrade", planKey: PLAN_KEYS.PREMIUM });
  }

  function downgrade() {
    setPlan(PLAN_KEYS.FREE);
    setModal({ kind: "downgrade", planKey: PLAN_KEYS.FREE });
  }

  // Only Free and Premium on this page
  const plans = PLANS.filter(
    (p) => p.key === PLAN_KEYS.FREE || p.key === PLAN_KEYS.PREMIUM
  );

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-white">
          Upgrade Plan
        </h1>
        <p className="mt-2 text-indigo-200/80">
          Choose the plan that fits your flow.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {plans.map((p) => {
          const isCurrent = plan === p.key;
          const isPremiumCard = p.key === PLAN_KEYS.PREMIUM;
          const isFreeCard = p.key === PLAN_KEYS.FREE;

          // Strong premium frame (matches your yellow CTA)
          const premiumFrame =
            "border-yellow-400/90 ring-1 ring-inset ring-yellow-300/50 shadow-[0_0_0_1.5px_rgba(250,204,21,0.85),0_14px_38px_-12px_rgba(250,204,21,0.55)] bg-gradient-to-b from-yellow-500/5 to-transparent";

          // Subtle frame for the Free card
          const freeFrame = "ring-1 ring-indigo-400/30 border-indigo-400/20";

          return (
            <Card
              key={p.key}
              className={`p-6 is-hoverable ${isPremiumCard ? premiumFrame : isFreeCard ? freeFrame : ""
                }`}
            >

              <div className="mb-4 flex items-center justify-between">
                <div className="text-lg font-bold text-white">{p.name}</div>
                {p.popular && <Badge>{p.badgeText || "Popular"}</Badge>}
              </div>

              <div className="mb-1 text-3xl font-extrabold text-white">
                {p.priceDisplay}
              </div>
              {p.blurb && (
                <div className="mb-4 text-sm text-indigo-200/80">{p.blurb}</div>
              )}

              <ul className="mb-6 space-y-2 text-sm text-slate-300">
                {p.perks.map((x) => (
                  <li key={x} className="flex items-start gap-2">
                    <svg className="mt-1 h-4 w-4 text-indigo-300" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"
                      />
                    </svg>
                    <span>{x}</span>
                  </li>
                ))}
              </ul>

              {isCurrent ? (
                <Button className="w-full" disabled>
                  Current plan
                </Button>
              ) : isPremiumCard ? (
                <Button
                  className="w-full bg-yellow-500 hover:bg-yellow-100 active:bg-yellow-300 text-slate-200"
                  onClick={upgrade}
                >
                  Upgrade now
                </Button>
              ) : (
                <Button className="w-full" onClick={downgrade}>
                  Switch to Free
                </Button>
              )}
            </Card>
          );
        })}
      </div>

      {/* Plan change modal */}
      {modal && (
        <PlanChangeModal
          kind={modal.kind}
          plan={PLANS_BY_KEY[modal.planKey]}
          onClose={() => setModal(null)}
          onGo={() => {
            setModal(null);
            nav("/dashboard");
          }}
        />
      )}
    </div>
  );
}

/* ====================== Modal (theme-consistent) ====================== */
function PlanChangeModal({ kind, plan, onClose, onGo }) {
  const isUpgrade = kind === "upgrade";
  const title = isUpgrade ? "Welcome to Premium!" : "You’re back on Free";
  const subtitle = isUpgrade
    ? "Here’s what you’ve unlocked:"
    : "Here’s what’s included now:";

  // Frames & CTA styling to match your theme
  const premiumFrame =
    "border-yellow-400/90 ring-1 ring-inset ring-yellow-300/50 shadow-[0_0_0_1.5px_rgba(250,204,21,0.85),0_14px_38px_-12px_rgba(250,204,21,0.55)]";
  const freeFrame = "ring-1 ring-indigo-400/30 border-indigo-400/20";
  const frame = isUpgrade ? premiumFrame : freeFrame;

  const primaryBtn =
    isUpgrade
      ? "bg-yellow-500 hover:bg-yellow-100 active:bg-yellow-300 text-slate-200"
      : "bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <Card className={`relative z-10 w-full max-w-md p-6 md:p-7 bg-slate-950/90 ${frame}`}>
        <div className="mb-2 text-xl font-semibold text-white">{title}</div>
        <div className="text-sm text-slate-300">{subtitle}</div>

        <ul className="mt-4 space-y-2 text-sm text-slate-200">
          {plan.perks.map((perk) => (
            <li key={perk} className="flex items-start gap-2">
              <svg className="mt-1 h-4 w-4 text-indigo-300" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"
                />
              </svg>
              <span>{perk}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <GhostButton onClick={onClose}>Close</GhostButton>
          <Button className={primaryBtn} onClick={onGo}>
            Go to Dashboard
          </Button>
        </div>
      </Card>
    </div>
  );
}


// AHWAAAAAKKKKK