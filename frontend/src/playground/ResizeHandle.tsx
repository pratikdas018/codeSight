import { useEffect, useRef } from "react";

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  horizontal?: boolean;
  reverse?: boolean;
  onChange: (value: number) => void;
}
export function ResizeHandle({
  label,
  value,
  min,
  max,
  horizontal,
  reverse,
  onChange,
}: Props) {
  const cleanup = useRef<(() => void) | null>(null);
  const latest = useRef(onChange);
  useEffect(() => {
    latest.current = onChange;
  }, [onChange]);
  useEffect(() => () => cleanup.current?.(), []);
  const set = (next: number) =>
    latest.current(Math.round(Math.max(min, Math.min(max, next))));
  return (
    <div
      role="separator"
      aria-label={label}
      aria-orientation={horizontal ? "horizontal" : "vertical"}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      className={`studio-resizer ${horizontal ? "horizontal" : "vertical"}`}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        cleanup.current?.();
        const start = horizontal ? event.clientY : event.clientX;
        const move = (pointer: PointerEvent) =>
          set(
            value +
              ((horizontal ? pointer.clientY : pointer.clientX) - start) *
                (reverse ? -1 : 1),
          );
        const stop = () => {
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", stop);
          window.removeEventListener("pointercancel", stop);
          window.removeEventListener("blur", stop);
          cleanup.current = null;
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", stop);
        window.addEventListener("pointercancel", stop);
        window.addEventListener("blur", stop);
        cleanup.current = stop;
      }}
      onKeyDown={(event) => {
        if (
          ![
            "ArrowLeft",
            "ArrowRight",
            "ArrowUp",
            "ArrowDown",
            "Home",
            "End",
          ].includes(event.key)
        )
          return;
        event.preventDefault();
        if (event.key === "Home") set(min);
        else if (event.key === "End") set(max);
        else
          set(
            value +
              (["ArrowLeft", "ArrowUp"].includes(event.key) ? -16 : 16) *
                (reverse ? -1 : 1),
          );
      }}
    >
      <span />
    </div>
  );
}
