import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { BrandLogo } from "./Primitives";

const ODO_CELLS = [0, 5, 9, 17, 27, 39, 52, 64, 78, 89, 100];

export default function VeilCurtain({ routeKey }) {
  const panelRef = useRef(null);
  const stripRef = useRef(null);
  const bootRef = useRef(null);
  const dimRef = useRef(null);
  const [booting, setBooting] = useState(() => {
    try {
      return !sessionStorage.getItem("kv:veil:seen");
    } catch {
      return false;
    }
  });
  const initialBootRef = useRef(booting);
  const firstMount = useRef(true);

  useEffect(() => {
    const panel = panelRef.current;
    const dim = dimRef.current;
    if (!panel) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (firstMount.current) {
      firstMount.current = false;
      if (reduced || !initialBootRef.current) {
        gsap.set(panel, { visibility: "hidden", clipPath: "inset(100% 0% 0% 0%)" });
        if (dim) gsap.set(dim, { opacity: 0 });
        window.dispatchEvent(new CustomEvent("veil:reveal", { detail: { wipeDur: 0 } }));
        return;
      }

      try {
        sessionStorage.setItem("kv:veil:seen", "1");
      } catch {}

      const header = document.querySelector(".header");
      header?.classList.add("is-veil-nav");

      gsap.set(panel, {
        visibility: "visible",
        clipPath: "inset(0% 0% 0% 0%)",
        pointerEvents: "auto",
      });
      if (dim) gsap.set(dim, { opacity: 0.45 });

      const tl = gsap.timeline({
        onComplete: () => {
          setBooting(false);
          header?.classList.remove("is-veil-nav");
          gsap.set(panel, { visibility: "hidden", pointerEvents: "none" });
        },
      });

      if (stripRef.current) {
        tl.to(
          stripRef.current,
          {
            y: `-${ODO_CELLS.length - 1}em`,
            duration: 1.05,
            ease: "power2.inOut",
          },
          0.08
        );
      }

      if (bootRef.current) {
        tl.to(
          bootRef.current,
          {
            opacity: 0,
            y: -14,
            duration: 0.35,
            ease: "power2.in",
          },
          1.05
        );
      }

      tl.to(
        panel,
        {
          clipPath: "inset(0% 0% 100% 0%)",
          duration: 0.85,
          ease: "expo.inOut",
          onStart: () => {
            window.dispatchEvent(
              new CustomEvent("veil:reveal", { detail: { wipeDur: 0.85 } })
            );
          },
        },
        1.15
      );

      if (dim) {
        tl.to(dim, { opacity: 0, duration: 0.65, ease: "power2.out" }, 1.3);
      }

      return () => {
        header?.classList.remove("is-veil-nav");
        tl.kill();
      };
    }

    // Subsequent route transitions: brief crisp editorial curtain reveal
    if (reduced) {
      window.dispatchEvent(new CustomEvent("veil:reveal", { detail: { wipeDur: 0 } }));
      return;
    }

    gsap.killTweensOf([panel, dim]);
    gsap.set(panel, {
      visibility: "visible",
      clipPath: "inset(0% 0% 0% 0%)",
      pointerEvents: "none",
    });
    if (dim) gsap.set(dim, { opacity: 0.25 });

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(panel, { visibility: "hidden" });
      },
    });

    tl.to(
      panel,
      {
        clipPath: "inset(0% 0% 100% 0%)",
        duration: 0.65,
        ease: "expo.inOut",
        onStart: () => {
          window.dispatchEvent(
            new CustomEvent("veil:reveal", { detail: { wipeDur: 0.65 } })
          );
        },
      },
      0.04
    );

    if (dim) {
      tl.to(dim, { opacity: 0, duration: 0.5, ease: "power2.out" }, 0.12);
    }

    return () => tl.kill();
  }, [routeKey]);

  return (
    <>
      <div ref={dimRef} className="veil-dim" aria-hidden="true" />
      <div
        ref={panelRef}
        className="veil is-js"
        data-veil-panel=""
        aria-hidden="true"
        style={{ visibility: booting ? "visible" : "hidden" }}
      >
        {booting && (
          <div ref={bootRef} className="veil__boot" data-veil-boot="">
            <span className="veil__word">
              <BrandLogo word="V" single />
            </span>
            <div className="veil__travel" aria-hidden="true">
              <span className="veil__count">
                <span className="veil__digit">
                  <span ref={stripRef} className="veil__digit-strip">
                    {ODO_CELLS.map((num) => (
                      <span key={num} className="veil__digit-cell">
                        {num}
                      </span>
                    ))}
                  </span>
                </span>
              </span>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
