"use client";
import { useEffect, useRef, useState } from "react";
import { questions } from "./fields";

export default function PreviewAccess() {
  const details = useRef<HTMLDetailsElement>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");
  useEffect(() => {
    const open = () => {
      if (!details.current) return;
      details.current.open = true;
      details.current.querySelector("summary")?.focus({ preventScroll: true });
    };
    const hash = () => { if (location.hash === "#preview") open(); };
    const click = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('a[href="#preview"]')) open();
    };
    hash();
    document.addEventListener("click", click);
    window.addEventListener("hashchange", hash);
    return () => { document.removeEventListener("click", click); window.removeEventListener("hashchange", hash); };
  }, []);
  return <section id="preview" className="preview section-pad">
    <div className="preview-heading">
      <div className="kicker"><i/> Preview access</div>
      <h2>Get your hands<br/>on Genie3D.</h2>
      <p>Tell us what you’d like to make. We’ll use your request to prioritise invitations to the Preview.</p>
    </div>
    <details ref={details} className="access-details">
      <summary className="pill solid">Request Preview access <span className="expand" aria-hidden="true"/></summary>
      {status === "sent" ? <div className="success" role="status"><h3>Request received.</h3><p>Thank you for sharing your plans. We’ll use your email to contact you about Preview access.</p></div> :
        <form method="post" action="/api/preview" onSubmit={async event => {
          event.preventDefault();
          if (status === "saving") return;
          const values = Object.fromEntries(new FormData(event.currentTarget));
          setStatus("saving"); setMessage("");
          try {
            const response = await fetch("/api/preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
            const result = await response.json() as { message?: string };
            if (!response.ok) throw new Error(result.message || "Please try again.");
            setStatus("sent");
          } catch (error) {
            setStatus("error");
            setMessage(error instanceof Error && error.message !== "Failed to fetch" ? error.message : "Couldn’t reach Genie3D. Check your connection and try again.");
          }
        }}>
          <div className="form-grid">
            <label>Your name<input name="name" autoComplete="name" required maxLength={120}/></label>
            <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254}/></label>
            {questions.map(q => <label key={q.key}>{q.label}<select required name={q.key} defaultValue=""><option value="" disabled>Select an option</option>{q.options.map(o => <option key={o}>{o}</option>)}</select></label>)}
          </div>
          <label>Anything else? <span className="optional">(optional)</span><textarea name="notes" rows={3} maxLength={1500}/></label>
          <p className="privacy">We’ll use these details to review your request and contact you about the Preview.</p>
          {status === "error" && <p role="alert">{message}</p>}
          <button className="pill solid" disabled={status === "saving"}>{status === "saving" ? "Sending…" : "Submit request"}</button>
        </form>}
    </details>
  </section>;
}
