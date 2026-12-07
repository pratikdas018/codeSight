import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
export function CopyButton({
  text,
  disabled = false,
}: {
  text: string;
  disabled?: boolean;
}) {
  const [status, setStatus] = useState(""),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <span className="dev-copy">
      <button
        disabled={disabled}
        aria-label="Copy to clipboard"
        title="Copy to clipboard"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setStatus("Copied");
          } catch {
            setStatus("Copy unavailable; select the text manually.");
          }
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setStatus(""), 2500);
        }}
      >
        {status === "Copied" ? <Check size={15} /> : <Copy size={15} />}
      </button>
      <span role="status">{status}</span>
    </span>
  );
}
