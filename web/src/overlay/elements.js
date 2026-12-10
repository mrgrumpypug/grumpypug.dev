// Optional DOM entry point for hosts using plain JavaScript or another UI framework.
// Configure elements via .options. Interaction events bubble across the host boundary.
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import {
  AnnotationCanvas,
  HighlightLayer,
  StepCard,
  FloatingBubble,
} from "./index.jsx";

const surfaces = [
  ["gp-annotation-canvas", AnnotationCanvas, { onDraw: "mark-drawn" }],
  ["gp-highlight-layer", HighlightLayer, { onAdvance: "target-selected" }],
  ["gp-step-card", StepCard, { onHide: "hide-guide" }],
  [
    "gp-floating-bubble",
    FloatingBubble,
    { onResume: "resume-guide", onAnnotate: "annotate", onHelp: "show-help" },
  ],
];
export function registerOverlayElements(registry = window.customElements) {
  for (const [name, Component, events] of surfaces) {
    if (registry.get(name)) continue;
    registry.define(
      name,
      class extends HTMLElement {
        #root;
        #options = {};
        connectedCallback() {
          if (Object.prototype.hasOwnProperty.call(this, "options")) {
            const value = this.options;
            delete this.options;
            this.options = value;
          }
          this.#root = createRoot(this);
          this.render();
        }
        disconnectedCallback() {
          this.#root?.unmount();
          this.#root = null;
        }
        set options(value) {
          this.#options = value || {};
          this.render();
        }
        get options() {
          return this.#options;
        }
        render() {
          if (!this.#root) return;
          if (Component === StepCard && !this.#options.step) {
            this.#root.render(null);
            return;
          }
          const actions = Object.fromEntries(
            Object.entries(events).map(([prop, event]) => [
              prop,
              (detail) =>
                this.dispatchEvent(
                  new CustomEvent(event, {
                    detail,
                    bubbles: true,
                    composed: true,
                  }),
                ),
            ]),
          );
          this.#root.render(
            createElement(Component, { ...actions, ...this.#options }),
          );
        }
      },
    );
  }
}
