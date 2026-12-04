import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { PROFILE } from "../data/profile";
import { ArrowRoll } from "./Primitives";

export default function NotifDrawer({ open, onClose, readIds, onMarkAllRead, onMarkRead }) {
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => closeRef.current?.focus());
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <>
      <div
        className={`overlay ${open ? "is-open" : ""}`}
        aria-hidden={!open}
        onClick={onClose}
      />
      <div
        className={`notif ${open ? "is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="What's new"
        aria-hidden={!open}
      >
        <div className="notif__panel" onClick={(e) => e.stopPropagation()}>
          <div className="notif__head">
            <h2 className="notif__title text-mono-label">What&apos;s new</h2>
            <button type="button" className="notif__clear text-mono-label" onClick={onMarkAllRead}>
              Mark all read
            </button>
            <button
              ref={closeRef}
              type="button"
              className="closebox closebox--sm"
              onClick={onClose}
              aria-label="Close notifications"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="notif__body">
            <div className="notif__list">
              {PROFILE.changelog.map((entry) => {
                const entryId = entry.title;
                const unread = !readIds.includes(entryId);
                return (
                  <Link
                    key={entryId}
                    to={entry.href}
                    className="notif__item"
                    data-unread={unread ? "true" : "false"}
                    onClick={() => {
                      onMarkRead(entryId);
                      onClose();
                    }}
                  >
                    <span className="notif__dot" aria-hidden="true" />
                    <div className="notif__main">
                      <div className="notif__meta">
                        <span className="chip text-mono-label">{entry.tag}</span>
                        <span className="notif__time text-mono-label">{entry.date}</span>
                      </div>
                      <p className="notif__label text-body-sm">{entry.title}</p>
                      <p className="notif__summary">{entry.summary}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="notif__footer">
            <Link to="/changelog" className="notif__all text-mono-label" onClick={onClose}>
              Full changelog <ArrowRoll direction="right" />
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
