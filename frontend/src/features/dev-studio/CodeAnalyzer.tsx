import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { complexitySamples } from "./examples";
import { analyzeCode, type Evidence } from "./analyzer";
import { CopyButton } from "./shared";
import { createDevStudioDraft } from "../../config/devStudioDraft";
import type { GrowthId } from "./math";
export function CodeAnalyzer({
  onGrowth,
}: {
  onGrowth: (id: GrowthId) => void;
}) {
  const [source, setSource] = useState(complexitySamples["Binary Search"]),
    [selected, setSelected] = useState<Evidence | null>(null),
    [example, setExample] = useState("Binary Search");
  const analysis = useMemo(() => analyzeCode(source), [source]),
    editor = useRef<HTMLTextAreaElement>(null),
    navigate = useNavigate();
  function inspect(e: Evidence) {
    setSelected(e);
    const lines = source.split("\n"),
      start = lines.slice(0, e.line - 1).reduce((n, s) => n + s.length + 1, 0),
      end = lines.slice(0, e.endLine).join("\n").length;
    editor.current?.focus();
    editor.current?.setSelectionRange(start, end);
    if (editor.current)
      editor.current.scrollTop = Math.max(0, (e.line - 3) * 24);
  }
  return (
    <div className="dev-tool">
      <div className="dev-tool-heading">
        <div>
          <span className="dev-eyebrow">04 / READ BETWEEN THE LINES</span>
          <h2>Understand the work behind the code.</h2>
          <p>Code Insight · syntax evidence, transparent assumptions.</p>
        </div>
        <label>
          Example program
          <select
            aria-label="Analysis example"
            value={example}
            onChange={(e) => {
              setExample(e.target.value);
              setSource(complexitySamples[e.target.value]);
              setSelected(null);
            }}
          >
            <option value="" disabled>
              Custom source
            </option>
            {Object.keys(complexitySamples).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="dev-split dev-analysis-split">
        <section className="dev-stage">
          <div className="dev-stage-label">
            <span>
              untitled.js <small> · JavaScript</small>
            </span>
            <div className="dev-inline">
              <span>{source.split("\n").length} lines</span>
              <CopyButton text={source} />
            </div>
          </div>
          <textarea
            ref={editor}
            aria-label="JavaScript source"
            spellCheck={false}
            className="dev-code-editor"
            maxLength={20000}
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setExample("");
              setSelected(null);
            }}
          />
          <div className="dev-stage-label">
            <span>CODE INSIGHT</span>
            <span>
              {selected
                ? `Lines ${selected.line}–${selected.endLine}`
                : "Select evidence in the inspector"}
            </span>
          </div>
          <div className="dev-evidence-preview">
            {selected ? (
              <>
                <strong>{selected.kind}</strong>
                <p>{selected.detail}</p>
                <pre>
                  {source
                    .split("\n")
                    .slice(selected.line - 1, selected.endLine)
                    .map((line, i) => `${selected.line + i}  ${line}`)
                    .join("\n")}
                </pre>
              </>
            ) : (
              <p>
                Click a detected construct to select its source lines and
                understand why it matters.
              </p>
            )}
          </div>
          <div className="dev-inputbar">
            <button
              className="dev-primary"
              disabled={!source.trim()}
              onClick={() => navigate(createDevStudioDraft(source))}
            >
              Open draft in Playground ↗
            </button>
            <button
              onClick={() => {
                setSource(complexitySamples["Binary Search"]);
                setExample("Binary Search");
                setSelected(null);
              }}
            >
              Reset source
            </button>
          </div>
          <p className="dev-footnote">
            Opening a draft does not execute it. This same-tab handoff is in
            memory; refreshing the destination loses the handoff.
          </p>
        </section>
        <aside className="dev-inspector">
          <span className="dev-eyebrow">CONDITIONAL ESTIMATES</span>
          <div className="dev-estimates">
            <div>
              <small>Time candidate</small>
              <strong>{analysis.time}</strong>
            </div>
            <div>
              <small>Auxiliary space</small>
              <strong>{analysis.space}</strong>
            </div>
          </div>
          {analysis.error && (
            <p role="alert" className="dev-error">
              {analysis.error}
            </p>
          )}
          {analysis.growth && (
            <button onClick={() => onGrowth(analysis.growth!)}>
              Explore this growth model ↗
            </button>
          )}
          <h4>Detected evidence</h4>
          <div className="dev-evidence-list">
            {analysis.evidence.map((e, i) => (
              <button
                key={i}
                aria-pressed={selected === e}
                onClick={() => inspect(e)}
              >
                <span>
                  L{e.line}
                  {e.endLine !== e.line ? `–${e.endLine}` : ""}
                </span>
                <strong>{e.kind}</strong>
                <small>{e.detail}</small>
              </button>
            ))}
          </div>
          <details open>
            <summary>Assumptions & limitations</summary>
            {analysis.assumptions.map((a) => (
              <p key={a}>{a}</p>
            ))}
            <p>
              Direct named-function recursion is detected. Aliases, mutual
              recursion, arrow-function self-calls, dynamic dispatch, TypeScript
              and JSX are not resolved. Operator costs may depend on operand
              size. An Unknown result is not an error.
            </p>
          </details>
          {analysis.suggestions.length > 0 && (
            <details open>
              <summary>Possible improvements</summary>
              {analysis.suggestions.map((s) => (
                <p key={s}>{s}</p>
              ))}
            </details>
          )}
        </aside>
      </div>
    </div>
  );
}
