import React, { useCallback, useEffect, useRef } from "react";
import gsap from "gsap";

function canAnimatePointerLetters() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (window.matchMedia("(pointer: coarse)").matches) return false;
  return true;
}

/**
 * Accessible letter-by-letter animation component.
 * - `mode="roll"` reproduces Carter Ogunsola's crisp staggered vertical glyph roll (`data-roll`).
 * - `mode="tactile"` adds subtle pointer-proximity vertical glyph micro-response for interactive headings.
 */
export default function AnimatedLetters({
  text = "",
  mode = "roll",
  className = "",
  as: Tag = "span",
  strength = 3.5,
}) {
  const hostRef = useRef(null);
  const letterRefs = useRef([]);
  const str = String(text);
  const chars = [...str];

  useEffect(() => {
    letterRefs.current = letterRefs.current.slice(0, chars.length);
  }, [chars.length]);

  const handlePointerMove = useCallback(
    (e) => {
      if (mode !== "tactile" || !canAnimatePointerLetters()) return;
      const letters = letterRefs.current;
      if (!letters.length) return;

      const hostRect = hostRef.current?.getBoundingClientRect();
      if (!hostRect) return;

      const px = e.clientX;
      letters.forEach((el) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width * 0.5;
        const dist = Math.abs(px - cx);
        const radius = Math.max(44, r.width * 3.4);
        const weight = Math.max(0, 1 - dist / radius);
        const shaped = Math.pow(weight, 1.55);
        gsap.to(el, {
          y: -strength * shaped,
          duration: 0.28,
          ease: "power3.out",
          overwrite: "auto",
        });
      });
    },
    [mode, strength]
  );

  const handlePointerLeave = useCallback(() => {
    if (mode !== "tactile") return;
    const letters = letterRefs.current.filter(Boolean);
    if (!letters.length) return;
    gsap.to(letters, {
      y: 0,
      duration: 0.48,
      ease: "expo.out",
      stagger: 0.012,
      overwrite: "auto",
    });
  }, [mode]);

  const cls =
    mode === "tactile"
      ? `letters letters--tactile ${className}`.trim()
      : `roll ${className}`.trim();

  return (
    <Tag
      ref={hostRef}
      className={cls}
      onPointerMove={mode === "tactile" ? handlePointerMove : undefined}
      onPointerLeave={mode === "tactile" ? handlePointerLeave : undefined}
    >
      <span className="u-sr-only">{str}</span>
      <span className="letters__visual" aria-hidden="true">
        {chars.map((ch, idx) => (
          <span
            key={idx}
            ref={(el) => {
              letterRefs.current[idx] = el;
            }}
            className="letters__char"
            style={{
              "--index": idx,
              whiteSpace: ch === " " ? "pre" : undefined,
            }}
          >
            {ch}
          </span>
        ))}
      </span>
    </Tag>
  );
}
