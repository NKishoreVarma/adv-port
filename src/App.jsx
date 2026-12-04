import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Lenis from "lenis";
import gsap from "gsap";
import { PROFILE } from "./data/profile";
import PaperCanvas from "./components/PaperCanvas";
import VeilCurtain from "./components/VeilCurtain";
import CustomCursor from "./components/CustomCursor";
import Header from "./components/Header";
import CommandPalette from "./components/CommandPalette";
import NotifDrawer from "./components/NotifDrawer";
import MobileDrawer from "./components/MobileDrawer";
import ToastFeed from "./components/ToastFeed";
import HomePage from "./pages/HomePage";

const AboutPage = lazy(() => import("./pages/AboutPage"));
const LabPage = lazy(() => import("./pages/LabPage"));
const LabDetailPage = lazy(() => import("./pages/LabDetailPage"));
const WritingPage = lazy(() => import("./pages/WritingPage"));
const WritingPostPage = lazy(() => import("./pages/WritingPostPage"));
const StudioPage = lazy(() => import("./pages/StudioPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const ProjectDetailPage = lazy(() => import("./pages/ProjectDetailPage"));
const ChangelogPage = lazy(() => import("./pages/ChangelogPage"));

function getInitialTheme() {
  try {
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "light" || attr === "dark") return attr;
    const saved = window.localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // ignore storage errors
  }
  return "dark";
}

function getPageTitle(pathname) {
  if (pathname === "/") return `${PROFILE.fullName} :: AI Engineer & Creative 3D Developer`;
  if (pathname.startsWith("/projects/")) return `Project :: ${PROFILE.fullName}`;
  if (pathname === "/about") return `About :: ${PROFILE.fullName}`;
  if (pathname.startsWith("/lab")) return `Lab :: ${PROFILE.fullName}`;
  if (pathname.startsWith("/writing")) return `Writing :: ${PROFILE.fullName}`;
  if (pathname === "/studio") return `Studio :: ${PROFILE.fullName}`;
  if (pathname === "/contact") return `Contact :: ${PROFILE.fullName}`;
  if (pathname === "/changelog") return `Changelog :: ${PROFILE.fullName}`;
  return `${PROFILE.fullName} :: Portfolio`;
}

function PortfolioShell() {
  const location = useLocation();
  const [theme, setTheme] = useState(() => getInitialTheme());
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [presenceLabel, setPresenceLabel] = useState("");
  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = window.localStorage.getItem("kv-read-notifs");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const progressRef = useRef(null);
  const lenisRef = useRef(null);
  const overlayOpen = cmdOpen || notifOpen || drawerOpen;

  const pushToast = useCallback((title, sub = "") => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, sub }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const handleToggleTheme = useCallback(
    (nextTheme) => {
      const resolved = nextTheme === "light" ? "light" : "dark";
      setTheme(resolved);
      document.documentElement.setAttribute("data-theme", resolved);
      try {
        window.localStorage.setItem("theme", resolved);
      } catch {
        // ignore storage errors
      }
      pushToast(
        resolved === "light" ? "Light paper stock" : "Dark ink surface",
        "Palette synced to surface shader"
      );
    },
    [pushToast]
  );

  // Sync HTML data-theme on mount
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Lenis smooth scroll + scroll progress bar
  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) return;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    const updateProgress = () => {
      const el = progressRef.current;
      if (!el) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.max(0, Math.min(1, (window.scrollY || 0) / maxScroll));
      el.style.transform = `scaleX(${ratio})`;
    };

    const tick = (time) => {
      lenis.raf(time * 1000);
      updateProgress();
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    window.addEventListener("scroll", updateProgress, { passive: true });

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("scroll", updateProgress);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!lenisRef.current) return;
    if (overlayOpen) lenisRef.current.stop();
    else lenisRef.current.start();
  }, [overlayOpen]);

  // Route change housekeeping: title + scroll top + close drawers
  useEffect(() => {
    document.title = getPageTitle(location.pathname);
    queueMicrotask(() => {
      setCmdOpen(false);
      setNotifOpen(false);
      setDrawerOpen(false);
    });
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Global keyboard shortcuts (Cmd/Ctrl+K or /)
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setNotifOpen(false);
        setDrawerOpen(false);
        setCmdOpen((open) => !open);
        return;
      }
      if (
        e.key === "/" &&
        !overlayOpen &&
        !e.metaKey &&
        !e.ctrlKey &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        setCmdOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [overlayOpen]);

  const markAllRead = () => {
    const all = PROFILE.changelog.map((c) => c.title);
    setReadIds(all);
    try {
      window.localStorage.setItem("kv-read-notifs", JSON.stringify(all));
    } catch {
      // ignore
    }
    pushToast("Marked all updates read", "What's new synced");
  };

  const markRead = (id) => {
    setReadIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        window.localStorage.setItem("kv-read-notifs", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const unreadCount = PROFILE.changelog.filter((c) => !readIds.includes(c.title)).length;

  return (
    <>
      <a href="#main-content" className="u-sr-only">
        Skip to main content
      </a>

      <div ref={progressRef} className="progress" aria-hidden="true" />
      <PaperCanvas theme={theme} />
      <VeilCurtain routeKey={location.pathname} />
      <CustomCursor />

      <Header
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenCmd={() => {
          setNotifOpen(false);
          setDrawerOpen(false);
          setCmdOpen(true);
        }}
        onOpenNotif={() => {
          setCmdOpen(false);
          setDrawerOpen(false);
          setNotifOpen(true);
        }}
        onOpenDrawer={() => {
          setCmdOpen(false);
          setNotifOpen(false);
          setDrawerOpen(true);
        }}
        unreadCount={unreadCount}
        presenceLabel={presenceLabel}
        onToast={pushToast}
        overlayOpen={overlayOpen}
      />

      <main id="main-content" tabIndex={-1}>
        <Suspense fallback={null}>
          <Routes>
            <Route
              path="/"
              element={<HomePage onHoverLabel={setPresenceLabel} />}
            />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/lab" element={<LabPage />} />
            <Route path="/lab/:slug" element={<LabDetailPage />} />
            <Route path="/writing" element={<WritingPage />} />
            <Route path="/writing/:slug" element={<WritingPostPage />} />
            <Route path="/studio" element={<StudioPage theme={theme} />} />
            <Route path="/contact" element={<ContactPage onToast={pushToast} />} />
            <Route path="/projects/:slug" element={<ProjectDetailPage />} />
            <Route path="/changelog" element={<ChangelogPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onToast={pushToast}
      />

      <NotifDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        readIds={readIds}
        onMarkAllRead={markAllRead}
        onMarkRead={markRead}
      />

      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />

      <ToastFeed toasts={toasts} />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <PortfolioShell />
    </BrowserRouter>
  );
}
