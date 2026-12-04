import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { PROJECTS, getProjectBySlug } from "../data/projects";
import { createProjectArtworkDataUrl } from "../utils/projectArtwork";
import { ArrowRoll, RollText, SectionLabel } from "../components/Primitives";
import AnimatedLetters from "../components/AnimatedLetters";
import Footer from "../components/Footer";
import "../styles/project.scss";

export default function ProjectDetailPage() {
  const { slug } = useParams();
  const project = getProjectBySlug(slug) || PROJECTS[0];
  const artUrl = useMemo(() => createProjectArtworkDataUrl(project), [project]);

  const index = Math.max(0, PROJECTS.findIndex((p) => p.slug === project.slug));
  const prevProject = PROJECTS[(index - 1 + PROJECTS.length) % PROJECTS.length];
  const nextProject = PROJECTS[(index + 1) % PROJECTS.length];
  const primaryLink = project.links?.[0];

  return (
    <>
      <article className="proj container" aria-labelledby="proj-title">
        <Link to="/" className="proj__back text-mono-label">
          <RollText text="← Back to 3D Press" />
        </Link>

        <header className="proj__head">
          <div>
            <div className="proj__eyebrow">
              <span className="chip text-mono-label">N°0{index + 1}</span>
              <span className="chip text-tag">{project.category}</span>
              <span className="chip text-tag">{project.collab}</span>
            </div>
            <h1 id="proj-title" className="proj__title">
              <AnimatedLetters text={project.name} mode="tactile" strength={3.2} />
            </h1>
            <p className="proj__tagline text-lead">{project.summary}</p>
          </div>

          <dl className="proj__meta">
            <div>
              <dt className="proj__meta-k text-mono-label">Role</dt>
              <dd className="proj__meta-v text-body-sm">{project.role}</dd>
            </div>
            <div>
              <dt className="proj__meta-k text-mono-label">Year</dt>
              <dd className="proj__meta-v text-body-sm">{project.year}</dd>
            </div>
            <div>
              <dt className="proj__meta-k text-mono-label">Type</dt>
              <dd className="proj__meta-v text-body-sm">{project.collab}</dd>
            </div>
            <div>
              <dt className="proj__meta-k text-mono-label">Classification</dt>
              <dd className="proj__meta-v text-body-sm">{project.category}</dd>
            </div>
          </dl>
        </header>

        <figure className="proj__hero">
          <img
            src={artUrl}
            alt={`${project.name} interactive system diagram`}
            className="u-cover"
          />
        </figure>

        <div className="proj__grid">
          <div>
            <div className="proj__block">
              <SectionLabel>Overview</SectionLabel>
              <h2 className="proj__h2 text-h3">System summary &amp; engineering scope</h2>
              <p className="proj__p text-body">{project.overview}</p>
            </div>

            <div className="proj__block">
              <SectionLabel>Architecture</SectionLabel>
              <h2 className="proj__h2 text-h3">System topology &amp; runtime layers</h2>
              <dl className="proj__list" style={{ marginTop: "var(--s-16)" }}>
                {project.architecture.map((layer) => (
                  <div className="proj__li text-body-sm" key={layer.label}>
                    <dt className="proj__li-idx text-mono-label" style={{ minWidth: "9.5rem" }}>
                      {layer.label}
                    </dt>
                    <dd style={{ margin: 0 }}>{layer.value}</dd>
                  </div>
                ))}
              </dl>

              {project.note && (
                <div className="proj__callout">
                  <span className="text-mono-label">Scope &amp; attribution note</span>
                  <p className="proj__p text-body-sm" style={{ marginTop: "var(--s-8)", color: "var(--ink)" }}>
                    {project.note}
                  </p>
                </div>
              )}
            </div>
          </div>

          <aside>
            <div className="proj__block">
              <SectionLabel>Highlights</SectionLabel>
              <ul className="proj__list">
                {project.highlights.map((item, i) => (
                  <li className="proj__li text-body-sm" key={item}>
                    <span className="proj__li-idx text-mono-label">0{i + 1}</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="proj__block">
              <SectionLabel>Stack &amp; tooling</SectionLabel>
              <div className="proj__stack">
                {project.stack.map((tech) => (
                  <span key={tech} className="chip text-tag">{tech}</span>
                ))}
              </div>

              <div className="proj__actions">
                {primaryLink ? (
                  <a
                    href={primaryLink.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--solid text-body-sm"
                    data-cursor="GITHUB"
                  >
                    <RollText text={primaryLink.label} />
                    <ArrowRoll direction="up-right" />
                  </a>
                ) : (
                  <Link to="/contact" className="btn btn--solid text-body-sm" data-cursor="INQUIRE">
                    <RollText text="Request walkthrough" />
                    <ArrowRoll direction="right" />
                  </Link>
                )}
                <Link to="/lab" className="btn text-body-sm">
                  <RollText text="Open Lab sandboxes" />
                  <ArrowRoll direction="right" />
                </Link>
              </div>
            </div>
          </aside>
        </div>

        <nav className="proj__pager" aria-label="Adjacent projects">
          <SectionLabel>Continue reading</SectionLabel>
          <div style={{ marginTop: "var(--s-16)" }}>
            <Link to={`/projects/${nextProject.slug}`} className="row row--link" data-cursor="NEXT">
              <span className="text-mono-label u-muted">NEXT</span>
              <span className="row__label text-body">{nextProject.name}</span>
              <span className="row__note text-caption">{nextProject.category}</span>
              <span className="row__line" aria-hidden="true" />
              <span className="row__tags">
                <span className="chip row__tag text-tag">{nextProject.year}</span>
              </span>
              <span className="row__link linkcircle" aria-hidden="true">→</span>
            </Link>

            <Link to={`/projects/${prevProject.slug}`} className="row row--link" data-cursor="PREV">
              <span className="text-mono-label u-muted">PREV</span>
              <span className="row__label text-body">{prevProject.name}</span>
              <span className="row__note text-caption">{prevProject.category}</span>
              <span className="row__line" aria-hidden="true" />
              <span className="row__tags">
                <span className="chip row__tag text-tag">{prevProject.year}</span>
              </span>
              <span className="row__link linkcircle" aria-hidden="true">→</span>
            </Link>
          </div>
        </nav>
      </article>
      <Footer />
    </>
  );
}
