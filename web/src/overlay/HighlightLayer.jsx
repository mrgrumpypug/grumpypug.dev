import React from "react";
import labels from "../../content/site.json";
export function HighlightLayer({
  target,
  onAdvance,
  index = 0,
  label = labels.targetLabel,
}) {
  if (!target) return null;
  const Tag = onAdvance ? "button" : "div";
  return (
    <Tag
      className="gp-highlight"
      style={{
        left: target.x * 100 + "%",
        top: target.y * 100 + "%",
        width: target.w * 100 + "%",
        height: target.h * 100 + "%",
      }}
      onClick={onAdvance}
      aria-label={label}
    >
      <span>{String(index + 1).padStart(2, "0")}</span>
    </Tag>
  );
}
