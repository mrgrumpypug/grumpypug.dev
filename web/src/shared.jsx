import React from "react";
import t from "../content/site.json";
const modules = import.meta.glob("../content/tutorials/*.json", {
  eager: true,
  import: "default",
});
const ordered = ["flange", "fasteners", "bore"];
export const samples = Object.values(modules).sort(
  (a, b) =>
    (ordered.includes(a.id) ? ordered.indexOf(a.id) : 999) -
    (ordered.includes(b.id) ? ordered.indexOf(b.id) : 999),
);
export function Shortcut({ compact = false }) {
  return (
    <kbd
      className={"hotkey" + (compact ? " compact" : "")}
      aria-label="Ctrl Shift A"
    >
      Ctrl <span>⇧</span> A
    </kbd>
  );
}
export function Thumb({ id }) {
  // Orthographic detail drawings of the sample features, including the hidden centerline.
  return (
    <svg className="thumb" viewBox="0 0 84 54" aria-hidden="true">
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      >
        {id === "flange" ? (
          <>
            <ellipse cx="42" cy="33" rx="26" ry="11" />
            <path d="M16 33v4a26 11 0 0 0 52 0v-4M25 26v-5m34 5v-5M25 21a17 7 0 0 0 34 0" />
            <ellipse cx="42" cy="21" rx="17" ry="7" />
            <path d="M31 19v-5m22 5v-5M31 18a11 5 0 0 0 22 0" />
            <ellipse cx="42" cy="14" rx="11" ry="5" />
            <ellipse cx="42" cy="14" rx="6" ry="2.4" />
            <ellipse cx="23" cy="32" rx="3" ry="1.5" />
            <ellipse cx="58" cy="36" rx="3" ry="1.5" />
          </>
        ) : id === "fasteners" ? (
          <g transform="rotate(32 42 27)">
            <path d="m31 12 7-5h11l6 5-6 5H38zM31 12v8l7 5h11l6-5v-8M38 17v8m11-8v8M37 24v19l5 4 5-3V24m-10 3 10 5m-10 0 10 5m-10 0 10 5" />
            <path d="m39 12 3-2h3l3 2-3 2h-3z" />
          </g>
        ) : (
          <>
            <path d="M19 24v10a23 11 0 0 0 46 0V24" />
            <ellipse cx="42" cy="24" rx="23" ry="11" />
            <ellipse cx="42" cy="24" rx="15" ry="7" />
            <path d="M28 26c6-6 21-7 28 0M19 31c3 15 41 16 46 0" />
          </>
        )}
      </g>
      <g stroke="var(--accent)" strokeWidth=".8" opacity=".8">
        <path d="M8 44h7m-3-3v6m57-37h7m-3-3v6" />
      </g>
    </svg>
  );
}
