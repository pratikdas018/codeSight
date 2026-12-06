import { useEffect, useRef, useState } from "react";
import { ArrowRight, Clock3, Heart, RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { popularExamples } from "../../config/landingContent";
import { playgroundLink } from "../../config/playgroundLinks";
import type { ExecutionHistoryRecord } from "../../utils/types";

interface Props { recent: { id: string; at: number }[]; favorites: string[] }

export function ContinueLearning({ recent, favorites }: Props) {
  const { user, isLoading } = useAuth();
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [remote, setRemote] = useState<{ owner: string; status: "loading" | "ready" | "error"; records: ExecutionHistoryRecord[] } | null>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setVisible(true); observer.disconnect(); } }, { rootMargin: "200px" });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!visible || !user) return;
    let active = true;
    const owner = user.id;
    setRemote({ owner, status: "loading", records: [] });
    void import("../../services/historyService").then(({ listExecutionHistory }) => listExecutionHistory(owner, 4)).then((records) => {
      if (active) setRemote({ owner, status: "ready", records });
    }).catch(() => { if (active) setRemote({ owner, status: "error", records: [] }); });
    return () => { active = false; };
  }, [visible, user?.id, attempt]);
  const owned = user && remote?.owner === user.id ? remote : null;
  return (
    <section ref={ref} className="continue-section" aria-labelledby="continue-heading">
      <div className="landing-container">
        <div className="section-row"><h2 id="continue-heading">Continue where you left off</h2><span>A little progress, every day.</span></div>
        <div className="continue-grid">
          <article className="continue-card"><h3><Clock3 size={17} /> Recent Visualizations</h3>
            {isLoading || (user && (!owned || owned.status === "loading")) ? <p role="status">Loading your recent activity…</p>
              : owned?.status === "error" ? <div><p>We couldn’t load your recent runs.</p><button type="button" onClick={() => setAttempt((value) => value + 1)} className="text-link"><RotateCcw size={13} /> Try again</button></div>
              : owned?.records.length ? <ul>{owned.records.map((record) => <li key={record.id}><Link to={`/playground?language=${record.codeSnippet.language}&history=${encodeURIComponent(record.id)}`}><span>{record.codeSnippet.title}</span><span>{record.codeSnippet.language} <ArrowRight size={12} /></span></Link></li>)}</ul>
              : !user && recent.length ? <ul>{recent.map(({ id }) => { const example = popularExamples.find((item) => item.id === id); return example ? <li key={id}><Link to={example.href}>{example.title}<span>Continue <ArrowRight size={12} /></span></Link></li> : null; })}</ul>
              : <div><p>Your next “aha” moment starts with a first run.</p><Link to={playgroundLink()} className="text-link">Explore the Playground <ArrowRight size={13} /></Link></div>}
          </article>
          <article className="continue-card"><h3><Heart size={17} /> Favorite Examples</h3>{favorites.length ? <ul>{favorites.map((id) => { const example = popularExamples.find((item) => item.id === id); return example ? <li key={id}><Link to={example.href}>{example.title}<ArrowRight size={13} /></Link></li> : null; })}</ul> : <div><p>Found something that clicks? Save it with the heart on an example above.</p><a href="#popular" className="text-link">Find an example <ArrowRight size={13} /></a></div>}<span className="storage-note">Public example favorites are saved in this browser.</span></article>
        </div>
      </div>
    </section>
  );
}
