import type { BarVisualState } from "../../../types/algorithmVisualizer";

export const BarChartRenderer = ({ state }: { state: BarVisualState }) => {
  const maximum = Math.max(...state.values, 1);
  return <div className="flex h-72 items-end gap-1" role="list" aria-label="Animated algorithm bar chart">
    {state.values.map((value, index) => {
      const status = state.swapping.includes(index) ? "swapping" : state.comparing.includes(index) ? "comparing" : state.accepted.includes(index) ? "accepted" : "pending";
      const color = status === "swapping" ? "var(--cs-error)" : status === "comparing" ? "var(--cs-warning)" : status === "accepted" ? "var(--cs-success)" : "var(--cs-chart-primary)";
      return <div key={`${index}-${value}`} role="listitem" title={`Index ${index}: ${value} · ${status}`} className="min-w-0 flex-1 rounded-t-md transition-all duration-150 ease-out" style={{ height: `${Math.max(5, (value / maximum) * 92)}%`, backgroundColor: color }}><span className="sr-only">{value}, {status}</span></div>;
    })}
  </div>;
};
