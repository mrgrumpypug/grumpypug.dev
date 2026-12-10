"use client";
import { useEffect, useRef, useState } from "react";

export default function AntennaStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const stage = canvas.parentElement!;
    const mouse = { active: false, x: -1000, y: -1000 };
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = canvas.getBoundingClientRect();
      Object.assign(mouse, {active: true, x: event.clientX - rect.left, y: event.clientY - rect.top});
    };
    const leave = () => { mouse.active = false; };
    let frame = 0;
    let width = 1, height = 1;
    let currentMouseX = -1000;
    let currentMouseY = -1000;
    let mouseStrength = 0;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');

    const paint = (time: number) => {
      if (mouse.active) {
        currentMouseX += (mouse.x - currentMouseX) * 0.16;
        currentMouseY += (mouse.y - currentMouseY) * 0.16;
        mouseStrength += (1 - mouseStrength) * 0.12;
      } else {
        mouseStrength += (0 - mouseStrength) * 0.06;
      }

      ctx.fillStyle = motion.matches ? '#050508' : 'rgba(5, 5, 8, 0.26)';
      ctx.fillRect(0, 0, width, height);

      if (mouseStrength > 0.01) {
        const spotGrad = ctx.createRadialGradient(
          currentMouseX, currentMouseY, 0,
          currentMouseX, currentMouseY, 210
        );
        spotGrad.addColorStop(0, `rgba(59, 130, 246, ${0.14 * mouseStrength})`);
        spotGrad.addColorStop(0.45, `rgba(139, 92, 246, ${0.06 * mouseStrength})`);
        spotGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = spotGrad;
        ctx.fillRect(0, 0, width, height);
      }

      const spacing = Math.max(16, Math.sqrt((width * height) / 3000));
      const t = motion.matches ? 0 : time * 0.001;
      const spotRadius = 210;

      const orbitX = width * 0.5 + Math.sin(t * 0.6) * (width * 0.25);
      const orbitY = height * 0.5 + Math.cos(t * 0.5) * (height * 0.25);

      for (let y = spacing; y < height; y += spacing) {
        for (let x = spacing; x < width; x += spacing) {
          // Multi-harmonic wave superposition for organic variance
          const w1 = Math.sin((x * 0.7 + y * 0.4) * 0.016 + t * 1.5);
          const w2 = Math.cos((x * 0.4 - y * 0.8) * 0.019 - t * 1.1);
          const distOrbit = Math.hypot(x - orbitX, y - orbitY);
          const w3 = Math.sin(distOrbit * 0.018 - t * 2.0);
          const globalBreathe = 0.5 + 0.5 * Math.sin(t * 0.75 + (x * 0.004 - y * 0.003));
          const noise = Math.sin(x * 12.9898 + y * 78.233) * 0.5 + 0.5;

          const wave = (w1 * 0.42 + w2 * 0.36 + w3 * 0.32) * (0.65 + 0.35 * globalBreathe);
          const waveFactor = (wave + 1) * 0.5;

          // Interactive spotlight calculation
          let spotlight = 0;
          if (mouseStrength > 0.01) {
            const dMouse = Math.hypot(x - currentMouseX, y - currentMouseY);
            if (dMouse < spotRadius) {
              const norm = 1 - dMouse / spotRadius;
              spotlight = norm * norm * mouseStrength;
            }
          }

          // Dynamic cube sizing with peaks and delicate troughs
          const sizeCurve = Math.pow(waveFactor, 1.5);
          const baseSize = spacing * (0.08 + sizeCurve * 0.55 + noise * 0.08);
          const size = Math.min(spacing * 0.92, baseSize + spotlight * spacing * 0.32);

          // Color palette with spotlight shift
          const baseHue = 225 + wave * 38 + Math.sin(t * 0.5) * 15;
          const hue = baseHue * (1 - spotlight) + 200 * spotlight;
          const sat = 70 + waveFactor * 25 + spotlight * 15;
          const light = 50 + waveFactor * 25 + spotlight * 25;
          const alpha = 0.12 + waveFactor * 0.38 + spotlight * 0.45 + noise * 0.05;

          ctx.fillStyle = `hsla(${hue.toFixed(1)}, ${sat.toFixed(1)}%, ${light.toFixed(1)}%, ${alpha.toFixed(2)})`;

          if (size > 5) {
            const r = Math.min(2.5, size * 0.22);
            ctx.beginPath();
            if (ctx.roundRect) {
              ctx.roundRect(x - size / 2, y - size / 2, size, size, r);
            } else {
              ctx.rect(x - size / 2, y - size / 2, size, size);
            }
            ctx.fill();
          } else {
            ctx.fillRect(x - size / 2, y - size / 2, size, size);
          }

          // Spotlight core highlight
          if (spotlight > 0.35) {
            ctx.fillStyle = `rgba(255, 255, 255, ${(spotlight * 0.45).toFixed(2)})`;
            const coreSize = Math.max(1.5, size * 0.26);
            ctx.fillRect(x - coreSize / 2, y - coreSize / 2, coreSize, coreSize);
          }
        }
      }

      if (!motion.matches && !paused) frame = requestAnimationFrame(paint);
    };

    let visible = false;
    const refresh = () => {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden) return;
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(performance.now());
    };
    const region = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refresh(); });
    const size = new ResizeObserver(refresh);
    region.observe(stage);
    size.observe(canvas);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", refresh);
    motion.addEventListener("change", refresh);
    return () => {
      cancelAnimationFrame(frame);
      region.disconnect(); size.disconnect();
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", refresh);
      motion.removeEventListener("change", refresh);
    };
  }, [paused]);

  return <figure className="antenna-stage" aria-label="Genie3D trihedral antenna design study">
    <div className="field">
      <canvas ref={canvasRef} aria-hidden="true"/>
      <div className="orbit" aria-hidden="true"/><div className="orbit orbit-small" aria-hidden="true"/>
      <i className="register nw" aria-hidden="true"/><i className="register ne" aria-hidden="true"/>
      <i className="register sw" aria-hidden="true"/><i className="register se" aria-hidden="true"/>
      <div className="antenna-object"><img src="/assets/antenna.webp" width="900" height="900" alt="Three polished blue and violet facets set inside a silver triangular frame."/></div>
    </div>
    <figcaption className="stage-caption"><span><span className="axis" aria-hidden="true">⌖</span> Trihedral antenna</span>
      <button className="motion" onClick={() => setPaused(!paused)} aria-label={paused ? "Play wave animation" : "Pause wave animation"} aria-pressed={paused}>
        <span aria-hidden="true">{paused ? "▷" : "Ⅱ"}</span> {paused ? "Play motion" : "Pause motion"}
      </button>
    </figcaption>
  </figure>;
}
