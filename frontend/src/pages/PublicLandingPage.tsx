import { ArrowDown, ArrowRight, ArrowUpRight, Braces, Check, CheckCheck, Code2, Heart, Layers3, Play, Sparkles, Terminal } from "lucide-react";
import { LearningAnswers } from "../seo/GuidePage";
import { memo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { CodePreview } from "../components/landing/CodePreview";
import { InteractiveDemo } from "../components/landing/InteractiveDemo";
import { PublicFooter, PublicNavbar } from "../components/landing/PublicNavigation";
import { ContinueLearning } from "../components/landing/ContinueLearning";
import { useExampleLibrary } from "../components/landing/exampleLibrary";
import { features, languages, learningTools, popularExamples } from "../config/landingContent";
import { EVENT_LOOP_CODE, playgroundLink } from "../config/playgroundLinks";
import "../styles/landing.css";

function SectionHeading({ eyebrow, title, accent, children }: { eyebrow?: string; title: string; accent: string; children: string }) {
  return <div className="landing-section-heading">{eyebrow && <span className="section-eyebrow">{eyebrow}</span>}<h2>{title} <span className="gradient-text">{accent}</span></h2><p>{children}</p></div>;
}

const HeroSection = memo(function HeroSection() {
  return (
    <section className="landing-hero" aria-labelledby="hero-heading">
      <div className="hero-glow" aria-hidden="true" />
      <div className="landing-container hero-content">
        <span className="eyebrow-pill hero-pill"><span className="status-dot" /> AlgoLoom | Interactive Code Visualizer <ArrowUpRight size={12} /></span>
        <h1 id="hero-heading">Understand Code.<br /><span className="gradient-text">Visualize Logic.</span><br />Build Better Software.</h1>
        <p className="hero-description">AlgoLoom turns code execution into visual learning. Follow program state, explore algorithms, and understand data structures in one connected workspace.</p>
        <div className="hero-actions"><Link className="landing-button primary" to={playgroundLink()}><Play size={15} /> Open Playground <ArrowRight size={15} /></Link><Link className="landing-button secondary" to="/algorithms">Explore Algorithms <ArrowUpRight size={15} /></Link></div>
        <div className="hero-notes"><span><Check size={13} /> Five languages</span><span><Check size={13} /> Learn at your pace</span><span><Check size={13} /> Open source</span></div>
        <CodePreview code={EVENT_LOOP_CODE} filename="a-little-clarity.js" language="JavaScript" activeLine={5} className="hero-editor">
          <div className="hero-console"><span><Terminal size={13} /> Expected output</span><div><span>Start</span><span>End</span><span className="syntax-keyword">Promise</span><span className="syntax-string">Timer</span></div><span className="hero-console-status"><CheckCheck size={13} /> Event loop, in order</span></div>
          <div className="editor-status"><span><span className="status-dot" /> A look inside JavaScript</span><span>UTF-8 <span className="status-divider">|</span> JavaScript</span></div>
        </CodePreview>
        <a href="#live-demo" className="hero-scroll">A little code. A lot of clarity. <ArrowDown size={13} /></a>
      </div>
    </section>
  );
});

const LanguageExplorer = memo(function LanguageExplorer() {
  return (
    <section id="languages" className="language-section landing-section" aria-label="Programming language explorer">
      <div className="landing-container">
        <SectionHeading eyebrow="Different syntax. Shared understanding." title={`${languages.length} Languages.`} accent="Deep Understanding.">Explore the execution behind the code you already know. Find your language. Follow your curiosity.</SectionHeading>
        <Tabs defaultValue="javascript" className="language-tabs">
          <TabsList aria-label="Programming languages" className="language-tab-list">{languages.map((language) => <TabsTrigger key={language.id} value={language.id} className="language-tab"><span className={`language-tab-mark accent-${language.accent}`}>{language.mark}</span>{language.label}</TabsTrigger>)}</TabsList>
          {languages.map((language) => <TabsContent key={language.id} value={language.id} className="language-tab-content">
            <div className="language-panel">
              <div className="language-info"><span className={`language-large-mark accent-${language.accent}`}>{language.mark}</span><span className="section-eyebrow">{language.label} explorer</span><h3>{language.title}</h3><p>{language.description}</p><ul>{language.concepts.map((concept, index) => <li key={concept}><span>0{index + 1}</span>{concept}<Check size={13} /></li>)}</ul><Link to={playgroundLink(language.id)} className="text-link">Explore {language.label} <ArrowRight size={15} /></Link><small>Trace detail depends on program and runtime support.</small></div>
              <CodePreview code={language.code} filename={language.filename} language={language.label}><div className="editor-status"><span><span className="status-dot" /> {language.runtime}</span><span>Learn by doing <Code2 size={12} /></span></div></CodePreview>
            </div>
          </TabsContent>)}
        </Tabs>
      </div>
    </section>
  );
});

const ToolDirectories = memo(function ToolDirectories() {
  const directories = [
    { id: "visualizers", title: "Explore Code Visualizers", description: "See what happens between the lines.", icon: Layers3, suffix: "Visualizer", detail: "Execution & variables" },
    { id: "compilers", title: "Free Online Code Compilers", description: "From an idea to a running program.", icon: Terminal, suffix: "Compiler", detail: "" },
    { id: "playgrounds", title: "Step-by-Step Code Playgrounds", description: "A space to try, trace, and understand.", icon: Braces, suffix: "Playground", detail: "Code · run · trace" },
  ];
  return <section className="tool-directories landing-section"><div className="landing-container">{directories.map((directory) => <div id={directory.id} key={directory.id} className="tool-directory"><div className="directory-heading"><div className="directory-icon"><directory.icon size={18} /></div><div><h2>{directory.title}</h2><p>{directory.description}</p></div><span className="directory-label">{languages.length} languages</span></div><div className="directory-grid">{languages.map((language) => <Link key={language.id} to={playgroundLink(language.id, undefined, directory.id === "compilers" ? "run" : undefined)} className="directory-card"><span className={`language-mini-mark accent-${language.accent}`}>{language.mark}</span><span><strong>{language.label} {directory.suffix}</strong><small>{directory.detail || language.runtime}</small></span><ArrowUpRight size={13} /></Link>)}</div></div>)}<p className="directory-note">Your languages, together in one workspace. Sign in to run code and save your work.</p></div></section>;
});

// Session restoration changes auth loading state without changing the owner.
// Avoid rerendering the code previews and tab layout for those context updates.
const LandingContent = memo(function LandingContent({ userId }: { userId?: string }) {
  const library = useExampleLibrary(userId);
  return (
    <div className="public-site">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <PublicNavbar />
      <main id="main-content" tabIndex={-1}>
        <HeroSection />
        <InteractiveDemo onRun={() => library.record("factorial")} />
        <section id="popular" className="popular-section" aria-labelledby="popular-heading"><div className="landing-container"><div className="section-row"><h2 id="popular-heading"><Sparkles size={17} /> Popular Visualizations</h2><Link className="text-link" to="/algorithms">View all <ArrowRight size={13} /></Link></div><div className="popular-grid">{popularExamples.map((example) => <article key={example.id} className={`popular-card accent-${example.accent}`}><div className="popular-card-top"><example.icon size={20} /><button type="button" className="favorite-button" aria-label={`${library.favorites.includes(example.id) ? "Remove" : "Save"} ${example.title} ${library.favorites.includes(example.id) ? "from" : "to"} favorites`} aria-pressed={library.favorites.includes(example.id)} onClick={() => library.toggleFavorite(example.id)}><Heart size={15} fill={library.favorites.includes(example.id) ? "currentColor" : "none"} /></button></div><span className="card-category">{example.category}</span><h3>{example.title}</h3><p>{example.description}</p><Link to={example.href} className="text-link" onClick={() => library.record(example.id)}>Run this example <ArrowRight size={13} /></Link></article>)}</div></div></section>
        <section className="features-section landing-section" id="features"><div className="landing-container"><SectionHeading eyebrow="Less guessing. More understanding." title="Everything You Need to" accent="Understand Code">More than a code runner — an interactive learning environment that reveals how programming really works.</SectionHeading><div className="feature-grid">{features.map((feature) => <article className="feature-card" key={feature.title}><span className={`feature-icon accent-${feature.accent}`}><feature.icon size={19} /></span><h3>{feature.title}</h3><p>{feature.description}</p>{feature.href.startsWith("#") ? <a href={feature.href} aria-label={`Explore ${feature.title}`} className="feature-card-link"><ArrowUpRight size={16} /></a> : <Link to={feature.href} aria-label={`Explore ${feature.title}`} className="feature-card-link"><ArrowUpRight size={16} /></Link>}</article>)}</div></div></section>
        <LanguageExplorer />
        <section className="learning-tools" aria-label="Explore learning tools"><div className="landing-container learning-grid">{learningTools.map((tool) => <Link key={tool.title} to={tool.href} className="learning-card"><span className={`feature-icon accent-${tool.accent}`}><tool.icon size={20} /></span><div><h2>{tool.title}</h2><p>{tool.description}</p></div><ArrowUpRight size={16} /></Link>)}</div></section>
        <ToolDirectories />
        <LearningAnswers />
        <ContinueLearning recent={library.recent} favorites={library.favorites} />
      </main>
      <PublicFooter />
    </div>
  );
});

export function PublicLandingPage() {
  const { user } = useAuth();
  return <LandingContent userId={user?.id} />;
}
