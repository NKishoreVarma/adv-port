import React from "react";

export function RollText({ text, className = "" }) {
  const chars = [...String(text)];
  return (
    <span className={`roll ${className}`} aria-hidden="true">
      {chars.map((ch, idx) => (
        <span
          key={idx}
          style={{
            "--index": idx,
            whiteSpace: ch === " " ? "pre" : undefined,
          }}
        >
          {ch}
        </span>
      ))}
    </span>
  );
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
      {children}
      <span className="section-label__mark" aria-hidden="true">
        {" "}
        ::
      </span>
    </Tag>
  );
}

export function BrandLogo({ word = "" }) {
  const display = word || "V";
  const isSingle = !word;
  return (
    <span className="logo" aria-hidden="true">
      <span className="logo__shape logo__circle">K</span>
      <span className={`logo__shape logo__capsule ${isSingle ? "logo__capsule--single" : ""}`}>
        <span className="logo__word">{display}</span>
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
