import { useEffect, useRef, useState } from "react";
import { PROFILE } from "../data/profile";
import { ArrowRoll, RollText } from "../components/Primitives";
import AnimatedLetters from "../components/AnimatedLetters";
import Footer from "../components/Footer";
import "../styles/contact.scss";

const SUBJECTS = [
  "AI / Full-Stack Role",
  "FLOW Collaboration",
  "Creative 3D Web",
  "General Hello",
];

export default function ContactPage({ onToast }) {
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [senderName, setSenderName] = useState("");
  const [channel, setChannel] = useState("");
  const [message, setMessage] = useState("");
  const [signatureUrl, setSignatureUrl] = useState("");
  const [padOpen, setPadOpen] = useState(false);

  const dialogRef = useRef(null);
  const padCanvasRef = useRef(null);
  const drawingRef = useRef(false);
  const hasStrokeRef = useRef(false);

  const ticketSerial = "KV-2026-041";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (padOpen && !dialog.open) {
      dialog.showModal();
      const canvas = padCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        canvas.width = canvas.clientWidth * 2;
        canvas.height = canvas.clientHeight * 2;
        ctx.scale(2, 2);
        ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
        hasStrokeRef.current = false;
      }
    } else if (!padOpen && dialog.open) {
      dialog.close();
    }
  }, [padOpen]);

  const getPadPoint = (e) => {
    const canvas = padCanvasRef.current;
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPadDown = (e) => {
    const canvas = padCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const cs = getComputedStyle(document.documentElement);
    ctx.strokeStyle = cs.getPropertyValue("--ink").trim() || "#f7f7f7";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const pt = getPadPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    drawingRef.current = true;
    hasStrokeRef.current = true;
  };

  const onPadMove = (e) => {
    if (!drawingRef.current) return;
    const canvas = padCanvasRef.current;
    const ctx = canvas.getContext("2d");
    const pt = getPadPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const onPadUp = () => {
    drawingRef.current = false;
  };

  const clearPad = () => {
    const canvas = padCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    hasStrokeRef.current = false;
  };

  const saveSignature = () => {
    const canvas = padCanvasRef.current;
    if (canvas && hasStrokeRef.current) {
      setSignatureUrl(canvas.toDataURL("image/png"));
      onToast?.("Signature stamped onto letter", "Ready to copy or save ticket");
    }
    setPadOpen(false);
  };

  const buildSummaryText = () =>
    [
      `INTAKE TICKET :: ${ticketSerial}`,
      `TO            :: ${PROFILE.fullName}`,
      `RE            :: ${subject}`,
      `FROM          :: ${senderName || "Unspecified"}`,
      `VIA           :: ${channel || "LinkedIn / GitHub"}`,
      `SIGNED        :: ${signatureUrl ? "Yes (Canvas Ink Seal)" : "Unsigned"}`,
      "",
      message || "(No message body entered)",
    ].join("\n");

  const handleCopyBrief = async () => {
    const text = buildSummaryText();
    try {
      await navigator.clipboard.writeText(text);
      onToast?.("Copied brief to clipboard", "Share via LinkedIn DM or GitHub");
    } catch {
      onToast?.("Ticket formatted locally", "Use Save Ticket to export a copy");
    }
  };

  const handleDownloadTicket = () => {
    const blob = new Blob([buildSummaryText()], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kishore-varma-intake-${ticketSerial.toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    onToast?.("Downloaded intake receipt", `${ticketSerial}.txt saved`);
  };

  return (
    <>
      <section className="contact container" aria-labelledby="contact-heading">
        <div className="contact__stage">
          <form className="letter" onSubmit={(e) => e.preventDefault()}>
            <header className="letter__head">
              <div className="letter__seal" aria-hidden="true">
                <span>K</span>
                <span>V</span>
              </div>
              <div className="letter__fromline">
                <h1 id="contact-heading">
                  <AnimatedLetters text={PROFILE.fullName} mode="tactile" strength={2.4} />
                </h1>
                <p className="text-mono-label">
                  AI Engineer &amp; 3D Web Developer · {PROFILE.location}
                </p>
              </div>
            </header>

            <p className="letter__date">DEC 2026 · INTAKE SHEET</p>
            <p className="letter__salutation">Dear Kishore,</p>

            <div className="letter__row">
              <span className="letter__label text-mono-label">RE ::</span>
              <div className="letter__radios" role="group" aria-label="Subject category">
                {SUBJECTS.map((s) => {
                  const selected = subject === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      className="letter__check"
                      aria-pressed={selected}
                      onClick={() => setSubject(s)}
                    >
                      [{selected ? "X" : " "}] {s}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="letter__row">
              <label htmlFor="contact-from" className="letter__label text-mono-label">FROM ::</label>
              <input
                id="contact-from"
                type="text"
                className="letter__input text-body-sm"
                placeholder="Your name, studio, or engineering team"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
              />
            </div>

            <div className="letter__row">
              <label htmlFor="contact-via" className="letter__label text-mono-label">VIA ::</label>
              <input
                id="contact-via"
                type="text"
                className="letter__input text-body-sm"
                placeholder="LinkedIn handle, GitHub username, or callback note"
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
              />
            </div>

            <div className="letter__body-wrap">
              <label htmlFor="contact-msg" className="u-sr-only">
                Brief or message
              </label>
              <textarea
                id="contact-msg"
                className="letter__textarea text-body-sm"
                placeholder="What are we building together?"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <div className="letter__sig-row">
              <div>
                <p className="text-body-sm" style={{ margin: "0 0 var(--s-8)" }}>Sincerely,</p>
                <button
                  type="button"
                  className="letter__sig-preview text-mono-label"
                  onClick={() => setPadOpen(true)}
                >
                  {signatureUrl ? (
                    <img src={signatureUrl} alt="Your drawn signature" className="letter__sig-img" />
                  ) : (
                    <span>Click to sign on canvas →</span>
                  )}
                </button>
              </div>

              <span className="chip text-mono-label">LOCAL RECEIPT · NO SERVER STORAGE</span>
            </div>

            <div className="letter__actions">
              <button type="button" className="btn btn--solid text-body-sm" onClick={handleCopyBrief}>
                <RollText text="Copy formatted brief" />
                <ArrowRoll direction="right" />
              </button>
              <button type="button" className="stamp__btn text-mono-label" onClick={handleDownloadTicket}>
                Save ticket (.txt)
              </button>
            </div>

            <div className="letter__channels">
              <a
                href={PROFILE.links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="btn text-body-sm"
                data-cursor="LINKEDIN"
              >
                <RollText text="Message on LinkedIn" />
                <ArrowRoll direction="up-right" />
              </a>
              <a
                href={PROFILE.links.github}
                target="_blank"
                rel="noopener noreferrer"
                className="btn text-body-sm"
                data-cursor="GITHUB"
              >
                <RollText text="GitHub @NKishoreVarma" />
                <ArrowRoll direction="up-right" />
              </a>
            </div>
          </form>

          {/* Paperclip-pinned live Job Ticket Stub */}
          <aside className="stub" aria-label="Live intake ticket summary">
            <svg className="stub__clip" viewBox="0 0 24 48" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M8 14V34a6 6 0 0 0 12 0V10a8 8 0 0 0-16 0v26" strokeLinecap="round" />
            </svg>

            <div className="stub__head">
              <div><strong>KISHORE VARMA:: PRESS</strong></div>
              <div className="u-muted">INTAKE · COUNTER 01</div>
            </div>

            <dl className="stub__dl text-mono-label">
              <div className="stub__row">
                <dt>JOB</dt>
                <dd>{ticketSerial}</dd>
              </div>
              <div className="stub__row">
                <dt>TRACK</dt>
                <dd>{subject}</dd>
              </div>
              <div className="stub__row">
                <dt>FROM</dt>
                <dd>{senderName || "—"}</dd>
              </div>
              <div className="stub__row">
                <dt>STATUS</dt>
                <dd>{signatureUrl ? "SIGNED" : "BEING WRITTEN"}</dd>
              </div>
            </dl>

            <div className="stub__barcode" aria-hidden="true">
              <svg viewBox="0 0 240 34" width="100%" height="34">
                {Array.from({ length: 34 }, (_, i) => {
                  const w = ((i * 5 + 1) % 3) + 1.5;
                  return (
                    <rect
                      key={i}
                      x={6 + i * 6.8}
                      y="2"
                      width={w}
                      height="26"
                      fill="currentColor"
                      opacity="0.78"
                    />
                  );
                })}
              </svg>
              <span className="text-mono-label u-muted" style={{ fontSize: "0.6rem" }}>
                KEEP THIS HALF
              </span>
            </div>
          </aside>
        </div>
      </section>

      <dialog
        ref={dialogRef}
        className="slip"
        onClose={() => setPadOpen(false)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setPadOpen(false);
        }}
      >
        <div className="slip__head">
          <span className="text-mono-label">SIGN INTAKE BRIEF</span>
          <button type="button" className="closebox closebox--sm" onClick={() => setPadOpen(false)} aria-label="Close signature pad">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <canvas
          ref={padCanvasRef}
          className="slip__pad"
          onPointerDown={onPadDown}
          onPointerMove={onPadMove}
          onPointerUp={onPadUp}
          onPointerLeave={onPadUp}
        />

        <div className="slip__foot">
          <button type="button" className="stamp__btn text-mono-label" onClick={clearPad}>
            Clear
          </button>
          <button type="button" className="btn btn--solid text-body-sm" onClick={saveSignature}>
            <RollText text="Apply signature" />
          </button>
        </div>
      </dialog>

      <Footer />
    </>
  );
}
