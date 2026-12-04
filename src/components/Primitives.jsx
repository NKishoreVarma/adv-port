import React, { useEffect, useId, useRef } from "react";
import gsap from "gsap";
import AnimatedLetters from "./AnimatedLetters";
import { veilBus } from "../utils/veilBus";

export function RollText({ text, className = "", mode = "roll" }) {
  return <AnimatedLetters text={text} mode={mode} className={className} />;
}

export function ArrowUpRightIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M18.25 15.25V5.75M18.25 5.75H8.75M18.25 5.75L6 18"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ArrowRightIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M14 5.75L20.25 12L14 18.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.5 12H3.75"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ArrowRoll({ direction = "up-right" }) {
  const icon = direction === "right" ? <ArrowRightIcon /> : <ArrowUpRightIcon />;
  return (
    <span className="arrow-roll" aria-hidden="true">
      <span className="arrow-roll__icon arrow-roll__current">{icon}</span>
      <span className="arrow-roll__icon arrow-roll__next">{icon}</span>
    </span>
  );
}

export function LinkCircle({ direction = "up-right", className = "" }) {
  return (
    <span className={`linkcircle ${className}`} aria-hidden="true">
      <ArrowRoll direction={direction} />
    </span>
  );
}

export function SectionLabel({ children, size = "lg", as: Tag = "h2", className = "" }) {
  return (
    <Tag className={`section-label section-label--${size} ${className}`}>
      {typeof children === "string" ? <AnimatedLetters text={children} mode="tactile" strength={2.4} /> : children}
      <span className="section-label__mark" aria-hidden="true">
        {" "}
        ::
      </span>
    </Tag>
  );
}

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

function buildOdometerColumn(fromChar, toChar, extraSteps) {
  const chars = [fromChar || " "];
  for (let i = 0; i < extraSteps; i++) {
    chars.push(ALPHABET[Math.floor(Math.random() * ALPHABET.length)]);
  }
  chars.push(toChar || " ");
  return chars;
}

export function BrandLogo({ word = "", animate = true }) {
  const display = word || "V";
  const isSingle = !word;
  const wordRef = useRef(null);
  const shownRef = useRef(display);
  const tlRef = useRef(null);
  const filterIdPrefix = useId().replace(/:/g, "");

  useEffect(() => {
    const el = wordRef.current;
    if (!el) return;

    const prev = shownRef.current;
    if (!animate || prev === display) {
      shownRef.current = display;
      el.textContent = display;
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      shownRef.current = display;
      el.textContent = display;
      return;
    }

    const startRoll = () => {
      if (!el.isConnected) return;
      tlRef.current?.kill();
      shownRef.current = display;

      const prevChars = [...prev];
      const nextChars = [...display];
      const cols = Math.max(prevChars.length, nextChars.length);

      el.textContent = "";
      const tl = gsap.timeline({
        onComplete: () => {
          if (el.isConnected) el.textContent = display;
        },
      });
      tlRef.current = tl;

      for (let i = 0; i < cols; i++) {
        const fromCh = prevChars[i] ?? " ";
        const toCh = nextChars[i] ?? " ";
        const mask = document.createElement("span");
        mask.className = "logo__odo-mask";

        const strip = document.createElement("span");
        strip.className = "logo__odo-strip";
        const steps = 4;
        const seq = buildOdometerColumn(fromCh, toCh, steps);

        seq.forEach((ch) => {
          const cell = document.createElement("span");
          cell.className = "logo__odo-cell";
          cell.textContent = ch;
          if (ch === " ") cell.style.whiteSpace = "pre";
          strip.appendChild(cell);
        });

        mask.appendChild(strip);
        el.appendChild(mask);

        const filterEl = document.getElementById(`${filterIdPrefix}-mb-${i}`);
        const blurObj = { v: 0 };

        tl.fromTo(
          strip,
          { yPercent: 0 },
          {
            yPercent: -((seq.length - 1) / seq.length) * 100,
            duration: 0.5,
            ease: "expo.out",
          },
          i * 0.04
        );

        if (filterEl) {
          strip.style.filter = `url(#${filterIdPrefix}-f-${i})`;
          tl.to(
            blurObj,
            {
              v: 1.25,
              duration: 0.16,
              ease: "power2.out",
              onUpdate: () => filterEl.setAttribute("stdDeviation", `0 ${blurObj.v.toFixed(2)}`),
            },
            i * 0.04
          ).to(
            blurObj,
            {
              v: 0,
              duration: 0.34,
              ease: "expo.out",
              onUpdate: () => filterEl.setAttribute("stdDeviation", `0 ${blurObj.v.toFixed(2)}`),
            },
            i * 0.04 + 0.16
          );
        }
      }
    };

    if (veilBus.active) {
      const onReveal = (evt) => {
        const delayMs = ((evt?.detail?.wipeDur ?? 0) * 0.32) * 1000;
        window.setTimeout(startRoll, delayMs);
      };
      window.addEventListener("veil:reveal", onReveal, { once: true });
      return () => {
        window.removeEventListener("veil:reveal", onReveal);
        tlRef.current?.kill();
      };
    }

    startRoll();
    return () => tlRef.current?.kill();
  }, [display, animate, filterIdPrefix]);

  return (
    <span className="logo" aria-hidden="true">
      {animate && (
        <svg style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }} aria-hidden="true">
          <defs>
            {Array.from({ length: 12 }).map((_, idx) => (
              <filter key={idx} id={`${filterIdPrefix}-f-${idx}`} x="-20%" y="-60%" width="140%" height="220%">
                <feGaussianBlur id={`${filterIdPrefix}-mb-${idx}`} stdDeviation="0 0" />
              </filter>
            ))}
          </defs>
        </svg>
      )}
      <span className="logo__shape logo__circle">K</span>
      <span className={`logo__shape logo__capsule ${isSingle ? "logo__capsule--single" : ""}`}>
        <span ref={wordRef} className="logo__word">
          {display}
        </span>
      </span>
    </span>
  );
}

export function SignatureMark({ label = "Kishore Varma signature" }) {
  return (
    <span className="signature" style={{ display: "inline-block" }}>
      <svg
        role="img"
        aria-label={label}
        viewBox="0 0 260 64"
        fill="none"
        style={{ width: "11.5rem", height: "auto", display: "block" }}
      >
        <path
          d="M8 46 C22 14, 34 8, 28 48 C40 32, 54 18, 62 14 C48 28, 36 38, 44 44 C56 50, 74 28, 86 24 C84 36, 86 44, 98 38 C110 32, 118 24, 126 26 C122 36, 126 42, 140 34 C154 26, 170 12, 182 14 C172 30, 166 44, 178 44 C192 44, 208 26, 224 28 C236 30, 244 26, 252 24"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
