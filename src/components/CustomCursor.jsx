import React, { useEffect, useRef, useState } from "react";

export default function CustomCursor() {
  const cursorRef = useRef(null);
  const [label, setLabel] = useState("");
  const [mode, setMode] = useState("default");

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduced.matches) return;

    const el = cursorRef.current;
    if (!el) return;

    let tx = -100;
    let ty = -100;
    let cx = -100;
    let cy = -100;
    let raf = 0;

    const onMove = (e) => {
      tx = e.clientX;
      ty = e.clientY;
      const target = e.target;
      const customEl = target?.closest?.("[data-cursor-label], [data-cursor]");
      const customLabel =
        customEl?.getAttribute("data-cursor-label") ||
        customEl?.getAttribute("data-cursor");
      if (customLabel) {
        setLabel(customLabel);
        setMode("hover");
        return;
      }
      if (target?.closest?.("[data-wheels]")) {
        const isGrabbing = target.closest("[data-wheels]")?.classList.contains("is-grabbing");
        setMode(isGrabbing ? "grabbing" : "hover");
        setLabel(isGrabbing ? "TURNING" : target.closest("a, button") ? "OPEN" : "DRAG · SCROLL");
        return;
      }
      if (target?.closest?.("a, button, [role='button'], summary, input, textarea")) {
        setMode("hover");
        setLabel("");
        return;
      }
      setMode("default");
      setLabel("");
    };

    const onDown = () => setMode((m) => (m === "hover" ? "grabbing" : m));
    const onUp = () => setMode((m) => (m === "grabbing" ? "hover" : m));
    const onLeave = () => {
      tx = -120;
      ty = -120;
      setLabel("");
      setMode("default");
    };
    const onRouteReveal = () => {
      setLabel("");
      setMode("default");
    };

    const tick = () => {
      cx += (tx - cx) * 0.28;
      cy += (ty - cy) * 0.28;
      el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("veil:reveal", onRouteReveal);
    document.addEventListener("mouseleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("veil:reveal", onRouteReveal);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={cursorRef}
      className={`k-cursor ${mode === "hover" ? "is-hover" : ""} ${
        mode === "grabbing" ? "is-grabbing" : ""
      } ${label ? "has-label" : ""}`}
      aria-hidden="true"
    >
      <span className="k-cursor__dot" />
      <span className="k-cursor__tag">{label}</span>
    </div>
  );
}
