import React from "react";

/**
 * Eyebrow + Title header used at the top of cards/sections.
 *
 * Props:
 * - eyebrow: small uppercase label (string or node)
 * - title: main heading (string or node)
 * - right: optional right-aligned node (e.g., a button group)
 * - className: extra classes for the wrapper
 */
export default function EyebrowTitle({ eyebrow, title, right, className = "" }) {
  return (
    <div className={`mb-4 flex items-start justify-between gap-3 ${className}`}>
      <div>
        {eyebrow ? (
          <div className="text-[11px] uppercase tracking-widest text-slate-400">
            {eyebrow}
          </div>
        ) : null}
        {title ? (
          <h3 className="mt-1 text-lg font-semibold text-white">{title}</h3>
        ) : null}
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}
