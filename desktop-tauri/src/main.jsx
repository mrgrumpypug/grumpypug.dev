import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { AnnotationCanvas, HighlightLayer, StepCard, FloatingBubble } from "../../web/src/overlay/index.jsx";
import "./desktop.css";

const samples = import.meta.glob("../../web/content/tutorials/*.json", { eager: true, import: "default" });
const tutorials = Object.values(samples);
const tutorial = tutorials.find(item => item.id === "flange") ?? tutorials[0];
const initial = { mode: "learn", index: 0 };
const api = window.__TAURI__;
const isCanvas = api?.webviewWindow.getCurrentWebviewWindow().label === "overlay-canvas";
const invoke = (name, args) => api ? api.core.invoke(name, args) : Promise.resolve();

function useOverlayChannel(handleMessage) {
  const receive = useRef(handleMessage);
  receive.current = handleMessage;
  const channel = useRef(null);
  useEffect(() => {
    const link = new BroadcastChannel("grumpypug-native-overlay");
    channel.current = link;
    link.onmessage = event => receive.current(event.data);
    link.postMessage({ type: "ready" });
    return () => link.close();
  }, []);
  return message => channel.current?.postMessage(message);
}

function CanvasWindow() {
  const [session, setSession] = useState(initial);
  const post = useOverlayChannel(message => {
    if (message.type === "state") setSession(message.session);
  });

  function finishCapture(mark) {
    // Restore native pass-through immediately, including when Escape cancels a mark.
    invoke("capture_annotation", { enabled: false }).finally(() => post({ type: "finish", mark }));
  }
  useEffect(() => {
    function escape(event) {
      if (event.key === "Escape" && session.mode === "annotate") finishCapture(null);
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [session.mode]);

  return <main className="native-canvas">
    {session.mode === "learn" && <HighlightLayer target={tutorial.steps[session.index].target} index={session.index} />}
    {session.mode === "annotate" && <AnnotationCanvas tool="circle" onDraw={finishCapture} />}
  </main>;
}

function HudWindow() {
  const [session, setSession] = useState(initial);
  const [issue, setIssue] = useState("");
  const post = useOverlayChannel(message => {
    if (message.type === "ready") post({ type: "state", session });
    if (message.type === "finish") setSession(s => ({ ...s, mode: "learn" }));
  });
  const show = mode => setSession(s => ({ ...s, mode }));
  useEffect(() => {
    post({ type: "state", session });
  }, [session]);
  useEffect(() => {
    invoke("compact_hud", { compact: session.mode === "bubble" }).catch(error => setIssue(String(error)));
  }, [session.mode]);
  async function annotate() {
    setIssue("");
    show("annotate");
    try {
      await invoke("capture_annotation", { enabled: true });
    } catch (error) {
      await invoke("capture_annotation", { enabled: false }).catch(() => {});
      setIssue(String(error));
      show("learn");
    }
  }
  function advance() {
    if (session.index + 1 === tutorial.steps.length) {
      setSession({ index: 0, mode: "done" });
    } else {
      setSession(s => ({ ...s, index: s.index + 1 }));
    }
  }
  return <main className="native-hud">
    <header>
      <button title="Drag to move the guide" aria-label="Move the guide" onPointerDown={event => {
        if (event.button === 0) invoke("drag_hud");
      }}>grumpypug</button>
      <button onClick={() => invoke("quit_overlay")}>Close</button>
    </header>
    {session.mode === "learn" && <>
      <StepCard step={tutorial.steps[session.index]} index={session.index} total={tutorial.steps.length}
        onHide={() => show("bubble")} />
      <div className="native-actions">
        <button onClick={advance}>{session.index + 1 === tutorial.steps.length ? "Finish" : "Next step"}</button>
        <button onClick={annotate}>Annotate</button>
      </div>
    </>}
    {session.mode === "bubble" && <div className="native-bubble">
      <FloatingBubble onResume={() => show("learn")} onAnnotate={annotate} onHelp={() => show("help")} />
    </div>}
    {session.mode === "help" && <section><h2>Desktop guide</h2>
      <p>Drag the wordmark to move the guide. Click Next step after acting in the host app. Annotate captures one mark. Escape cancels it.</p>
      <button onClick={() => show("learn")}>Resume</button>
    </section>}
    {session.mode === "annotate" && <section><h2>Draw a circle</h2>
      <p>Drag on the desktop. Release to return to the sample guide, or press Escape to cancel.</p>
      <button onClick={async () => { await invoke("capture_annotation", { enabled: false }); show("learn"); }}>Cancel</button>
    </section>}
    {session.mode === "done" && <section><h2>Tutorial complete</h2>
      <button onClick={() => show("learn")}>Replay tutorial</button>
    </section>}
    {issue && <p role="alert">{issue}</p>}
  </main>;
}

createRoot(document.getElementById("root")).render(
  tutorial ? (isCanvas ? <CanvasWindow /> : <HudWindow />) : <p>Add a sample in web/content/tutorials.</p>
);
