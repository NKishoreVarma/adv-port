import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { PROFILE } from "../data/profile";

const ROUTES = [
  { to: "/", label: "Index" },
  { to: "/about", label: "About" },
  { to: "/lab", label: "Lab" },
  { to: "/writing", label: "Writing" },
  { to: "/studio", label: "Studio" },
  { to: "/contact", label: "Contact" },
];

export default function MobileDrawer({ open, onClose }) {
  const firstLinkRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => firstLinkRef.current?.focus());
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
        className={`drawer ${open ? "is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        aria-hidden={!open}
      >
        <div className="drawer__sheet" onClick={(e) => e.stopPropagation()}>
          <span className="drawer__handle" aria-hidden="true" />
          <nav className="drawer__nav" aria-label="Mobile routes">
            {ROUTES.map((r, i) => (
              <Link
                key={r.to}
                ref={i === 0 ? firstLinkRef : undefined}
                to={r.to}
                className="drawer__link"
                onClick={onClose}
              >
                {r.label}
              </Link>
            ))}
          </nav>

          <div className="drawer__meta">
            <div className="drawer__hud">
              <span className="drawer__chip text-mono-label">
                <span className="drawer__k">LOC:: </span>
                {PROFILE.location}
              </span>
              <span className="drawer__chip text-mono-label">
                <span className="drawer__k">STATUS:: </span>
                OPEN TO ROLES
              </span>
            </div>

            <ul className="socials">
              <li>
                <a
                  href={PROFILE.links.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="socials__link"
                  aria-label="GitHub"
                >
                  <span className="socials__roll">
                    <span className="socials__move">
                      <svg className="socials__icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 .5a12 12 0 0 0-3.79 23.4c.6.11.82-.26.82-.58v-2.02c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.21.08 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.17 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.25 2.87.12 3.17.77.84 1.24 1.91 1.24 3.22 0 4.61-2.8 5.63-5.48 5.93.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.82.58A12 12 0 0 0 12 .5Z" />
                      </svg>
                      <svg className="socials__icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 .5a12 12 0 0 0-3.79 23.4c.6.11.82-.26.82-.58v-2.02c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.21.08 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.17 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.25 2.87.12 3.17.77.84 1.24 1.91 1.24 3.22 0 4.61-2.8 5.63-5.48 5.93.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.82.58A12 12 0 0 0 12 .5Z" />
                      </svg>
                    </span>
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={PROFILE.links.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="socials__link"
                  aria-label="LinkedIn"
                >
                  <span className="socials__roll">
                    <span className="socials__move">
                      <svg className="socials__icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M4.98 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM3 9h4v12H3V9Zm7 0h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C21.6 8.65 22 11.27 22 14.66V21h-4v-5.6c0-1.34-.03-3.06-1.87-3.06-1.87 0-2.16 1.46-2.16 2.96V21h-4V9Z" />
                      </svg>
                      <svg className="socials__icon" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M4.98 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM3 9h4v12H3V9Zm7 0h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C21.6 8.65 22 11.27 22 14.66V21h-4v-5.6c0-1.34-.03-3.06-1.87-3.06-1.87 0-2.16 1.46-2.16 2.96V21h-4V9Z" />
                      </svg>
                    </span>
                  </span>
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
