import { memo, useEffect, useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  Braces,
  Check,
  ChevronRight,
  CircleDot,
  Layers,
  Play,
  Workflow,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../components/ui/tabs";
import type { ExecutionStep, ExecutionTrace } from "../engine/types";
import type { ExecutionClassroomFrame } from "../visualization/executionClassroom";
import type { ParsedValue } from "../visualization/types";
import { buildExecutionStory } from "./executionStory";

interface Props {
  trace: ExecutionTrace;
  frame: ExecutionClassroomFrame;
  steps: ExecutionStep[];
  index: number;
  stale: boolean;
  running: boolean;
  learning: boolean;
  onRun: () => void;
  onExample: () => void;
  onStep: (index: number) => void;
  onClose: () => void;
  onLeave: () => boolean;
}
function Value({ value }: { value: ParsedValue }) {
  if (value.kind === "primitive") return <code>{value.display}</code>;
  return (
    <details className="studio-value">
      <summary>
        {value.kind === "array"
          ? `Array · ${value.items.length} items`
          : `Object · ${value.entries.length} fields`}
      </summary>
      <div>
        {value.kind === "array"
          ? value.items.slice(0, 100).map((item, index) => (
              <div key={index}>
                <span>{index}</span>
                <Value value={item} />
              </div>
            ))
          : value.entries.slice(0, 100).map((item) => (
              <div key={item.key}>
                <span>{item.key}</span>
                <Value value={item.value} />
              </div>
            ))}
      </div>
      {(value.kind === "array" ? value.items.length : value.entries.length) >
        100 && (
        <small>First 100 entries shown. Full value: {value.display}</small>
      )}
    </details>
  );
}
export const RuntimeInspector = memo(function RuntimeInspector(p: Props) {
  const [tab, setTab] = useState("overview");
  const [query, setQuery] = useState("");
  const [advanced, setAdvanced] = useState(false);
  useEffect(() => {
    setTab(p.learning ? "learning" : "overview");
  }, [p.learning]);
  const step = p.steps[p.index];
  const story = buildExecutionStory(step, p.frame);
  const stack = step?.stackFrames ?? step?.stack ?? [];
  const vars = p.frame.trackedVariables.filter((variable) =>
    `${variable.name} ${variable.scope}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const start = Math.max(0, p.index - 8);
  const eventWindow = p.steps.slice(start, p.index + 1);
  const tabs = [
    { id: "overview", label: "Overview", icon: CircleDot },
    { id: "variables", label: "Variables", icon: Braces },
    { id: "stack", label: "Stack", icon: Layers },
    { id: "memory", label: "Memory", icon: Workflow },
    { id: "flow", label: "Flow", icon: ArrowDownRight },
    { id: "learning", label: "Learn", icon: BookOpen },
  ];
  return (
    <section className="studio-inspector" aria-label="Runtime inspector">
      <div className="studio-panel-heading">
        <span>
          <span className="studio-live-dot" /> Runtime inspector
        </span>
        <button
          aria-label="Collapse runtime inspector"
          title="Collapse runtime inspector"
          onClick={p.onClose}
        >
          <X size={15} />
        </button>
      </div>
      {p.stale && (
        <p className="studio-warning" role="status">
          {p.steps.length
            ? "Source changed. This trace belongs to the previous code. Run again to synchronize."
            : "Source changed since the last attempt. Run again to inspect the current code."}
        </p>
      )}
      {p.running && p.steps.length > 0 && (
        <p className="studio-warning" role="status">
          Running program… The previous captured run stays visible until the new
          trace is ready.
        </p>
      )}
      {!p.steps.length ? (
        <div className="studio-welcome">
          <div className="studio-flow-illustration" aria-hidden="true">
            <span>
              <Braces size={20} />
            </span>
            <i />
            <span>
              <Workflow size={20} />
            </span>
            <i />
            <span>
              <Check size={20} />
            </span>
          </div>
          <span className="studio-eyebrow">Make the invisible visible</span>
          <h2>
            Watch your code
            <br />
            come to life.
          </h2>
          <p>
            Follow the logic, meet the variables, and see how each line becomes
            a result.
          </p>
          <button
            className="studio-primary"
            disabled={p.running}
            onClick={p.onRun}
          >
            <Play size={14} />
            {p.running ? "Running your program…" : "Run & Visualize"}
          </button>
          <button
            className="studio-text-button"
            disabled={p.running}
            onClick={p.onExample}
          >
            Try the starter example <ArrowRight size={13} />
          </button>
          <ol>
            <li>
              <b>01</b>
              <span>Write something curious.</span>
            </li>
            <li>
              <b>02</b>
              <span>Run it. Capture its story.</span>
            </li>
            <li>
              <b>03</b>
              <span>Step through every little detail.</span>
            </li>
          </ol>
          {p.trace.error && <div className="studio-error">{p.trace.error}</div>}
        </div>
      ) : (
        <Tabs
          value={tab}
          onValueChange={setTab}
          className="studio-inspector-tabs"
        >
          <TabsList aria-label="Runtime views">
            {tabs.map((item) => (
              <TabsTrigger key={item.id} value={item.id}>
                <item.icon size={13} />
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="overview">
            <div className="studio-inspector-body">
              <div className="studio-event-card">
                <span className="studio-eyebrow">
                  Step {p.index + 1} of {p.steps.length} <i /> Line{" "}
                  {p.frame.lineNumber ?? "—"}
                </span>
                <h2>{story.label}</h2>
                <p>{story.text}</p>
                <code>{p.frame.lineCode || "No source location captured"}</code>
              </div>
              <div className="studio-runtime-stats">
                <span>
                  <b>{p.frame.trackedVariables.length}</b>Variables
                </span>
                <span>
                  <b>{stack.length || "—"}</b>Stack depth
                </span>
                <span>
                  <b>{p.frame.changedVariables.length}</b>Changes
                </span>
              </div>
              <div className="studio-subheading">
                <h3>State changes</h3>
                <button onClick={() => setTab("variables")}>
                  Inspect all <ChevronRight size={12} />
                </button>
              </div>
              {p.frame.changedVariables.length ? (
                p.frame.changedVariables.slice(0, 8).map((variable) => (
                  <div className="studio-change-row" key={variable.id}>
                    <code>{variable.name}</code>
                    <span>
                      {variable.previousValue ?? "not present"}
                      <ArrowRight size={12} />
                      <strong>{variable.currentValue}</strong>
                    </span>
                  </div>
                ))
              ) : (
                <p className="studio-muted">
                  No tracked variable changed in this frame.
                </p>
              )}
              <div className="studio-subheading">
                <h3>Execution Story</h3>
                <span>Trace-derived guidance</span>
              </div>
              <div className="studio-story-list">
                {eventWindow.slice(-4).map((event, offset, events) => {
                  const eventIndex = p.index - events.length + offset + 1;
                  return (
                    <button
                      key={eventIndex}
                      onClick={() => p.onStep(eventIndex)}
                      aria-current={eventIndex === p.index ? "step" : undefined}
                    >
                      <span>{String(eventIndex + 1).padStart(2, "0")}</span>
                      <span>
                        {event.description ||
                          event.explanation ||
                          `Captured line ${event.lineNumber ?? event.line}`}
                        <small>
                          Line {event.lineNumber ?? event.line} ·{" "}
                          {event.eventType?.toLowerCase().replace(/_/g, " ") ||
                            "step"}
                        </small>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </TabsContent>
          <TabsContent value="variables">
            <div className="studio-inspector-body">
              <label className="studio-search">
                <span className="sr-only">Filter variables</span>
                <input
                  placeholder="Find a variable…"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              {vars.slice(0, 100).map((variable) => (
                <article
                  className={`studio-variable ${variable.change !== "unchanged" ? "changed" : ""}`}
                  key={variable.id}
                >
                  <div>
                    <code>{variable.name}</code>
                    <span>
                      {variable.valueType} · {variable.scope}
                    </span>
                  </div>
                  <Value value={variable.parsedValue} />
                  {variable.change !== "unchanged" && (
                    <small>
                      {variable.change}
                      {variable.previousValue !== undefined
                        ? ` · was ${variable.previousValue}`
                        : ""}
                    </small>
                  )}
                </article>
              ))}
              {!vars.length && (
                <p className="studio-muted">
                  No matching variables were captured in this frame.
                </p>
              )}
              {vars.length > 100 && (
                <p className="studio-muted">
                  Showing 100 variables. Filter to narrow the captured state.
                </p>
              )}
            </div>
          </TabsContent>
          <TabsContent value="stack">
            <div className="studio-inspector-body">
              <h3>
                Call stack <small>{stack.length} captured frames</small>
              </h3>
              {stack.map((entry, index) => (
                <details
                  key={`${entry.name}-${index}`}
                  className={`studio-stack-frame ${index === 0 ? "active" : ""}`}
                  open={index === 0}
                >
                  <summary>
                    <Layers size={14} />
                    <code>{entry.name}</code>
                    <span>{index === 0 ? "Active" : `Depth ${index}`}</span>
                  </summary>
                  {entry.locals.map((local, i) => (
                    <div
                      className="studio-change-row"
                      key={`${local.name}-${i}`}
                    >
                      <code>{local.name}</code>
                      <code>{local.value}</code>
                    </div>
                  ))}
                </details>
              ))}
              {!stack.length && (
                <p className="studio-muted">
                  This runtime did not capture a call stack for this frame.
                </p>
              )}
            </div>
          </TabsContent>
          <TabsContent value="memory">
            <div className="studio-inspector-body">
              <h3>Memory relationships</h3>
              <p className="studio-muted">
                Conceptual view of captured values and references. These are not
                physical memory addresses.
              </p>
              {p.frame.memory.heapBlocks.slice(0, 40).map((block) => (
                <details className="studio-memory-block" key={block.id} open>
                  <summary>
                    <Workflow size={14} />
                    {block.title}
                    <small>{block.typeLabel}</small>
                  </summary>
                  <div className="studio-memory-cells">
                    {block.cells.slice(0, 50).map((cell) => (
                      <div
                        key={cell.id}
                        className={
                          cell.diffState === "updated" ? "changed" : ""
                        }
                      >
                        <small>{cell.label}</small>
                        <code>{cell.displayValue}</code>
                      </div>
                    ))}
                  </div>
                  {block.cells.length > 50 && (
                    <p>First 50 captured cells shown.</p>
                  )}
                </details>
              ))}
              {!p.frame.memory.heapBlocks.length && (
                <p className="studio-muted">
                  No heap objects or arrays were captured in this frame.
                  Primitive values are available in Variables.
                </p>
              )}
              {p.frame.memory.pointerLinks.length > 0 && (
                <p className="studio-muted">
                  {p.frame.memory.pointerLinks.length} modeled references in the
                  captured state.
                </p>
              )}
            </div>
          </TabsContent>
          <TabsContent value="flow">
            <div className="studio-inspector-body">
              <h3>Execution flow</h3>
              <p className="studio-muted">
                A window of captured events ending at the selected frame.
              </p>
              <div className="studio-story-list">
                {eventWindow.map((event, index) => (
                  <button
                    key={start + index}
                    onClick={() => p.onStep(start + index)}
                    aria-current={
                      start + index === p.index ? "step" : undefined
                    }
                  >
                    <span>{start + index + 1}</span>
                    <span>
                      {event.eventType?.toLowerCase().replace(/_/g, " ") ||
                        "step"}
                      <small>
                        Line {event.lineNumber ?? event.line} ·{" "}
                        {event.description}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </TabsContent>
          <TabsContent value="learning">
            <div className="studio-inspector-body">
              <span className="studio-eyebrow">Execution Story</span>
              <h2>
                A little clarity,
                <br />
                one step at a time.
              </h2>
              <p className="studio-learning-explanation">{story.text}</p>
              <div className="studio-learning-tip">
                <BookOpen size={17} />
                <p>
                  Pause here. Compare this frame with the previous one. Which
                  value changed, and which source line explains it?
                </p>
              </div>
              <button
                className="studio-text-button"
                onClick={() => setAdvanced(!advanced)}
                aria-expanded={advanced}
              >
                {advanced ? "Hide" : "Show"} technical detail{" "}
                <ChevronRight size={13} />
              </button>
              {advanced && (
                <dl className="studio-definition-list">
                  <dt>Event</dt>
                  <dd>{step?.eventType ?? "Not supplied"}</dd>
                  <dt>Function</dt>
                  <dd>{p.frame.functionName}</dd>
                  <dt>Trace quality</dt>
                  <dd>{p.trace.traceSummary.quality}</dd>
                  <dt>Source</dt>
                  <dd>{step?.traceSource ?? p.trace.traceSummary.source}</dd>
                </dl>
              )}
              <Link
                className="studio-text-button"
                to="/learn"
                onClick={(event) => {
                  if (!p.onLeave()) event.preventDefault();
                }}
              >
                Explore learning resources <ArrowRight size={13} />
              </Link>
            </div>
          </TabsContent>
        </Tabs>
      )}
      {p.trace.traceSummary.quality === "fallback" && (
        <p className="studio-inspector-note">
          Best-effort trace: {p.trace.traceSummary.message}
        </p>
      )}
    </section>
  );
});
