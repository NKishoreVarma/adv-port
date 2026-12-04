import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { BrandLogo, RollText } from "./Primitives";
import { PROFILE } from "../data/profile";

const NAV_ITEMS = [
  { to: "/about", label: "About" },
  { to: "/lab", label: "Lab" },
  { to: "/writing", label: "Writing" },
  { to: "/studio", label: "Studio" },
  { to: "/contact", label: "Contact" },
];

function getRouteWord(pathname) {
  if (pathname === "/") return "";
  if (pathname.startsWith("/projects")) return "Project";
  if (pathname.startsWith("/about")) return "About";
  if (pathname.startsWith("/lab")) return "Motion";
  if (pathname.startsWith("/writing")) return "Writing";
  if (pathname.startsWith("/studio")) return "Studio";
  if (pathname.startsWith("/contact")) return "Contact";
  if (pathname.startsWith("/changelog")) return "Log";
  return "";
}

function formatIST() {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: PROFILE.timezone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date());
    const hh = parts.find((p) => p.type === "hour")?.value || "00";
    const mm = parts.find((p) => p.type === "minute")?.value || "00";
    return `${hh}:${mm}`;
  } catch {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
}

export default function Header({
  theme,
  onToggleTheme,
  onOpenCmd,
  onOpenNotif,
  onOpenDrawer,
  unreadCount,
  presenceLabel,
  onToast,
  overlayOpen,
}) {
  const { pathname } = useLocation();
  const [istTime, setIstTime] = useState(() => formatIST());
  const [fps, setFps] = useState(60);
  const [onlineCount, setOnlineCount] = useState(1);
  const [showLiveCursors, setShowLiveCursors] = useState(true);
  const [hidden, setHidden] = useState(false);

  const navListRef = useRef(null);
  const pillRef = useRef(null);
  const linkRefs = useRef(new Map());
  const [hoveredPath, setHoveredPath] = useState(null);

  const activeRoute = useMemo(() => {
    const match = NAV_ITEMS.find((item) => pathname.startsWith(item.to));
    return match ? match.to : null;
  }, [pathname]);

  // Live IST clock tick
  useEffect(() => {
    const timer = window.setInterval(() => setIstTime(formatIST()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Subtle realistic FPS monitor
  useEffect(() => {
    let frames = 0;
    let last = performance.now();
    let raf = 0;

    const tick = (now) => {
      frames += 1;
      if (now - last >= 1000) {
        const measured = Math.min(144, Math.max(24, Math.round((frames * 1000) / (now - last))));
        setFps(measured);
        frames = 0;
        last = now;
      }
      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  // Scroll hide/reveal header behavior
  useEffect(() => {
    let prevY = window.scrollY || 0;
    const onScroll = () => {
      const y = window.scrollY || 0;
      if (overlayOpen || y < 80) {
        setHidden(false);
      } else if (y > prevY + 10) {
        setHidden(true);
      } else if (y < prevY - 10) {
        setHidden(false);
      }
      prevY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overlayOpen]);

  // Sliding navpill geometry (imperative DOM style write avoids extra React re-render)
  const updatePill = (targetTo) => {
    const pillEl = pillRef.current;
    if (!pillEl) return;
    if (!targetTo) {
      pillEl.style.opacity = "0";
      return;
    }
    const el = linkRefs.current.get(targetTo);
    const parent = navListRef.current?.parentElement;
    if (!el || !parent) return;
    const pr = parent.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    pillEl.style.width = `${er.width}px`;
    pillEl.style.height = `${er.height}px`;
    pillEl.style.transform = `translate3d(${er.left - pr.left}px, ${er.top - pr.top}px, 0)`;
    pillEl.style.opacity = "1";
  };

  useLayoutEffect(() => {
    updatePill(hoveredPath || activeRoute);
  }, [hoveredPath, activeRoute]);

  useEffect(() => {
    const onResize = () => updatePill(hoveredPath || activeRoute);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [hoveredPath, activeRoute]);

  const handleTogglePresence = () => {
    const next = !showLiveCursors;
    setShowLiveCursors(next);
    setOnlineCount(next ? 1 : 0);
    window.dispatchEvent(new CustomEvent("presence:toggle", { detail: { enabled: next } }));
    onToast?.(
      next ? "Presence telemetry active" : "Presence telemetry quieted",
      next ? "Single-visitor local cursor telemetry" : "HUD presence muted"
    );
  };

  const handleCycleHud = () => {
    onToast?.(`${PROFILE.location} · ${PROFILE.coords}`, `Timezone ${PROFILE.timezone} (${istTime} IST)`);
  };

  const routeWord = getRouteWord(pathname);

  return (
    <header className={`header ${hidden ? "is-hidden" : ""}`}>
      <div className="hud" aria-label="Live telemetry">
        <button type="button" className="hud__chip text-mono-label" onClick={handleCycleHud} title="Location & timezone">
          <span className="hud__k">IN:: </span>
          <span className="hud__v">{istTime} IST</span>
        </button>
        <div className="hud__chip text-mono-label" aria-label={`Frame rate ${fps} frames per second`}>
          <span className="hud__k">FPS:: </span>
          <span className="hud__v">{fps}</span>
        </div>
        <div className="hud__chip text-mono-label">
          <span className="hud__k">NODE:: </span>
          <span className="hud__v">{onlineCount} LOCAL</span>
        </div>
        <button
          type="button"
          className="hud__chip text-mono-label"
          onClick={handleTogglePresence}
          aria-pressed={showLiveCursors}
          title="Toggle live cursor telemetry"
        >
          <span className="hud__k">PRESENCE:: </span>
          <span className="hud__v">{presenceLabel || (showLiveCursors ? "ACTIVE" : "MUTED")}</span>
        </button>
        <Link to="/contact" className="hud__chip text-mono-label" style={{ textDecoration: "none" }}>
          <span className="hud__dot" aria-hidden="true" />
          <span className="hud__k">STATUS:: </span>
          <span className="hud__v">OPEN TO ROLES</span>
        </Link>
      </div>

      <div className="header__bar">
        <div className="header__lead">
          <Link to="/" className="header__logo" aria-label={`${PROFILE.fullName} — Home`}>
            <BrandLogo word={routeWord} />
          </Link>
        </div>

        <div className="header__center">
          <nav className="navpill" aria-label="Primary">
            <span
              ref={pillRef}
              className="navpill__pill"
              aria-hidden="true"
              style={{ opacity: 0 }}
            />
            <ul
              ref={navListRef}
              className="navpill__list"
              onMouseLeave={() => setHoveredPath(null)}
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeRoute === item.to;
                return (
                  <li key={item.to}>
                    <Link
                      ref={(el) => {
                        if (el) linkRefs.current.set(item.to, el);
                      }}
                      to={item.to}
                      className="navpill__link text-nav"
                      aria-current={isActive ? "page" : undefined}
                      onMouseEnter={() => setHoveredPath(item.to)}
                      onFocus={() => setHoveredPath(item.to)}
                      onBlur={() => setHoveredPath(null)}
                    >
                      <RollText text={item.label} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <button
            type="button"
            className="cmdk text-mono-label"
            onClick={onOpenCmd}
            aria-label="Open command menu (Command+K)"
            title="Command menu (⌘K / Ctrl+K)"
            data-cursor="⌘K"
          >
            <RollText text="⌘K" />
          </button>
        </div>

        <div className="header__right">
          <button
            type="button"
            className="notifbell"
            onClick={onOpenNotif}
            aria-label={`What's new${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
            title="What's new"
            data-cursor="UPDATES"
          >
            <span className="notifbell__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </span>
            {unreadCount > 0 && (
              <span className="notifbell__badge" aria-hidden="true">
                <span className="notifbell__dot" />
              </span>
            )}
          </button>

          <button
            type="button"
            className="navsearch"
            onClick={onOpenCmd}
            aria-label="Search or jump to page"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </button>

          <div className="themetoggle" role="group" aria-label="Color theme">
            <button
              type="button"
              className="themetoggle__seg"
              aria-pressed={theme === "light"}
              aria-label="Light paper theme"
              onClick={() => onToggleTheme("light")}
              title="Light theme"
            >
              {theme === "light" && <span className="themetoggle__bg" aria-hidden="true" />}
              <svg className="themetoggle__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            </button>
            <button
              type="button"
              className="themetoggle__seg"
              aria-pressed={theme === "dark"}
              aria-label="Dark ink theme"
              onClick={() => onToggleTheme("dark")}
              title="Dark theme"
            >
              {theme === "dark" && <span className="themetoggle__bg" aria-hidden="true" />}
              <svg className="themetoggle__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            </button>
          </div>

          <button
            type="button"
            className="navtrigger"
            onClick={onOpenDrawer}
            aria-label="Open navigation menu"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
              <path d="M4 8h16M4 16h16" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
