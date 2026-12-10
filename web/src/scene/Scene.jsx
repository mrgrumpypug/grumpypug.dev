import React from "react";
import t from "../../content/site.json";
import coupling from "./flange-coupling.webp";
import "./scene.css";

// A perspective construction grid projected through the coupling's ground origin.
function gridLine(vanishingX, index) {
  const atCenter = 940 * Math.exp(index * 0.027);
  const slope = atCenter / (500 - vanishingX);
  const y = (x) => -600 + (x - vanishingX) * slope;
  return `M0,${y(0).toFixed(2)} L1000,${y(1000).toFixed(2)}`;
}

const grid = { minor: [], major: [], axes: [] };
for (const vanishingX of [-2290, 1960]) {
  for (let index = -50; index <= 45; index++) {
    const group =
      index === 0 ? grid.axes : index % 5 === 0 ? grid.major : grid.minor;
    group.push(gridLine(vanishingX, index));
  }
}

export default function Scene({ stage = 0 }) {
  return (
    <div
      className="coupling-scene"
      data-stage={stage}
      role="img"
      aria-label={t.sceneLabel}
    >
      <svg
        className="construction-grid"
        viewBox="0 0 1000 570"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path className="grid-minor" d={grid.minor.join(" ")} />
        <path className="grid-major" d={grid.major.join(" ")} />
        <path className="grid-datum" d={grid.axes[0]} />
        <path className="grid-cross" d={grid.axes[1]} />
      </svg>
      <div className="coupling-object">
        <div className="coupling-shadow" />
        <img src={coupling} alt="" draggable="false" width="934" height="654" />
      </div>
    </div>
  );
}
