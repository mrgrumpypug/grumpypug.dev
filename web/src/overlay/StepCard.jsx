import React from "react";
import { EyeOff } from "lucide-react";
import labels from "../../content/site.json";
export function StepCard({ step, index = 0, total, onHide }) {
  return (
    <article className="gp-step" aria-live="polite">
      <div className="gp-step-top">
        <span className="gp-step-id">
          {labels.step} {String(index + 1).padStart(2, "0")} /{" "}
          {String(total).padStart(2, "0")}
        </span>
        {onHide && (
          <button onClick={onHide} aria-label={labels.hideGuide}>
            <EyeOff size={16} />
          </button>
        )}
      </div>
      <h3>{step.title}</h3>
      <div className="gp-step-why">{labels.why}</div>
      <p>{step.why}</p>
      <div className="gp-shortcut">
        {labels.shortcut}
        <kbd>{step.shortcut}</kbd>
      </div>
    </article>
  );
}
