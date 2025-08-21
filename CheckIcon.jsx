import React from "react";

/**
 * CheckIcon — tick only (no circle)
 * - Uses `currentColor` so parent button classes control the color.
 * - Slight scale-up when `filled` is true for satisfying feedback.
 */
export default function CheckIcon({
  className = "",
  size = 18,
  filled = false,
  strokeWidth = 2,
}) {
  const s = size;
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      className={`transition-transform duration-150 ${filled ? "scale-110" : ""} ${className}`}
      aria-hidden="true"
    >
      <path
        d="M5.5 12.5l4 4 9-9"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
