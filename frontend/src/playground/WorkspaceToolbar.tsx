import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Braces,
  ChevronDown,
  Command,
  MoreHorizontal,
  Play,
  Save,
  Workflow,
} from "lucide-react";
import { CodeSightLogo } from "../components/CodeSightLogo";
import { ThemeSwitcher } from "../components/ThemeSwitcher";
import type { SupportedLanguage } from "../utils/types";
import type { StudioMode } from "./preferences";
import type { StudioCommand } from "./CommandPalette";

export const studioModes = [
  { id: "focus", label: "Focus", icon: Braces },
  { id: "visualize", label: "Visualize", icon: Workflow },
  { id: "learn", label: "Learn", icon: BookOpen },
] as const;
interface Props {
  title: string;
  language: SupportedLanguage;
  running: boolean;
  saving: boolean;
  mode: StudioMode;
  maximized: boolean;
  labels: Record<SupportedLanguage, string>;
  menuActions: StudioCommand[];
  onMode: (mode: StudioMode) => void;
  onLanguage: (language: SupportedLanguage) => void;
  onSave: () => void;
  onRun: () => void;
  onWorkspace: () => void;
  onPalette: () => void;
  onInput: () => void;
  onMaximize: () => void;
  onLeave: () => boolean;
}
export function WorkspaceToolbar(p: Props) {
  const overflow = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (!overflow.current?.contains(event.target as Node))
        overflow.current?.removeAttribute("open");
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") overflow.current?.removeAttribute("open");
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", escape);
    };
  }, []);
  const choose = (action: () => void) => {
    overflow.current?.removeAttribute("open");
    action();
  };
  return (
    <header className="studio-toolbar">
      <div className="studio-brand">
        <Link
          to="/"
          onClick={(event) => {
            if (!p.onLeave()) event.preventDefault();
          }}
          aria-label="AlgoLoom home"
        >
          <CodeSightLogo iconOnly compact />
        </Link>
        <div>
          <h1>Playground</h1>
          <button
            className="studio-workspace-switch"
            onClick={p.onWorkspace}
            title="Open saved workspaces"
          >
            {p.title || "Untitled workspace"}
            <ChevronDown size={12} />
          </button>
        </div>
      </div>
      <div
        className="studio-mode-switch"
        role="group"
        aria-label="Workspace mode"
      >
        {studioModes.map((mode) => (
          <button
            key={mode.id}
            aria-pressed={p.mode === mode.id}
            onClick={() => p.onMode(mode.id)}
          >
            <mode.icon size={13} />
            <span>{mode.label}</span>
          </button>
        ))}
      </div>
      <div className="studio-toolbar-actions">
        <select
          aria-label="Programming language"
          value={p.language}
          disabled={p.running}
          onChange={(event) =>
            p.onLanguage(event.target.value as SupportedLanguage)
          }
        >
          {Object.entries(p.labels).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
        <button
          className="studio-save"
          title="Save workspace (Ctrl+S)"
          aria-label={p.saving ? "Saving workspace" : "Save workspace"}
          disabled={p.saving}
          onClick={p.onSave}
        >
          <Save size={15} />
          <span>{p.saving ? "Saving…" : "Save"}</span>
        </button>
        <button
          className="studio-primary"
          disabled={p.running}
          onClick={p.onRun}
          title="Run & Visualize (Ctrl+Enter)"
        >
          <Play size={14} />
          <span>{p.running ? "Running…" : "Run & Visualize"}</span>
        </button>
        <ThemeSwitcher />
        <details className="studio-overflow" ref={overflow}>
          <summary
            aria-label="More workspace actions"
            title="More workspace actions"
          >
            <MoreHorizontal size={19} />
          </summary>
          <div>
            <button onClick={() => choose(p.onPalette)}>
              <Command size={13} />
              Command palette <kbd>Ctrl Shift P</kbd>
            </button>
            <button onClick={() => choose(p.onInput)}>Standard input</button>
            <button onClick={() => choose(p.onMaximize)}>
              {p.maximized ? "Restore workspace" : "Maximize editor"}
            </button>
            {p.menuActions.map((command) => (
              <button
                key={command.id}
                disabled={command.disabled}
                onClick={() => choose(command.action)}
              >
                {command.label}
              </button>
            ))}
          </div>
        </details>
      </div>
    </header>
  );
}
