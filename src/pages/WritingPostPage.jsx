import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getPostBySlug, WRITING_POSTS } from "../data/writing";
import { PROFILE } from "../data/profile";
import { SectionLabel, SignatureMark } from "../components/Primitives";
import Footer from "../components/Footer";
import "../styles/writing.scss";

export default function WritingPostPage() {
  const { slug } = useParams();
  const post = getPostBySlug(slug) || WRITING_POSTS[0];
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState(post.sections[0]?.id || "");

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(1, (window.scrollY || 0) / total));
      setProgress(pct);

      for (let i = post.sections.length - 1; i >= 0; i--) {
        const el = document.getElementById(post.sections[i].id);
        if (el && el.getBoundingClientRect().top <= 160) {
          setActiveId(post.sections[i].id);
          break;
        }
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [post.sections]);

  const circumference = 2 * Math.PI * 10;
  const dashOffset = circumference * (1 - progress);

  return (
    <>
      <article className="post container" aria-labelledby="post-title">
        <div className="post__grid">
          <aside className="post__toc" aria-label="Table of contents">
            <div className="post__toc-head">
              <span className="text-mono-label">On this page</span>
              <svg className="post__ring" viewBox="0 0 24 24" aria-hidden="true">
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.16"
                  strokeWidth="2"
                />
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  fill="none"
                  stroke="var(--accent-mint)"
                  strokeWidth="2"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <ul className="post__toc-list">
              {post.sections.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    className={`post__toc-link ${activeId === sec.id ? "is-active" : ""}`}
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById(sec.id)?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    {sec.heading}
                  </a>
                </li>
              ))}
            </ul>

            <div style={{ marginTop: "var(--s-16)", paddingTop: "var(--s-12)", borderTop: "1px solid var(--line)" }}>
              <Link to="/writing" className="post__toc-link text-mono-label">
                ← All notes
              </Link>
            </div>
          </aside>

          <div>
            <header className="post__head">
              <div className="proj__eyebrow">
                <span className="chip text-mono-label">{post.status}</span>
                <span className="chip text-tag">{post.cat}</span>
                <span className="chip text-tag">{post.longDate}</span>
              </div>
              <h1 id="post-title" className="post__title text-h1">{post.title}</h1>
              <p className="post__summary text-lead">{post.tldr || post.summary}</p>
            </header>

            {post.sections.map((sec) => (
              <section className="post__section" id={sec.id} key={sec.id}>
                <h2 className="text-h3">{sec.heading}</h2>
                {sec.paragraphs?.map((para, i) => (
                  <p className="text-body" key={i} style={i > 0 ? { marginTop: "var(--s-14)" } : undefined}>
                    {para}
                  </p>
                ))}
                {sec.code && (
                  <pre
                    className="text-mono-label"
                    style={{
                      marginTop: "var(--s-16)",
                      padding: "var(--s-16)",
                      borderRadius: "var(--r-lg)",
                      background: "var(--surface)",
                      border: "1px solid var(--line)",
                      overflowX: "auto",
                      textTransform: "none",
                      fontSize: "0.78rem",
                      lineHeight: 1.55,
                    }}
                  >
                    <code>{sec.code.snippet}</code>
                  </pre>
                )}
              </section>
            ))}

            <div className="post__credits">
              <SectionLabel>Related references</SectionLabel>
              <div className="row" style={{ marginTop: "var(--s-10)" }}>
                <span className="row__label text-body-sm">Author</span>
                <span className="row__line" aria-hidden="true" />
                <span className="text-mono-label">{PROFILE.fullName}</span>
              </div>
              {post.credits?.map((c) =>
                c.internal ? (
                  <Link key={c.label} to={c.href} className="row row--link">
                    <span className="row__label text-body-sm">{c.label}</span>
                    <span className="row__line" aria-hidden="true" />
                    <span className="text-mono-label">Internal →</span>
                  </Link>
                ) : (
                  <a
                    key={c.label}
                    href={c.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="row row--link"
                  >
                    <span className="row__label text-body-sm">{c.label}</span>
                    <span className="row__line" aria-hidden="true" />
                    <span className="text-mono-label">External ↗</span>
                  </a>
                )
              )}
            </div>

            <div className="post__signoff">
              <SignatureMark label={`${PROFILE.fullName} signature`} />
            </div>
          </div>
        </div>
      </article>
      <Footer />
    </>
  );
}
