import React from "react";

/** Small gold crown icon. Inherit color via `text-*` classes. */
export default function Crown({ className = "", title = "Premium" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      role="img"
      className={`inline-block ${className}`}
    >
      <path
        fill="currentColor"
        d="M5 19h14a1 1 0 0 0 1-1v-7.59l-3.3 3.29a1 1 0 0 1-1.4 0L12 10l-3.3 3.7a1 1 0 0 1-1.4 0L4 10.41V18a1 1 0 0 0 1 1zm15-12a2 2 0 1 0-3.6 1.2L14 10l-2-2-2 2-2.4-1.8A2 2 0 1 0 3 7a2 2 0 0 0 .7 1.53L5 9.6V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9.6l1.3-1.07A2 2 0 0 0 20 7z"
      />
      <title>{title}</title>
    </svg>
  );
}
