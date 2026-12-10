import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Box,
  Check,
  CheckCheck,
  Circle,
  EyeOff,
  Focus,
  Hand,
  MousePointer2,
  Pencil,
  Play,
  Plus,
  Minus,
  RotateCcw,
  ScanLine,
  SquareDashedMousePointer,
  Terminal,
} from "lucide-react";
import t from "../content/site.json";
import Scene from "./scene/Scene";
import {
  AnnotationCanvas,
  HighlightLayer,
  StepCard,
  FloatingBubble,
} from "./overlay";
import { samples, Shortcut } from "./shared";

function Axes() {
  return (
    <svg
      className="axes"
      width="58"
      height="62"
      viewBox="0 0 58 62"
      aria-label={t.axes}
      role="img"
    >
      <g fill="none" strokeWidth="1.5">
        <path d="M27 33V10" stroke="var(--paper)" />
        <path d="M27 33L47 42" stroke="var(--axis-accent)" />
        <path d="M27 33L9 44" stroke="var(--paper)" />
      </g>
      <g fontFamily="monospace" fontSize="9" textAnchor="middle">
        <circle cx="27" cy="10" r="6" fill="var(--paper)" />
        <text x="27" y="13">
          Z
        </text>
        <circle cx="47" cy="42" r="6" fill="var(--axis-accent)" />
        <text x="47" y="45">
          X
        </text>
        <circle cx="9" cy="44" r="6" fill="var(--line)" />
        <text x="9" y="47">
          Y
        </text>
      </g>
      <circle cx="27" cy="33" r="2" fill="var(--paper)" />
    </svg>
  );
}
function RailButton({ icon: Icon, label, active, onClick, disabled }) {
  return (
    <button
      type="button"
      className={active ? "active" : ""}
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
    >
      <Icon size={16} />
    </button>
  );
}
// Tutorials use normalized targets in a reference 16:9 viewport. Keep their attachment
// to the same part of the model when the responsive scene changes its art scale.
function responsiveTarget(target, view) {
  if (!view.width || !view.height) return target;
  const ratio = view.width / view.height;
  const scale =
    Math.min(
      view.width <= 500 ? 0.74 : 0.54,
      (view.width <= 500 ? 1.01 : 1.06) / ratio,
    ) / 0.54;
  const vertical = (scale * ratio) / (16 / 9);
  return {
    x: 0.5 + (target.x - 0.5) * scale,
    y: 0.52 + (target.y - 0.52) * vertical,
    w: target.w * scale,
    h: target.h * vertical,
  };
}
function ground(prompt, mark, size) {
  const words = prompt.toLowerCase();
  const tokens = words.match(/[a-z0-9]+/g) || [];
  const ignore = new Set([
    "how",
    "the",
    "can",
    "and",
    "with",
    "what",
    "this",
    "that",
    "for",
    "from",
  ]);
  const keywords = tokens.filter((v) => v.length > 2 && !ignore.has(v));
  function score(sample) {
    const title = sample.title.toLowerCase();
    const body = [
      sample.description,
      ...sample.steps.map((s) => s.title + " " + s.why),
    ]
      .join(" ")
      .toLowerCase();
    return keywords.reduce(
      (sum, key) =>
        sum + (title.includes(key) ? 3 : 0) + (body.includes(key) ? 1 : 0),
      0,
    );
  }
  const x = mark.tool === "arrow" ? mark.x2 : (mark.x1 + mark.x2) / 2,
    y = mark.tool === "arrow" ? mark.y2 : (mark.y1 + mark.y2) / 2;
  const dist = (s) => {
    const p = responsiveTarget(s.steps[0].target, size);
    return (x - p.x) ** 2 + (((y - p.y) * size.height) / size.width) ** 2;
  };
  return [...samples].sort(
    (a, b) => score(b) - score(a) || dist(a) - dist(b),
  )[0];
}
export default function Workbench({ selection, onHelp, onTutorials }) {
  const [mode, setMode] = useState("idle"),
    [hidden, setHidden] = useState(false),
    [mark, setMark] = useState(null),
    [tool, setTool] = useState("circle"),
    [prompt, setPrompt] = useState(""),
    [lesson, setLesson] = useState(samples[0]),
    [index, setIndex] = useState(0);
  const [viewTool, setViewTool] = useState("select"),
    [zoom, setZoom] = useState(1),
    [pan, setPan] = useState({ x: 0, y: 0 }),
    [size, setSize] = useState({ width: 800, height: 450 });
  const viewport = useRef(null),
    drag = useRef(null),
    shortcutAction = useRef(null),
    promptField = useRef(null);
  const status = hidden ? "hidden" : mode;
  function fit() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setViewTool("select");
  }
  function annotate() {
    fit();
    setHidden(false);
    setMode("draw");
    setMark(null);
    setPrompt("");
  }
  function start(item) {
    fit();
    setLesson(item);
    setIndex(0);
    setMode("learn");
    setHidden(false);
  }
  function reset() {
    fit();
    setMode("idle");
    setHidden(false);
    setIndex(0);
    setMark(null);
    setPrompt("");
    setTool("circle");
  }
  function advance() {
    if (index + 1 === lesson.steps.length) setMode("done");
    else setIndex((i) => i + 1);
  }
  shortcutAction.current = annotate;
  useEffect(() => {
    function key(e) {
      if (
        viewport.current?.getClientRects().length &&
        e.ctrlKey &&
        e.shiftKey &&
        e.code === "KeyA" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        shortcutAction.current();
        viewport.current
          ?.closest("#sandbox")
          ?.scrollIntoView({ block: "start" });
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (selection) {
      setPrompt("");
      setMark(null);
      start(selection.item);
    }
  }, [selection]);
  useEffect(() => {
    const obs = new ResizeObserver(([entry]) =>
      setSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    );
    obs.observe(viewport.current);
    return () => obs.disconnect();
  }, []);
  const locked = mode === "learn" || mode === "draw";
  function draw(m) {
    setMark(m);
  }
  return (
    <section id="sandbox" className="workbench" aria-label={t.title}>
      <div className="benchbar flex items-center justify-between">
        <div className="bench-title">
          <Box size={18} />
          <strong>{t.viewport}</strong>
          <span className="file">
            <span>/</span>
            {t.filename}
          </span>
        </div>
        <button className="plain-btn reset" onClick={reset}>
          <RotateCcw size={15} />
          <span>{t.reset}</span>
        </button>
      </div>
      <div className={"bench-body " + (hidden ? "is-hidden" : "")}>
        <div
          className={"viewport " + (viewTool === "pan" ? "pan" : "")}
          ref={viewport}
          onPointerDown={(e) => {
            if (
              viewTool === "pan" &&
              !locked &&
              e.target === viewport.current
            ) {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
            }
          }}
          onPointerMove={(e) => {
            if (drag.current)
              setPan({
                x: e.clientX - drag.current.x,
                y: e.clientY - drag.current.y,
              });
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
        >
          <div
            className="scene-wrap"
            style={{
              transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`,
            }}
          >
            <Scene stage={mode === "learn" ? index + 1 : 0} />
          </div>
          <div className="scene-meta">
            <span>{t.perspective}</span>
            <small>
              {t.viewportCaption} <b>/</b> {t.model}
            </small>
          </div>
          <Axes />
          {!locked && (
            <div className="toolrail" role="toolbar" aria-label={t.viewTitle}>
              <RailButton
                icon={MousePointer2}
                active={viewTool === "select"}
                label={t.select}
                onClick={() => setViewTool("select")}
              />
              <RailButton
                icon={Hand}
                active={viewTool === "pan"}
                label={t.pan}
                onClick={() => setViewTool("pan")}
              />
              <i />
              <RailButton
                icon={Plus}
                disabled={zoom >= 1.8}
                label={t.zoomIn}
                onClick={() => setZoom((z) => Math.min(1.8, z + 0.2))}
              />
              <RailButton
                icon={Minus}
                disabled={zoom <= 0.8}
                label={t.zoomOut}
                onClick={() => setZoom((z) => Math.max(0.8, z - 0.2))}
              />
              <RailButton icon={Focus} label={t.fit} onClick={fit} />
            </div>
          )}
          {mode === "idle" && !hidden && zoom === 1 && !pan.x && !pan.y && (
            <div className="object-tag">
              <i />
              <span>{t.model}</span>
            </div>
          )}
          {!hidden && mode === "draw" && (
            <AnnotationCanvas tool={tool} mark={mark} onDraw={draw} />
          )}
          {!hidden && mode === "learn" && (
            <HighlightLayer
              target={responsiveTarget(lesson.steps[index].target, size)}
              index={index}
              label={lesson.steps[index].title}
              onAdvance={advance}
            />
          )}
          <div className="scene-bottom">
            <Box size={13} />
            {t.object}
            <span>·</span>
            {t.viewMode}
          </div>
          {hidden && (
            <FloatingBubble
              onResume={() => setHidden(false)}
              onAnnotate={annotate}
              onHelp={onHelp}
            />
          )}
        </div>
        {!hidden && (
          <aside className="guide" aria-label={t.guide}>
            <div className="guide-head">
              <div>
                <ScanLine size={17} />
                <strong>{t.guide}</strong>
              </div>
              <button
                className="plain-btn"
                onClick={() => setHidden(true)}
                aria-label={t.hideGuide}
              >
                <EyeOff size={14} />
                {t.hide}
              </button>
            </div>
            <div className="guide-main">
              {mode === "idle" && (
                <>
                  <div className="annot-icon">
                    <SquareDashedMousePointer size={29} strokeWidth={1.4} />
                  </div>
                  <h2>{t.idleTitle}</h2>
                  <p>{t.idleBody}</p>
                  <button className="primary main-action" onClick={annotate}>
                    <Pencil size={16} />
                    {t.annotate}
                    <Shortcut compact />
                  </button>
                  <div className="workflow">
                    <h3>{t.workflow}</h3>
                    <ol>
                      {t.phases.map((p, i) => (
                        <li key={p}>
                          <span>{String(i + 1).padStart(2, "0")}</span>
                          {p}
                        </li>
                      ))}
                    </ol>
                  </div>
                </>
              )}
              {mode === "draw" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (mark && prompt.trim())
                      start(ground(prompt, mark, size));
                  }}
                >
                  <h2>{t.drawTitle}</h2>
                  <p>{t.drawBody}</p>
                  <div className="shape-buttons">
                    {[
                      ["circle", Circle, t.shapeCircle],
                      ["arrow", ArrowUpRight, t.shapeArrow],
                    ].map(([v, Icon, label]) => (
                      <button
                        type="button"
                        key={v}
                        onClick={() => setTool(v)}
                        aria-pressed={tool === v}
                      >
                        <Icon size={15} />
                        {label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="text-button center-mark"
                    onClick={() => {
                      if (mark) setMark(null);
                      else {
                        draw({ tool, x1: 0.41, y1: 0.38, x2: 0.58, y2: 0.65 });
                        promptField.current?.focus();
                      }
                    }}
                  >
                    {mark ? t.clear : t.place}
                  </button>
                  <label htmlFor="question">{t.promptLabel}</label>
                  <textarea
                    ref={promptField}
                    id="question"
                    maxLength="600"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={t.promptHint}
                    rows="2"
                    required
                  />
                  <button
                    className="primary"
                    disabled={!mark || !prompt.trim()}
                  >
                    <Play size={14} />
                    {t.start}
                  </button>
                  <button
                    type="button"
                    className="text-button cancel"
                    onClick={reset}
                  >
                    {t.cancel}
                  </button>
                </form>
              )}
              {mode === "learn" && (
                <>
                  <div className="progress-dashes">
                    {lesson.steps.map((s, i) => (
                      <i key={s.id} className={i <= index ? "active" : ""} />
                    ))}
                  </div>
                  <StepCard
                    step={lesson.steps[index]}
                    index={index}
                    total={lesson.steps.length}
                  />
                  <div className="guide-tip">
                    <MousePointer2 size={16} />
                    {t.clickTarget}
                  </div>
                  <div className="lesson-name">{lesson.title}</div>
                </>
              )}
              {mode === "done" && (
                <>
                  <div className="annot-icon">
                    <CheckCheck size={26} />
                  </div>
                  <h2>{t.doneTitle}</h2>
                  <p>{t.doneBody}</p>
                  <div className="completed-list">
                    {lesson.steps.map((s) => (
                      <div key={s.id}>
                        <Check size={14} />
                        {s.title}
                      </div>
                    ))}
                  </div>
                  <button className="primary" onClick={() => start(lesson)}>
                    <RotateCcw size={14} />
                    {t.restart}
                  </button>
                  <button className="text-button cancel" onClick={onTutorials}>
                    {t.next}
                  </button>
                </>
              )}
            </div>
          </aside>
        )}
      </div>
      <div className="statusbar">
        <div>
          <span className="status-light" />
          <span aria-live="polite">{t.status[status]}</span>
          <i />
          <span>{t.mock}</span>
        </div>
        <span className="session-state">
          <Terminal size={13} />
          {t.local}
        </span>
      </div>
    </section>
  );
}
