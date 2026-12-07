import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Pause, Play, RotateCcw } from "lucide-react";
import { usePlayback } from "../../hooks/usePlayback";
import {
  formatGrowth,
  growthFunctions,
  growthLog,
  inputSize,
  type GrowthId,
} from "./math";
const axisLabel = (log: number) =>
  log < 4
    ? formatGrowth(log)
    : `${(10 ** (log - Math.floor(log))).toFixed(1)}e${Math.floor(log)}`;
export function BigOExplorer({
  active,
  requested,
}: {
  active: boolean;
  requested?: GrowthId;
}) {
  const [selected, setSelected] = useState<GrowthId[]>([
    "logarithmic",
    "linear",
    "linearithmic",
    "quadratic",
    "exponential",
  ]);
  const [maxN, setMaxN] = useState(64),
    [draft, setDraft] = useState("64"),
    [error, setError] = useState(""),
    [scale, setScale] = useState("log"),
    [step, setStep] = useState(63),
    [speed, setSpeed] = useState(1);
  const reduced = useReducedMotion(),
    playback = usePlayback(101, setStep, 100 / speed, maxN);
  useEffect(() => {
    if (!active) playback.stopPlayback();
  }, [active]);
  useEffect(() => {
    if (requested) setSelected([requested]);
  }, [requested]);
  const curves = useMemo(
    () => growthFunctions.filter((f) => selected.includes(f.id)),
    [selected],
  );
  const ceiling = Math.max(0, ...curves.map((f) => growthLog(f.id, maxN))),
    n = 1 + Math.round((step / 100) * (maxN - 1));
  const y = (log: number) =>
    scale === "log"
      ? 340 - (Math.max(0, log) / Math.max(ceiling, 1)) * 300
      : 340 - (log === -Infinity ? 0 : 10 ** (log - ceiling)) * 300;
  function apply(raw: string) {
    try {
      const next = inputSize(raw);
      setMaxN(next);
      setDraft(raw);
      setError("");
      setStep(0);
      playback.stopPlayback();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <div className="dev-tool dev-growth">
      <div className="dev-tool-heading">
        <div>
          <span className="dev-eyebrow">01 / MODEL THE SCALE</span>
          <h2>Small input. Big difference.</h2>
          <p>Explore how theoretical work grows as n increases.</p>
        </div>
        <label>
          Y scale
          <select
            aria-label="Growth scale"
            value={scale}
            onChange={(e) => setScale(e.target.value)}
          >
            <option value="log">Logarithmic</option>
            <option value="linear">Linear</option>
          </select>
        </label>
      </div>
      <div className="dev-chips" aria-label="Complexity functions">
        {growthFunctions.map((f) => (
          <button
            key={f.id}
            aria-pressed={selected.includes(f.id)}
            onClick={() =>
              setSelected((s) =>
                s.includes(f.id) ? s.filter((id) => id !== f.id) : [...s, f.id],
              )
            }
          >
            <i style={{ background: f.color }} />
            {f.label}
          </button>
        ))}
      </div>
      <form
        className="dev-inputbar"
        onSubmit={(e) => {
          e.preventDefault();
          apply(draft);
        }}
      >
        <label>
          Maximum n
          <input
            aria-label="Maximum input size"
            inputMode="numeric"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={12}
          />
        </label>
        <button className="dev-primary">Apply size</button>
        {[16, 64, 1024, 1000000].map((v) => (
          <button type="button" key={v} onClick={() => apply(String(v))}>
            {v.toLocaleString()}
          </button>
        ))}
      </form>
      {error && (
        <p role="alert" className="dev-error">
          {error}
        </p>
      )}
      <div className="dev-split">
        <section className="dev-stage">
          <div className="dev-stage-label">
            <span>GROWTH CANVAS</span>
            <span>
              {scale === "log"
                ? "Log₁₀ scale · zero values omitted"
                : "Linear scale · smaller curves may overlap"}
            </span>
          </div>
          <svg
            className="dev-chart"
            viewBox="0 0 820 400"
            role="img"
            aria-label={`Theoretical growth from n=1 to ${maxN}, ${scale} y axis`}
            onPointerMove={(e) => {
              if (playback.isPlaying) return;
              const matrix = e.currentTarget.getScreenCTM();
              if (!matrix) return;
              const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
                matrix.inverse(),
              );
              setStep(
                Math.round(
                  Math.max(0, Math.min(1, (point.x - 100) / 680)) * 100,
                ),
              );
            }}
          >
            <defs>
              <linearGradient id="growth-shade" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#8074ec" stopOpacity=".10" />
                <stop offset="1" stopColor="#8074ec" stopOpacity="0" />
              </linearGradient>
            </defs>
            <rect
              x="100"
              y="40"
              width="680"
              height="300"
              fill="url(#growth-shade)"
            />
            {[0, 0.25, 0.5, 0.75, 1].map((t) => (
              <g key={t}>
                <line
                  x1="100"
                  x2="780"
                  y1={340 - t * 300}
                  y2={340 - t * 300}
                  className="dev-gridline"
                />
                <text x="88" y={344 - t * 300} textAnchor="end">
                  {scale === "log"
                    ? axisLabel(Math.max(ceiling, 1) * t)
                    : t === 0
                      ? "0"
                      : axisLabel(ceiling + Math.log10(t))}
                </text>
                <text x={100 + t * 680} y="367" textAnchor="middle">
                  {(1 + t * (maxN - 1)).toLocaleString("en-US", {
                    maximumFractionDigits: 2,
                  })}
                </text>
              </g>
            ))}
            <text x="440" y="394" textAnchor="middle">
              Input size n
            </text>
            <text x="100" y="23">
              Theoretical work f(n)
            </text>
            {curves.map((f) => (
              <motion.path
                key={f.id}
                fill="none"
                stroke={f.color}
                strokeWidth="2.5"
                initial={false}
                animate={{
                  d: Array.from({ length: 101 }, (_, i) => {
                    const sampleN = Math.round(1 + (i / 100) * (maxN - 1));
                    const l = growthLog(f.id, sampleN);
                    if (scale === "log" && l === -Infinity) return "";
                    return `${i === 0 || (scale === "log" && Math.round(1 + ((i - 1) / 100) * (maxN - 1)) === 1 && growthLog(f.id, 1) === -Infinity) ? "M" : "L"}${100 + ((sampleN - 1) / (maxN - 1)) * 680},${y(l)}`;
                  }).join(" "),
                }}
                transition={{ duration: reduced ? 0 : 0.3 }}
              >
                <title>{`${f.label}: ${formatGrowth(growthLog(f.id, n))} at n=${n}`}</title>
              </motion.path>
            ))}
            <line
              x1={100 + ((n - 1) / (maxN - 1)) * 680}
              x2={100 + ((n - 1) / (maxN - 1)) * 680}
              y1="40"
              y2="340"
              className="dev-crosshair"
            />
            {curves.map((f) =>
              growthLog(f.id, n) === -Infinity && scale === "log" ? null : (
                <circle
                  key={f.id}
                  cx={100 + ((n - 1) / (maxN - 1)) * 680}
                  cy={y(growthLog(f.id, n))}
                  r="4"
                  fill={f.color}
                  stroke="var(--cs-surface)"
                  strokeWidth="2"
                />
              ),
            )}
          </svg>
          {!curves.length && (
            <p className="dev-empty">
              Select a complexity function to draw its curve.
            </p>
          )}
          <div className="dev-simulator">
            <button
              aria-label={
                playback.isPlaying
                  ? "Pause growth simulation"
                  : "Play growth simulation"
              }
              onClick={() => {
                if (step === 100) setStep(0);
                playback.togglePlayback();
              }}
            >
              {playback.isPlaying ? <Pause size={17} /> : <Play size={17} />}
            </button>
            <button
              aria-label="Restart growth simulation"
              onClick={() => {
                playback.stopPlayback();
                setStep(0);
              }}
            >
              <RotateCcw size={16} />
            </button>
            <label className="dev-grow">
              Growth simulator · n = {n.toLocaleString()}
              <input
                aria-label="Growth simulation position"
                type="range"
                min="0"
                max="100"
                value={step}
                onChange={(e) => {
                  playback.stopPlayback();
                  setStep(+e.target.value);
                }}
              />
            </label>
            <select
              aria-label="Simulation speed"
              value={speed}
              onChange={(e) => setSpeed(+e.target.value)}
            >
              {[0.5, 1, 2, 4].map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </div>
        </section>
        <aside className="dev-inspector">
          <span className="dev-eyebrow">LIVE COMPARISON</span>
          <h3>At n = {n.toLocaleString()}</h3>
          <p>Hover the chart or scrub the simulator.</p>
          <div className="dev-comparisons">
            {curves.map((f) => (
              <div key={f.id}>
                <span>
                  <i style={{ background: f.color }} />
                  {f.label}
                </span>
                <strong>{formatGrowth(growthLog(f.id, n))}</strong>
                <small>{f.note}</small>
                {!["constant", "cubic", "exponential"].includes(f.id) && (
                  <Link to={`/algorithms?algorithm=${f.algorithm}`}>
                    Explore algorithm ↗
                  </Link>
                )}
              </div>
            ))}
          </div>
        </aside>
      </div>
      <p className="dev-footnote">
        Models, not benchmarks: constants and lower-order terms are omitted.
        Logarithms in the functions use base 2. Values are rounded; large
        exponents are evaluated in log space, never clamped to a fake maximum.
      </p>
    </div>
  );
}
