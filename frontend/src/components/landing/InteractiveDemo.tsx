import { useEffect, useState } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../ui/button";
import { FACTORIAL_CODE, playgroundLink } from "../../config/playgroundLinks";
import { CodePreview } from "./CodePreview";
import { factorialTrace } from "./demoTrace";

export function InteractiveDemo({ onRun }: { onRun: () => void }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const current = factorialTrace[index];
  const last = factorialTrace.length - 1;
  const complete = index === last;
  useEffect(() => {
    if (!playing || complete) return;
    const timer = window.setTimeout(() => setIndex((value) => Math.min(value + 1, last)), 1000);
    return () => window.clearTimeout(timer);
  }, [playing, complete, index, last]);
  const run = () => { setIndex(1); setPlaying(true); onRun(); };
  const move = (offset: number) => { setPlaying(false); setIndex((value) => Math.max(0, Math.min(last, value + offset))); };
  return (
    <section id="live-demo" className="demo-section" aria-labelledby="demo-heading">
      <div className="landing-container demo-layout">
        <div className="demo-controls">
          <span className="eyebrow-pill"><Zap size={12} /> Zero setup required</span>
          <h2 id="demo-heading">Step through code<br /><span className="gradient-text">instantly.</span></h2>
          <p>Watch each call. Follow every return. Turn “why does this work?” into “now I see it.”</p>
          <Button onClick={run} className="demo-run"><Play size={14} /> Run Visualization <ArrowRight size={14} /></Button>
          <div className="demo-transport">
            <Button variant="secondary" size="icon" onClick={() => move(-1)} disabled={index === 0} aria-label="Previous step"><ChevronLeft size={17} /></Button>
            <Button variant="secondary" onClick={() => {
              if (complete) { run(); return; }
              if (index === 0) { setIndex(1); onRun(); }
              setPlaying((value) => !value);
            }} aria-label={playing && !complete ? "Pause demo" : "Play demo"}>{playing && !complete ? <Pause size={14} /> : <Play size={14} />}{playing && !complete ? "Pause" : "Play"}</Button>
            <Button variant="secondary" size="icon" onClick={() => move(1)} disabled={complete} aria-label="Next step"><ChevronRight size={17} /></Button>
            <Button variant="ghost" size="icon" onClick={() => { setPlaying(false); setIndex(0); }} aria-label="Reset demo"><RotateCcw size={15} /></Button>
          </div>
          <div className="demo-explanation">
            <div><span>EXECUTION PREVIEW</span><span data-testid="demo-step">Step {index} / {last}</span></div>
            <progress max={last} value={index} aria-label="Execution progress" />
            <p aria-live="polite" aria-atomic="true">{current.explanation}</p>
            <span className="demo-state">{complete ? <Check size={12} /> : <span className="status-dot" />}{complete ? "Completed" : playing ? "Running" : index ? "Paused" : "Ready to explore"}</span>
          </div>
          <Link to={playgroundLink("javascript", "factorial")} className="text-link">Open this example in Playground <ArrowRight size={14} /></Link>
        </div>
        <CodePreview code={FACTORIAL_CODE} filename="recursion-demo.js" language="JavaScript" activeLine={current.line} className="demo-editor">
          <div className="demo-inspector">
            <div className="demo-stack"><h3>Call stack <span>{current.stack.length} frames</span></h3><div className="stack-frames">{current.stack.length ? [...current.stack].reverse().map((n) => <div key={n}><GitFrame />factorial({n})<span>n = {n}</span></div>) : <p>{complete ? "All calls returned" : "No active calls"}</p>}</div></div>
            <div className="demo-output"><h3>Console output <span>{complete ? "Finished" : "Waiting"}</span></h3><output data-testid="demo-output" aria-live="polite">{current.output.length ? <><span className="console-prompt">›</span> {current.output.join("\n")}</> : <span className="output-placeholder">{current.result !== null ? `Returning ${current.result}…` : "Output appears here"}</span>}</output></div>
          </div>
          <div className="editor-status"><span><span className="status-dot" /> {complete ? "Execution complete" : current.line ? `Line ${current.line} · ${playing ? "Running" : "Paused"}` : "Ready"}</span><span>factorial(4) → 24</span></div>
        </CodePreview>
      </div>
    </section>
  );
}

function GitFrame() { return <span className="stack-frame-icon" aria-hidden="true">↳</span>; }
