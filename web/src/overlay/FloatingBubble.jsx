import React, { useEffect, useRef, useState } from "react";
import { GripVertical, HelpCircle, Pencil, Play, Target } from "lucide-react";
import labels from "../../content/site.json";
export function FloatingBubble({ onResume, onAnnotate, onHelp }) {
  const ref = useRef(null),
    drag = useRef(null);
  const [offset, setOffset] = useState(null),
    [open, setOpen] = useState(false);
  function move(x, y) {
    const node = ref.current,
      p = node.offsetParent;
    setOffset({
      left: Math.max(0, Math.min(x, p.clientWidth - node.offsetWidth)),
      top: Math.max(0, Math.min(y, p.clientHeight - node.offsetHeight)),
    });
  }
  useEffect(() => {
    const node = ref.current;
    const obs = new ResizeObserver(() => {
      if (node.style.left) move(node.offsetLeft, node.offsetTop);
    });
    obs.observe(node);
    obs.observe(node.offsetParent);
    return () => obs.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className="gp-bubble"
      style={offset || { right: 12, bottom: 12 }}
    >
      <button
        className="gp-grip"
        aria-label={labels.moveBubble}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            left: ref.current.offsetLeft,
            top: ref.current.offsetTop,
          };
        }}
        onPointerMove={(e) => {
          if (drag.current)
            move(
              drag.current.left + e.clientX - drag.current.x,
              drag.current.top + e.clientY - drag.current.y,
            );
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onKeyDown={(e) => {
          const deltas = {
            ArrowLeft: [-12, 0],
            ArrowRight: [12, 0],
            ArrowUp: [0, -12],
            ArrowDown: [0, 12],
          };
          if (deltas[e.key]) {
            e.preventDefault();
            const [x, y] = deltas[e.key];
            move(ref.current.offsetLeft + x, ref.current.offsetTop + y);
          }
        }}
      >
        <GripVertical size={17} />
      </button>
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={labels.bubble}
      >
        <Target size={18} />
      </button>
      <button onClick={onResume}>
        <Play size={14} />
        {labels.resume}
      </button>
      {open && (
        <>
          <button
            onClick={onAnnotate}
            aria-label={labels.annotate}
            title={labels.annotate}
          >
            <Pencil size={15} />
          </button>
          <button onClick={onHelp} aria-label={labels.help} title={labels.help}>
            <HelpCircle size={16} />
          </button>
        </>
      )}
    </div>
  );
}
