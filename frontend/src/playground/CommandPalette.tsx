import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../components/ui/dialog";
export interface StudioCommand {
  id: string;
  label: string;
  hint?: string;
  action: () => void;
  disabled?: boolean;
}
export function CommandPalette({
  open,
  onOpenChange,
  commands,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commands: StudioCommand[];
}) {
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const active = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!open) {
      setQuery("");
      setIndex(0);
    }
  }, [open]);
  const filtered = useMemo(
    () =>
      commands.filter((command) =>
        command.label.toLowerCase().includes(query.toLowerCase()),
      ),
    [commands, query],
  );
  useEffect(() => {
    active.current?.scrollIntoView({ block: "nearest" });
  }, [index]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="studio-command-dialog"
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setIndex((current) =>
              Math.max(
                0,
                Math.min(
                  filtered.length - 1,
                  current + (event.key === "ArrowDown" ? 1 : -1),
                ),
              ),
            );
          }
          if (event.key === "Enter") {
            event.preventDefault();
            const command = filtered[index];
            if (command && !command.disabled) {
              onOpenChange(false);
              command.action();
            }
          }
        }}
      >
        <DialogTitle className="sr-only">Playground commands</DialogTitle>
        <DialogDescription className="sr-only">
          Search a command. Use arrow keys to select and Enter to run.
        </DialogDescription>
        <div className="studio-command-search">
          <Search size={18} />
          <input
            autoComplete="off"
            aria-label="Search commands"
            placeholder="What would you like to do?"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setIndex(0);
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="studio-command-list"
            aria-activedescendant={
              filtered[index]
                ? `studio-command-${filtered[index].id}`
                : undefined
            }
          />
        </div>
        <div id="studio-command-list" role="listbox" aria-label="Commands">
          {filtered.map((command, i) => (
            <button
              role="option"
              aria-selected={index === i}
              id={`studio-command-${command.id}`}
              key={command.id}
              ref={index === i ? active : undefined}
              disabled={command.disabled}
              onMouseMove={() => setIndex(i)}
              onClick={() => {
                onOpenChange(false);
                command.action();
              }}
            >
              <span>{command.label}</span>
              <kbd>{command.hint ?? "↵"}</kbd>
            </button>
          ))}
          {!filtered.length && (
            <p>No matching commands. Try “theme” or “console”.</p>
          )}
        </div>
        <footer>
          <span>↑ ↓ navigate</span>
          <span>↵ select</span>
          <span>esc close</span>
        </footer>
      </DialogContent>
    </Dialog>
  );
}
