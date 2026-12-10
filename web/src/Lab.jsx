import React, { useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { BookOpen, Play, X } from "lucide-react";
import Workbench from "./Workbench";
import { samples, Thumb } from "./shared";
import t from "../content/site.json";
import "./lab.css";

function Lab() {
  const [selection, setSelection] = useState(null);
  const dialog = useRef(null);
  const jump = (id) =>
    document.getElementById(id)?.scrollIntoView({ block: "start" });
  function play(item) {
    setSelection({ item });
    requestAnimationFrame(() => jump("sandbox"));
  }
  return (
    <>
      <Workbench
        selection={selection}
        onHelp={() => dialog.current?.showModal()}
        onTutorials={() => jump("tutorials")}
      />
      <section id="tutorials" className="tutorials">
        <div className="section-head">
          <div className="section-title">
            <BookOpen strokeWidth={1.6} size={22} />
            <h2>{t.library}</h2>
          </div>
          <span className="library-intro">{t.libraryIntro}</span>
        </div>
        <div className="library-list">
          {samples.map((item) => (
            <button
              key={item.id}
              className="tutorial-row"
              onClick={() => play(item)}
              aria-label={t.openTutorial + " · " + item.title}
            >
              <Thumb id={item.id} />
              <span className="tutorial-text">
                <strong>{item.title}</strong>
                <span>{item.description}</span>
              </span>
              <span className="row-app">{item.app}</span>
              <span className="step-count">
                {String(item.steps.length).padStart(2, "0")} {t.steps}
              </span>
              <span className="row-play">
                <Play size={14} />
              </span>
            </button>
          ))}
        </div>
      </section>
      <dialog
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="dialog-head">
          <h2>{t.helpTitle}</h2>
          <button
            className="plain-btn"
            aria-label={t.close}
            onClick={() => dialog.current.close()}
          >
            <X size={18} />
          </button>
        </div>
        <p>{t.helpBody}</p>
        <h3>{t.viewTitle}</h3>
        <p>{t.panKeys}</p>
        <button className="primary" onClick={() => dialog.current.close()}>
          {t.close}
        </button>
      </dialog>
    </>
  );
}
export function mountLab(node) {
  createRoot(node).render(<Lab />);
}
