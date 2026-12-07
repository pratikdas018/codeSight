import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  Maximize2,
  Terminal,
  Trash2,
} from "lucide-react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../components/ui/tabs";
import type {
  ExecutionDiagnostic,
  ExecutionStep,
  ExecutionTrace,
} from "../engine/types";
interface Props {
  stale?: boolean;
  trace: ExecutionTrace;
  step: ExecutionStep | null;
  stdin: string;
  onInput: (value: string) => void;
  initialTab?: string;
  onClose: () => void;
  onMaximize: () => void;
  onDiagnostic: (diagnostic: ExecutionDiagnostic) => void;
}
export function ConsolePanel(p: Props) {
  const [tab, setTab] = useState(p.initialTab || "console");
  const [filter, setFilter] = useState("");
  const [cleared, setCleared] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  const autoScroll = useRef(true);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    [],
  );
  useEffect(() => {
    if (p.initialTab) setTab(p.initialTab);
  }, [p.initialTab]);
  const captured =
    p.step &&
    (Array.isArray(p.step.stdout)
      ? p.step.stdout
      : Array.isArray(p.step.output)
        ? p.step.output
        : null);
  const frames = p.trace.traceFrames.length
    ? p.trace.traceFrames
    : p.trace.steps;
  const isFinalStep = p.step && p.step === frames[frames.length - 1];
  const finalOutput = p.trace.output || p.trace.outputLines.join("\n");
  const output = isFinalStep
    ? finalOutput
    : captured
      ? captured.join("\n")
      : finalOutput;
  const shown = cleared === p.trace.executionId ? "" : output;
  const stderr = [
    p.trace.phases.compile?.stderr,
    p.trace.phases.run?.stderr,
    p.trace.error,
  ]
    .filter((value, index, values) => value && values.indexOf(value) === index)
    .join("\n");
  useEffect(() => {
    if (scroll.current && autoScroll.current)
      scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [shown, tab]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };
  return (
    <section className="studio-console" aria-label="Program console">
      <Tabs value={tab} onValueChange={setTab}>
        <div className="studio-console-heading">
          <TabsList aria-label="Console views">
            <TabsTrigger value="console">
              <Terminal size={13} />
              Console
            </TabsTrigger>
            <TabsTrigger value="input">
              Input{p.stdin ? <span className="studio-live-dot" /> : null}
            </TabsTrigger>
            <TabsTrigger value="problems">
              Problems
              {p.trace.diagnostics.length ? (
                <b>{p.trace.diagnostics.length}</b>
              ) : null}
            </TabsTrigger>
            <TabsTrigger value="details">Details</TabsTrigger>
          </TabsList>
          <div className="studio-console-actions">
            <button
              aria-label="Copy output"
              title={copied ? "Copied" : "Copy output"}
              onClick={() => void copy()}
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
            </button>
            <button
              aria-label="Clear displayed output"
              title="Clear displayed output"
              onClick={() => setCleared(p.trace.executionId)}
            >
              <Trash2 size={13} />
            </button>
            <button
              aria-label="Maximize console"
              title="Maximize console"
              onClick={p.onMaximize}
            >
              <Maximize2 size={13} />
            </button>
            <button
              aria-label="Collapse console"
              title="Collapse console"
              onClick={p.onClose}
            >
              <ChevronDown size={14} />
            </button>
          </div>
        </div>
        <TabsContent value="console">
          <div className="studio-console-meta">
            <span>
              {p.stale
                ? "Previous run output ? source has changed"
                : isFinalStep
                  ? "Final runtime output · execution complete"
                  : captured
                    ? "Output captured at selected trace step"
                    : "Final runtime output · not attributed to individual steps"}
            </span>
            <input
              aria-label="Filter console output"
              placeholder="Filter output…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          <div
            ref={scroll}
            className="studio-console-output"
            onScroll={() => {
              if (scroll.current)
                autoScroll.current =
                  scroll.current.scrollHeight -
                    scroll.current.scrollTop -
                    scroll.current.clientHeight <
                  24;
            }}
          >
            <pre>
              {shown
                ? shown
                    .slice(0, 200000)
                    .split("\n")
                    .filter((line) =>
                      line.toLowerCase().includes(filter.toLowerCase()),
                    )
                    .join("\n")
                : "Your program’s output will appear here."}
            </pre>
            {shown.length > 200000 && (
              <p>
                Display limited to 200,000 characters. Copy output to access the
                full captured text.
              </p>
            )}
            {stderr && (
              <pre className="studio-stderr">
                <strong>Standard error / runtime diagnostics</strong>
                {"\n"}
                {stderr.slice(0, 100000)}
              </pre>
            )}
          </div>
        </TabsContent>
        <TabsContent value="input">
          <label className="studio-input-label" htmlFor="studio-stdin">
            Standard input · sent with the next run
          </label>
          <textarea
            id="studio-stdin"
            value={p.stdin}
            onChange={(e) => p.onInput(e.target.value)}
            placeholder={
              "One value per line, as your program expects.\nExample: 5\n10 20 30 40 50"
            }
            spellCheck={false}
          />
        </TabsContent>
        <TabsContent value="problems">
          <div className="studio-console-output">
            {p.trace.diagnostics.length ? (
              p.trace.diagnostics.map((diagnostic, index) => (
                <button
                  className="studio-problem"
                  key={index}
                  onClick={() => p.onDiagnostic(diagnostic)}
                >
                  <b>
                    {diagnostic.severity}
                    {diagnostic.line ? ` · Line ${diagnostic.line}` : ""}
                  </b>
                  <span>{diagnostic.summary}</span>
                  <small>{diagnostic.detail}</small>
                </button>
              ))
            ) : (
              <p>
                {p.trace.error ||
                  "No runtime diagnostics captured. Editor language diagnostics appear directly in the code."}
              </p>
            )}
          </div>
        </TabsContent>
        <TabsContent value="details">
          <div className="studio-console-output">
            <dl className="studio-definition-list">
              <dt>Execution</dt>
              <dd>
                {p.trace.startedAt &&
                (p.trace.steps.length || p.trace.error || p.trace.output)
                  ? p.trace.status.replace(/_/g, " ")
                  : "Not run"}
              </dd>
              <dt>Duration</dt>
              <dd>
                {p.trace.executionTime
                  ? `${p.trace.executionTime} ms`
                  : "Not reported"}
              </dd>
              <dt>Trace</dt>
              <dd>
                {p.trace.traceSummary.frameCount} frames ·{" "}
                {p.trace.traceSummary.quality}
              </dd>
              <dt>Input</dt>
              <dd>
                {p.trace.stdin.provided
                  ? `${p.trace.stdin.lineCount} lines sent`
                  : "No input sent"}
              </dd>
              <dt>Peak memory</dt>
              <dd>
                {p.trace.metrics.peakMemoryKb == null
                  ? "Not reported by runtime"
                  : `${p.trace.metrics.peakMemoryKb} KB`}
              </dd>
            </dl>
            {p.trace.traceSummary.error && (
              <p className="studio-stderr">{p.trace.traceSummary.error}</p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </section>
  );
}
