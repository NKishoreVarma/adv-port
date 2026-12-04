import { Link } from "react-router-dom";
import { PROFILE } from "../data/profile";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <p className="site-footer__copy text-mono-label">
          {PROFILE.fullName} — {PROFILE.coords} — Built 2026
        </p>

        <nav className="site-footer__links text-mono-label" aria-label="Footer">
          <Link to="/" className="site-footer__link">Index</Link>
          <Link to="/about" className="site-footer__link">About</Link>
          <Link to="/lab" className="site-footer__link">Lab</Link>
          <Link to="/writing" className="site-footer__link">Writing</Link>
          <Link to="/studio" className="site-footer__link">Studio</Link>
          <Link to="/contact" className="site-footer__link">Contact</Link>
          <Link to="/changelog" className="site-footer__link">Changelog</Link>
          <a
            href={PROFILE.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="site-footer__link"
          >
            GitHub ↗
          </a>
          <a
            href={PROFILE.links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="site-footer__link"
          >
            LinkedIn ↗
          </a>
        </nav>
      </div>
    </footer>
  );
}
