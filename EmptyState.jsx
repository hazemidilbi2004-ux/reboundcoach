import React from "react";
export default function EmptyState({ icon, title, children, action, className = "" }) {
  return (
    <div className={`rounded-2xl border border-white/10 p-8 text-center bg-white/[0.02] ${className}`}>
      {icon && <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-white/5 text-slate-200">{icon}</div>}
      {title && <h4 className="mt-4 text-base font-semibold text-white">{title}</h4>}
      {children && <p className="mt-1 text-sm leading-6 text-slate-300">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
