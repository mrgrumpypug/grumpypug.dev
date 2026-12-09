import React, { useRef, useState } from "react";
import labels from "../../content/site.json";
function location(event, rect) {
  const unit = (n) => Math.min(1, Math.max(0, n));
  return {
    x: unit((event.clientX - rect.left) / rect.width),
    y: unit((event.clientY - rect.top) / rect.height),
  };
}
function Mark({ mark }) {
  const { tool, x1, y1, x2, y2 } = mark;
  const px = (v) => v * 1000;
  if (tool === "arrow")
    return (
      <g>
        <line
          x1={px(x1)}
          y1={px(y1)}
          x2={px(x2)}
          y2={px(y2)}
          vectorEffect="non-scaling-stroke"
        />
        <path
          transform={`translate(${px(x2)} ${px(y2)}) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI})`}
          d="M-23 -15 0 0 -23 15"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    );
  return (
    <ellipse
      cx={px((x1 + x2) / 2)}
      cy={px((y1 + y2) / 2)}
      rx={px(Math.abs(x2 - x1) / 2)}
      ry={px(Math.abs(y2 - y1) / 2)}
      vectorEffect="non-scaling-stroke"
    />
  );
}
export function AnnotationCanvas({
  tool = "circle",
  onDraw,
  mark,
  enabled = true,
}) {
  const start = useRef(null);
  const [draft, setDraft] = useState(null);
  const [last, setLast] = useState(null);
  const current = draft || (mark === undefined ? last : mark);
  function shape(point) {
    return {
      tool,
      x1: start.current.x,
      y1: start.current.y,
      x2: point.x,
      y2: point.y,
    };
  }
  function finish(e) {
    if (!start.current) return;
    let m = shape(location(e, e.currentTarget.getBoundingClientRect()));
    if (Math.hypot(m.x2 - m.x1, m.y2 - m.y1) < 0.02) {
      m = {
        ...m,
        x1: Math.max(0, m.x1 - 0.045),
        y1: Math.max(0, m.y1 - 0.055),
        x2: Math.min(1, m.x2 + 0.045),
        y2: Math.min(1, m.y2 + 0.055),
      };
    }
    start.current = null;
    setDraft(null);
    setLast(m);
    onDraw?.(m);
  }
  return (
    <svg
      className={"gp-annotation " + (enabled ? "drawing" : "")}
      viewBox="0 0 1000 1000"
      preserveAspectRatio="none"
      aria-label={labels.drawingLabel}
      onPointerDown={(e) => {
        if (!enabled || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = location(e, e.currentTarget.getBoundingClientRect());
        setDraft(shape(start.current));
      }}
      onPointerMove={(e) => {
        if (start.current)
          setDraft(shape(location(e, e.currentTarget.getBoundingClientRect())));
      }}
      onPointerUp={finish}
      onPointerCancel={() => {
        start.current = null;
        setDraft(null);
      }}
    >
      {current && <Mark mark={current} />}
    </svg>
  );
}
