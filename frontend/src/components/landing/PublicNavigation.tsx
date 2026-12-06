import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, GitFork, Menu, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { CodeSightLogo } from "../CodeSightLogo";
import { ThemeSwitcher } from "../ThemeSwitcher";
import { useAuth } from "../../hooks/useAuth";
import { languages, resourceLinks } from "../../config/landingContent";
import { playgroundLink } from "../../config/playgroundLinks";

const navigation = [
  ["Playground", playgroundLink()], ["Compiler", playgroundLink("javascript", undefined, "run")],
  ["Algorithms", "/algorithms"], ["Data Structures", "/data-structures"],
] as const;

export function PublicNavbar() {
  const { user } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const resourcesRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => { setOpen(false); if (resourcesRef.current) resourcesRef.current.open = false; }, [location.key]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (open) { setOpen(false); toggleRef.current?.focus(); }
      if (resourcesRef.current?.open) {
        resourcesRef.current.open = false;
        resourcesRef.current.querySelector("summary")?.focus();
      }
    };
    const onOutside = (event: PointerEvent) => {
      if (resourcesRef.current && !resourcesRef.current.contains(event.target as Node)) resourcesRef.current.open = false;
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onOutside);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onOutside); };
  }, [open]);
  return (
    <header className="public-header">
      <div className="landing-container public-navbar">
        <Link to="/" aria-label="AlgoLoom home" className="public-brand"><CodeSightLogo compact /></Link>
        <nav className="desktop-navigation" aria-label="Main navigation">
          {navigation.map(([label, href]) => <Link key={label} to={href}>{label}</Link>)}
          <details ref={resourcesRef} className="resources-dropdown"><summary>Resources <ChevronDown size={13} /></summary>
            <div className="resources-menu">{resourceLinks.map(({ label, href }) => href.startsWith("https")
              ? <a key={label} href={href} target="_blank" rel="noreferrer">{label}</a> : <Link key={label} to={href}>{label}</Link>)}</div>
          </details>
        </nav>
        <div className="navbar-actions">
          <div id="theme-controls"><ThemeSwitcher /></div>
          {!user && <Link to="/?auth=1" className="navbar-signin">Sign in</Link>}
          <Link className="landing-button primary navbar-editor" to={playgroundLink()}>Open Editor <ArrowRight size={14} /></Link>
          <button ref={toggleRef} type="button" className="mobile-menu-toggle" aria-controls="mobile-navigation" aria-expanded={open} aria-label={open ? "Close navigation" : "Open navigation"} onClick={() => setOpen(!open)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
        </div>
      </div>
      <nav id="mobile-navigation" className="mobile-navigation" aria-label="Mobile navigation" hidden={!open}>
        {navigation.map(([label, href]) => <Link key={label} to={href} onClick={() => setOpen(false)}>{label}<ArrowRight size={15} /></Link>)}
        {resourceLinks.map(({ label, href }) => href.startsWith("https") ? <a key={label} href={href} target="_blank" rel="noreferrer">{label}<GitFork size={15} /></a> : <Link key={label} to={href} onClick={() => setOpen(false)}>{label}<ArrowRight size={15} /></Link>)}
        <Link to={user ? "/playground" : "/?auth=1"} onClick={() => setOpen(false)}>{user ? "Your workspace" : "Sign in to your workspace"}<ArrowRight size={15} /></Link>
      </nav>
    </header>
  );
}

export function PublicFooter() {
  const groups = [
    { title: "Visualizers", links: [{ label: "Algorithm studio", href: "/algorithms" }, { label: "Binary Search", href: "/algorithms?category=searching&algorithm=binary-search" }, { label: "Bubble Sort", href: "/algorithms?category=sorting&algorithm=bubble-sort" }, { label: "Recursion", href: playgroundLink("javascript", "factorial") }, { label: "Data structures", href: "/data-structures" }] },
    { title: "Playgrounds", links: languages.map((language) => ({ label: `${language.label} Playground`, href: playgroundLink(language.id) })) },
    { title: "Online compilers", links: languages.map((language) => ({ label: `${language.label} Compiler`, href: playgroundLink(language.id, undefined, "run") })) },
    { title: "Resources", links: [...resourceLinks, { label: "Feedback", href: "/playground?panel=feedback" }] },
  ];
  return (
    <footer className="public-footer">
      <div className="landing-container">
        <div className="footer-top">
          <div className="footer-brand"><Link to="/" aria-label="AlgoLoom home"><CodeSightLogo compact /></Link><p>A little less mystery.<br />A lot more understanding.</p><span>Understand code. Visualize logic.<br />Build better software.</span></div>
          {groups.map((group) => <nav aria-label={`Footer ${group.title}`} key={group.title}><h2>{group.title}</h2>{group.links.map(({ label, href }) => href.startsWith("https") ? <a key={label} href={href} target="_blank" rel="noreferrer">{label}</a> : <Link key={label} to={href}>{label}</Link>)}</nav>)}
        </div>
        <div className="footer-bottom"><p>© {new Date().getFullYear()} AlgoLoom. Made for curious minds.</p><div><a href="https://github.com/pratikdas018/codeSight" target="_blank" rel="noreferrer"><GitFork size={15} /> GitHub repository</a><Link to="/playground?panel=feedback">Feedback <ArrowRight size={13} /></Link></div></div>
      </div>
    </footer>
  );
}
