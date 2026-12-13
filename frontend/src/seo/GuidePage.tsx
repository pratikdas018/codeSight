import { Link, useLocation } from "react-router-dom";
import {
  PublicFooter,
  PublicNavbar,
} from "../components/landing/PublicNavigation";
import { answers, pageBreadcrumbs, publicPageByPath, publicPages, SOURCE_URL } from "./catalog";
import "../styles/landing.css";
import "./guides.css";

export function LearningAnswers() {
  return (
    <section
      className="seo-answers landing-container"
      aria-labelledby="about-algoloom"
    >
      <h2 id="about-algoloom">Learn programming with AlgoLoom</h2>
      {answers.map((a) => (
        <section key={a.heading}>
          <h3>{a.heading}</h3>
          <p>{a.text}</p>
        </section>
      ))}
      <Link to="/learn" className="text-link">
        Explore learning guides and examples →
      </Link>
      <nav className="seo-guide-links" aria-label="Explore AlgoLoom">
        {[
          ["/about", "About AlgoLoom and its source"],
          ["/learn/javascript", "JavaScript code visualizer"],
          ["/learn/python", "Python code visualizer"],
          ["/learn/playground", "Coding playground and execution traces"],
          ["/learn/data-structures", "Data structure visualization guides"],
          ["/learn/tools/big-o", "Big-O complexity explorer"],
        ].map(([path, label]) => <Link key={path} to={path}>{label}</Link>)}
      </nav>
    </section>
  );
}

export function AlgorithmGuideLinks() {
  return (
    <section className="seo-answers landing-container">
      <h2>Algorithm guides and worked examples</h2>
      <p>
        Read the assumptions, pseudocode, and complexity behind each
        visualization.
      </p>
      <nav aria-label="Algorithm guides" className="seo-guide-links">
        {publicPages
          .filter((p) => p.path.startsWith("/learn/algorithms/"))
          .map((p) => (
            <Link key={p.path} to={p.path}>
              {p.heading.replace(", step by step", "")}
            </Link>
          ))}
      </nav>
    </section>
  );
}

export function NotFoundPage() {
  return (
    <main className="seo-guide">
      <p className="section-eyebrow">404 · Page not found</p>
      <h1>This page does not exist.</h1>
      <p>
        Explore a verified learning guide or return to the AlgoLoom homepage.
      </p>
      <Link to="/">AlgoLoom home</Link> ·{" "}
      <Link to="/learn">Learning guides</Link>
    </main>
  );
}

export function GuidePage() {
  const { pathname } = useLocation();
  const page = publicPageByPath.get(pathname.replace(/\/+$/, "") || "/");
  if (!page) return <NotFoundPage />;
  return (
    <div className="public-site">
      <a className="skip-link" href="#guide-content">
        Skip to content
      </a>
      <PublicNavbar />
      <main id="guide-content" className="seo-guide" tabIndex={-1}>
        <nav aria-label="Breadcrumb">
          {pageBreadcrumbs(page).map((crumb, index, all) => <span key={crumb.path}>
            {index > 0 && <span aria-hidden="true"> / </span>}
            {index === all.length - 1 ? <span aria-current="page">{crumb.name}</span> : <Link to={crumb.path}>{crumb.name}</Link>}
          </span>)}
        </nav>
        <header>
          <p className="section-eyebrow">Learn · Experiment · Understand</p>
          <h1>{page.heading}</h1>
          <p className="seo-guide-lead">{page.description}</p>
          {page.action && (
            <Link className="landing-button primary" to={page.action.href}>
              {page.action.label} →
            </Link>
          )}
        </header>
        {page.sections.map((s) => (
          <section key={s.heading}>
            <h2>{s.heading}</h2>
            <p>{s.text}</p>
            {s.items && (
              <ol>
                {s.items.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ol>
            )}
            {s.code && (
              <pre tabIndex={0} aria-label={`${s.heading} code`}>
                <code>{s.code}</code>
              </pre>
            )}
            {s.table && <div className="seo-table-scroll" role="region" aria-label={s.table.caption} tabIndex={0}>
              <table>
                <caption>{s.table.caption}</caption>
                <thead><tr>{s.table.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
                <tbody>{s.table.rows.map((row, index) => <tr key={index}>{row.map((cell, i) => i === 0 ? <th scope="row" key={i}>{cell}</th> : <td key={i}>{cell}</td>)}</tr>)}</tbody>
              </table>
            </div>}
            {s.links && <ul className="seo-reference-links">{s.links.map((link) => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}</ul>}
          </section>
        ))}
        {!!page.related?.length && (
          <section>
            <h2>Continue exploring</h2>
            <nav className="seo-guide-links" aria-label="Related guides">
              {page.related.map((path) => (
                <Link key={path} to={path}>
                  {publicPageByPath.get(path)?.heading ?? path}
                </Link>
              ))}
            </nav>
          </section>
        )}
        <p className="seo-guide-source">
          Implementation and examples:{" "}
          <a href={SOURCE_URL}>AlgoLoom on GitHub</a>. Guides describe the
          current educational models; costs and trace support depend on their
          stated assumptions.
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}
