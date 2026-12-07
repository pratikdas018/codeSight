import { useState } from "react";
import { regexPresets } from "./examples";
import { useRegexWorker } from "./useRegexWorker";
import { CopyButton } from "./shared";
const flagNotes: Record<string, string> = {
  g: "All matches",
  i: "Ignore case",
  m: "Multiline anchors",
  s: "Dot includes newlines",
  u: "Unicode code points",
  v: "Unicode sets (excludes u)",
  y: "Sticky at lastIndex",
  d: "Capture indices",
};
export function RegexStudio({ active }: { active: boolean }) {
  const [pattern, setPattern] = useState(regexPresets.Email.pattern),
    [presetName, setPresetName] = useState("Email"),
    [flags, setFlags] = useState("gi"),
    [sample, setSample] = useState(regexPresets.Email.sample),
    [replacement, setReplacement] = useState("[redacted]"),
    [selected, setSelected] = useState(0);
  const { result, status, cancel, retry } = useRegexWorker(
    { pattern, flags, sample, replacement },
    active,
  );
  const match = result?.matches[selected];
  const fragments = [];
  let cursor = 0;
  for (const [i, m] of (result?.matches ?? []).entries()) {
    if (m.start > cursor)
      fragments.push(
        <span key={`text${i}`}>{sample.slice(cursor, m.start)}</span>,
      );
    fragments.push(
      <button
        key={i}
        className={`dev-match ${i === selected ? "selected" : ""}`}
        aria-label={`Match ${i + 1} at offset ${m.start}`}
        aria-pressed={i === selected}
        onClick={() => setSelected(i)}
      >
        {m.text || "∅"}
      </button>,
    );
    cursor = m.end;
  }
  fragments.push(<span key="tail">{sample.slice(cursor)}</span>);
  const preset = (name: string) => {
    setPresetName(name);
    const p = regexPresets[name];
    setPattern(p.pattern);
    setFlags(p.flags);
    setSample(p.sample);
    setSelected(0);
  };
  return (
    <div className="dev-tool">
      <div className="dev-tool-heading">
        <div>
          <span className="dev-eyebrow">02 / FIND THE PATTERN</span>
          <h2>Make every match visible.</h2>
          <p>JavaScript RegExp · your browser’s ECMAScript engine.</p>
        </div>
        <label>
          Example library
          <select
            aria-label="Regex example"
            value={presetName}
            onChange={(e) => preset(e.target.value)}
          >
            <option value="" disabled>
              Custom pattern
            </option>
            {Object.keys(regexPresets).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="dev-pattern">
        <span aria-hidden="true">/</span>
        <label className="dev-grow">
          <span className="dev-sr">Regular expression</span>
          <input
            aria-label="Regular expression"
            spellCheck={false}
            maxLength={2000}
            value={pattern}
            onChange={(e) => {
              setPattern(e.target.value);
              setPresetName("");
              setSelected(0);
            }}
          />
        </label>
        <span aria-hidden="true">/</span>
        <input
          aria-label="Regex flags"
          className="dev-flags-input"
          maxLength={20}
          value={flags}
          onChange={(e) => setFlags(e.target.value)}
        />
        <CopyButton text={`/${pattern}/${flags}`} />
      </div>
      <div className="dev-chips">
        {Object.entries(flagNotes).map(([f, note]) => (
          <button
            key={f}
            title={note}
            aria-label={`${f}: ${note}`}
            aria-pressed={flags.includes(f)}
            onClick={() =>
              setFlags((s) => (s.includes(f) ? s.split(f).join("") : s + f))
            }
          >
            {f}
            <small>{note}</small>
          </button>
        ))}
      </div>
      <div className="dev-split">
        <section className="dev-stage dev-regex-editor">
          <div className="dev-stage-label">
            <label htmlFor="regex-text">TEST TEXT</label>
            <span>{sample.length.toLocaleString()} / 20,000 UTF-16 units</span>
          </div>
          <textarea
            id="regex-text"
            aria-label="Test text"
            spellCheck={false}
            maxLength={20000}
            value={sample}
            onChange={(e) => {
              setSample(e.target.value);
              setSelected(0);
            }}
          />
          <div className="dev-stage-label">
            <span>LIVE MATCHES</span>
            <span role="status">
              {status}{" "}
              {result && !result.error
                ? `· ${result.matches.length}${result.truncated ? "+" : ""} matches`
                : ""}
            </span>
            <button
              onClick={
                status === "Evaluating" || status === "Waiting" ? cancel : retry
              }
            >
              {status === "Evaluating" || status === "Waiting"
                ? "Cancel"
                : "Re-evaluate"}
            </button>
          </div>
          {result?.error ? (
            <p role="alert" className="dev-error">
              {result.error}
            </p>
          ) : (
            <div className="dev-match-preview">{fragments}</div>
          )}
          {result?.truncated && (
            <p className="dev-notice">
              Showing the first 500 matches. Replacement is disabled until the
              pattern is narrowed.
            </p>
          )}
          <div className="dev-replacement">
            <label>
              Replacement template
              <input
                aria-label="Replacement template"
                maxLength={1000}
                value={replacement}
                onChange={(e) => setReplacement(e.target.value)}
              />
            </label>
            <span className="dev-footnote">
              Supports $$, $&amp;, $1…$99, $&lt;name&gt;, $` and $'.
            </span>
            <div className="dev-stage-label">
              <span>REPLACEMENT PREVIEW</span>
              <CopyButton
                text={result?.replacement ?? ""}
                disabled={result?.replacement == null}
              />
            </div>
            <pre className="dev-replacement-output">
              {result?.replacement ??
                "Preview unavailable while evaluation is pending or incomplete."}
            </pre>
          </div>
        </section>
        <aside className="dev-inspector">
          <span className="dev-eyebrow">MATCH INSPECTOR</span>
          <h3>{match ? `Match ${selected + 1}` : "Select a match"}</h3>
          {match ? (
            <>
              <code className="dev-large-code">
                {match.text || "∅ (zero-length)"}
              </code>
              <dl>
                <dt>Start (inclusive)</dt>
                <dd>{match.start}</dd>
                <dt>End (exclusive)</dt>
                <dd>{match.end}</dd>
                <dt>Length</dt>
                <dd>{match.end - match.start}</dd>
              </dl>
              <h4>Capture groups</h4>
              {match.groups.length ? (
                match.groups.map((g, i) => (
                  <div className="dev-capture" key={i}>
                    <strong>${i + 1}</strong>
                    <code>{g === null ? "Unmatched" : g || "Empty"}</code>
                    {match.indices?.[i + 1] && (
                      <small>{match.indices[i + 1]?.join(" → ")}</small>
                    )}
                  </div>
                ))
              ) : (
                <p>No capturing groups in this match.</p>
              )}
              {Object.entries(match.named).map(([key, value]) => (
                <div className="dev-capture" key={key}>
                  <strong>{key}</strong>
                  <code>{value ?? "Unmatched"}</code>
                </div>
              ))}
            </>
          ) : (
            <p>Click a highlighted match to inspect offsets and captures.</p>
          )}
          <h4>Pattern guide</h4>
          <p>
            <code>^ $</code> anchor boundaries; <code>[abc]</code> selects a
            character; <code>+</code> repeats; <code>(…)</code> captures;{" "}
            <code>(?&lt;name&gt;…)</code> names a capture.
          </p>
          <p>
            Active flags:{" "}
            {flags
              ? [...flags]
                  .map((f) => `${f}: ${flagNotes[f] ?? "invalid"}`)
                  .join(" · ")
              : "none (first match only)"}
          </p>
          <p className="dev-footnote">
            Offsets count UTF-16 code units. ∅ marks an empty match. u/v advance
            empty matches by Unicode code point. Example patterns demonstrate
            syntax; they are not production validators.
          </p>
        </aside>
      </div>
      <div className="dev-inputbar">
        <button
          onClick={() => {
            preset("Email");
            setReplacement("[redacted]");
          }}
        >
          Reset example
        </button>
        <span className="dev-footnote">
          In memory only · isolated worker · 180 ms typing debounce · 750 ms
          execution deadline
        </span>
      </div>
    </div>
  );
}
