import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { WRITING_CATEGORIES, WRITING_POSTS } from "../data/writing";
import { ArrowRoll, RollText, SectionLabel } from "../components/Primitives";
import AnimatedLetters from "../components/AnimatedLetters";
import Footer from "../components/Footer";
import "../styles/writing.scss";

const CAT_LABELS = {
  all: "All",
  "ai-systems": "AI Systems",
  backend: "Backend",
  research: "Research",
  "3d-web": "3D Web",
};

export default function WritingPage() {
  const [category, setCategory] = useState("all");
  const [folderIdx, setFolderIdx] = useState(0);

  const filtered = useMemo(() => {
    if (category === "all") return WRITING_POSTS;
    return WRITING_POSTS.filter((p) => p.cat === category);
  }, [category]);

  const activeFolder = WRITING_POSTS[folderIdx % WRITING_POSTS.length] || WRITING_POSTS[0];

  const stepFolder = (delta) => {
    setFolderIdx((idx) => (idx + delta + WRITING_POSTS.length) % WRITING_POSTS.length);
  };

  return (
    <>
      <section
        className="writing-hero"
        aria-labelledby="writing-heading"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            stepFolder(1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            stepFolder(-1);
          }
        }}
      >
        <h1 id="writing-heading" className="u-sr-only">
          Writing — Drafts &amp; Technical Notes
        </h1>

        <div className="wfolder-stage">
          <div className="wfolder-stack" data-cursor="OPEN NOTE">
            <div className="wfolder-back" aria-hidden="true" />
            <div className="wfolder-pages" aria-hidden="true">
              {activeFolder.tldr}
            </div>

            <Link to={`/writing/${activeFolder.slug}`} className="wfolder-cover">
              <div className="wfolder-cover__top">
                <span>WRITING:: N°0{activeFolder.num}</span>
                <span>{activeFolder.status}</span>
              </div>

              <div className="wfolder-cover__num" aria-hidden="true">
                0{activeFolder.num}
              </div>

              <div className="wfolder-cover__bottom">
                <h2 className="wfolder-cover__title">
                  <AnimatedLetters text={activeFolder.shortTitle} mode="roll" />
                </h2>
                <div className="wfolder-cover__foot">
                  <span className="wfolder-cover__pill">
                    {CAT_LABELS[activeFolder.cat] || activeFolder.cat}
                  </span>
                  <span className="wfolder-cover__date">{activeFolder.date}</span>
                </div>
              </div>
            </Link>
          </div>

          <div className="wfolder-controls text-mono-label">
            <button type="button" className="hv2__navbtn" onClick={() => stepFolder(-1)} aria-label="Previous note">
              ← Prev
            </button>
            <Link to={`/writing/${activeFolder.slug}`} className="btn text-mono-label" style={{ padding: "2px 8px" }}>
              <RollText text="Read note" />
              <ArrowRoll direction="up-right" />
            </Link>
            <button type="button" className="hv2__navbtn" onClick={() => stepFolder(1)} aria-label="Next note">
              Next →
            </button>
          </div>
        </div>
      </section>

      <section className="writing container" aria-label="All working drafts and notes">
        <header className="writing__head">
          <div>
            <SectionLabel>All entries on file</SectionLabel>
            <h2 className="writing__title text-h2">
              <AnimatedLetters text="Drafts & Engineering Notes" mode="tactile" strength={2.8} />
            </h2>
          </div>

          <div className="writing__filters" role="group" aria-label="Filter notes by topic">
            {WRITING_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className="writing__filter text-mono-label"
                aria-pressed={category === cat}
                onClick={() => setCategory(cat)}
              >
                {CAT_LABELS[cat] || cat}
              </button>
            ))}
          </div>
        </header>

        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {filtered.map((post, i) => (
            <li key={post.slug}>
              <Link to={`/writing/${post.slug}`} className="row row--link" data-cursor="READ">
                <span className="text-mono-label u-muted" style={{ minWidth: "2.2rem" }}>
                  0{i + 1}
                </span>
                <span className="row__label text-body">
                  <AnimatedLetters text={post.title} mode="roll" />
                </span>
                <span className="row__note text-caption">{post.status}</span>
                <span className="row__line" aria-hidden="true" />
                <span className="row__tags">
                  <span className="chip row__tag text-tag">{CAT_LABELS[post.cat] || post.cat}</span>
                  <span className="chip row__tag text-tag">{post.date}</span>
                </span>
                <span className="row__link linkcircle" aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Footer />
    </>
  );
}
