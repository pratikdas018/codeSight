import {
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  StepBack,
  StepForward,
} from "lucide-react";
import { playbackRates } from "./preferences";
interface Props {
  count: number;
  index: number;
  playing: boolean;
  disabled: boolean;
  rate: number;
  onFirst: () => void;
  onLast: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onPlay: () => void;
  onReset: () => void;
  onScrub: (index: number) => void;
  onRate: (rate: number) => void;
}
export function ExecutionTimeline(p: Props) {
  const unavailable = !p.count || p.disabled;
  return (
    <section className="studio-timeline" aria-label="Execution playback">
      <div className="studio-playback-buttons">
        <button
          title="Restart playback"
          aria-label="Restart playback"
          disabled={unavailable}
          onClick={p.onReset}
        >
          <RotateCcw size={14} />
        </button>
        <button
          title="First step"
          aria-label="First step"
          disabled={unavailable || p.index === 0}
          onClick={p.onFirst}
        >
          <SkipBack size={14} />
        </button>
        <button
          title="Previous step (Shift+F8)"
          aria-label="Previous step"
          disabled={unavailable || p.index === 0}
          onClick={p.onPrevious}
        >
          <StepBack size={16} />
        </button>
        <button
          className="studio-play-toggle"
          title={p.playing ? "Pause playback" : "Play trace"}
          aria-label={p.playing ? "Pause playback" : "Play trace"}
          disabled={unavailable}
          onClick={p.onPlay}
        >
          {p.playing ? <Pause size={15} /> : <Play size={15} />}
        </button>
        <button
          title="Next step (F8)"
          aria-label="Next step"
          disabled={unavailable || p.index === p.count - 1}
          onClick={p.onNext}
        >
          <StepForward size={16} />
        </button>
        <button
          title="Final step"
          aria-label="Final step"
          disabled={unavailable || p.index === p.count - 1}
          onClick={p.onLast}
        >
          <SkipForward size={14} />
        </button>
      </div>
      <span className="studio-step-count">
        {p.count ? `${p.index + 1} / ${p.count}` : "No trace"}
      </span>
      <input
        type="range"
        aria-label="Execution timeline"
        aria-valuetext={
          p.count ? `Step ${p.index + 1} of ${p.count}` : "No trace available"
        }
        min={0}
        max={Math.max(0, p.count - 1)}
        value={p.index}
        disabled={unavailable}
        onChange={(e) => p.onScrub(Number(e.target.value))}
      />
      <label className="studio-speed">
        <span className="sr-only">Playback speed</span>
        <select
          value={p.rate}
          onChange={(e) => p.onRate(Number(e.target.value))}
        >
          {playbackRates.map((rate) => (
            <option key={rate} value={rate}>
              {rate}×
            </option>
          ))}
        </select>
      </label>
      <span className="studio-timeline-caption">
        {p.playing
          ? "Playing trace"
          : p.count
            ? "Captured execution"
            : "Run to reveal your execution story"}
      </span>
    </section>
  );
}
