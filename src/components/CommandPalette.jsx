import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PROJECTS } from "../data/projects";
import { LAB_EXPERIMENTS } from "../data/lab";
import { WRITING_POSTS } from "../data/writing";
import { PROFILE } from "../data/profile";
import { veilBus } from "../utils/veilBus";

export default function CommandPalette({ open, onClose, theme, onToggleTheme, onToast }) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const prevFocusRef = useRef(null);
  const navigate = useCallback((to) => veilBus.navigate(to), []);

  const items = useMemo(() => {
    const list = [
      { id: "nav-home", group: "Navigate", label: "Index — 3D Press", hint: "/", action: () => navigate("/") },
      { id: "nav-about", group: "Navigate", label: "About — Kishore Varma", hint: "/about", action: () => navigate("/about") },
      { id: "nav-lab", group: "Navigate", label: "Lab — Interactive Experiments", hint: "/lab", action: () => navigate("/lab") },
      { id: "nav-writing", group: "Navigate", label: "Writing — Technical Drafts & Notes", hint: "/writing", action: () => navigate("/writing") },
      { id: "nav-studio", group: "Navigate", label: "Studio — Practice & Capabilities", hint: "/studio", action: () => navigate("/studio") },
      { id: "nav-contact", group: "Navigate", label: "Contact — Direct Dispatch & Links", hint: "/contact", action: () => navigate("/contact") },
      { id: "nav-changelog", group: "Navigate", label: "Changelog — Portfolio Updates", hint: "/changelog", action: () => navigate("/changelog") },
      ...PROJECTS.map((p, idx) => ({
        id: `proj-${p.slug}`,
        group: "Selected Work",
        label: `${p.name} — ${p.collab}`,
        hint: `0${idx + 1} · ${p.year}`,
        keywords: `${p.role} ${(p.stack || []).join(" ")} ${p.category}`,
        action: () => navigate(`/projects/${p.slug}`),
      })),
      ...LAB_EXPERIMENTS.map((l) => ({
        id: `lab-${l.slug}`,
        group: "Lab",
        label: `${l.name} — ${l.summary}`,
        hint: l.tag,
        keywords: `${l.badge} ${(l.controls || []).join(" ")}`,
        action: () => navigate(`/lab/${l.slug}`),
      })),
      ...WRITING_POSTS.map((w) => ({
        id: `write-${w.slug}`,
        group: "Writing (Drafts)",
        label: w.title,
        hint: `${w.cat} · ${w.status}`,
        keywords: w.summary,
        action: () => navigate(`/writing/${w.slug}`),
      })),
      {
        id: "act-theme",
        group: "Actions",
        label: `Switch to ${theme === "dark" ? "Light Paper" : "Dark Ink"} theme`,
        hint: "Theme",
        action: () => onToggleTheme(theme === "dark" ? "light" : "dark"),
      },
      {
        id: "act-github",
        group: "External",
        label: "Open GitHub (@NKishoreVarma)",
        hint: "External ↗",
        action: () => window.open(PROFILE.links.github, "_blank", "noopener,noreferrer"),
      },
      {
        id: "act-linkedin",
        group: "External",
        label: "Open LinkedIn (Kishore Varma)",
        hint: "External ↗",
        action: () => window.open(PROFILE.links.linkedin, "_blank", "noopener,noreferrer"),
      },
      {
        id: "act-copy-gh",
        group: "Actions",
        label: "Copy GitHub URL to clipboard",
        hint: "Clipboard",
        action: () => {
          navigator.clipboard?.writeText(PROFILE.links.github).catch(() => {});
          onToast?.("Copied GitHub URL", PROFILE.links.github);
        },
      },
    ];

    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) =>
      `${item.label} ${item.hint} ${item.group} ${item.keywords || ""}`.toLowerCase().includes(q)
    );
  }, [query, theme, navigate, onToggleTheme, onToast]);

  const grouped = useMemo(() => {
    const map = new Map();
    items.forEach((item, idx) => {
      if (!map.has(item.group)) map.set(item.group, []);
      map.get(item.group).push({ ...item, flatIndex: idx });
    });
    return Array.from(map.entries());
  }, [items]);

  useEffect(() => {
    if (open) {
      prevFocusRef.current = document.activeElement;
      queueMicrotask(() => {
        setQuery("");
        setSelectedIndex(0);
      });
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (prevFocusRef.current instanceof HTMLElement) {
      prevFocusRef.current.focus();
      prevFocusRef.current = null;
    }
  }, [open]);

  const runItem = (item) => {
    if (!item) return;
    onClose();
    item.action();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === "Enter" && items[selectedIndex]) {
      e.preventDefault();
      runItem(items[selectedIndex]);
    }
  };

  return (
    <>
      <div
        className={`overlay ${open ? "is-open" : ""}`}
        aria-hidden={!open}
        onClick={onClose}
      />
      <div
        className={`cmd ${open ? "is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Command menu"
        aria-hidden={!open}
        onKeyDown={handleKeyDown}
      >
        <div className="cmd__panel" onClick={(e) => e.stopPropagation()}>
          <div className="cmd__search">
            <svg className="cmd__search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              className="cmd__input"
              placeholder="Jump to project, page, lab, or action…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedIndex(0);
              }}
              aria-label="Search commands"
            />
            <button type="button" className="closebox closebox--sm" onClick={onClose} aria-label="Close command menu">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="cmd__body">
            <div className="cmd__list" role="listbox" aria-label="Results">
              {grouped.length === 0 ? (
                <p className="cmd__empty text-body-sm u-muted">No matching routes or projects for “{query}”.</p>
              ) : (
                grouped.map(([group, groupItems]) => (
                  <div className="cmd__group" key={group}>
                    <p className="cmd__heading text-mono-label">{group}</p>
                    {groupItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={item.flatIndex === selectedIndex}
                        data-selected={item.flatIndex === selectedIndex ? "true" : "false"}
                        className="cmd__item"
                        onMouseEnter={() => setSelectedIndex(item.flatIndex)}
                        onClick={() => runItem(item)}
                      >
                        <span className="cmd__icon" aria-hidden="true">→</span>
                        <span className="cmd__label">{item.label}</span>
                        <span className="cmd__hint text-mono-label">{item.hint}</span>
                      </button>
                    ))}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="cmd__footer text-mono-label">
            <span className="cmd__fkey"><kbd>↑↓</kbd> navigate</span>
            <span className="cmd__fkey"><kbd>↵</kbd> select</span>
            <span className="cmd__fkey"><kbd>ESC</kbd> close</span>
          </div>
        </div>
      </div>
    </>
  );
}
