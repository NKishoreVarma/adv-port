import { Link } from "react-router-dom";
import { PROFILE } from "../data/profile";
import { SectionLabel } from "../components/Primitives";
import Footer from "../components/Footer";
import "../styles/project.scss";

export default function ChangelogPage() {
  return (
    <>
      <section className="changelog container" aria-labelledby="changelog-heading">
        <div className="changelog__head">
          <SectionLabel>Changelog</SectionLabel>
          <h1 id="changelog-heading" className="changelog__title text-h1">
            Portfolio releases &amp; system updates
          </h1>
          <p className="text-body u-muted" style={{ maxWidth: "38rem" }}>
            Chronological log of shipped projects, experimental architectures, and interactive builds by {PROFILE.fullName}.
          </p>
        </div>

        <ul className="changelog__list">
          {PROFILE.changelog.map((item) => (
            <li key={item.title}>
              <Link to={item.href} className="row row--link" data-cursor="OPEN">
                <span className="text-mono-label u-muted" style={{ minWidth: "5.8rem" }}>
                  {item.date}
                </span>
                <span className="row__label text-body">{item.title}</span>
                <span className="row__note text-caption">{item.summary}</span>
                <span className="row__line" aria-hidden="true" />
                <span className="row__tags">
                  <span className="chip row__tag text-tag">{item.tag}</span>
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
