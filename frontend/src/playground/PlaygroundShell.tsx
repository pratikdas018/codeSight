import {
  memo,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import type * as Monaco from "monaco-editor";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Braces,
  Command,
  FileCode2,
  FolderOpen,
  History,
  Maximize2,
  PanelBottom,
  PanelLeft,
  PanelRight,
  Settings2,
  Shapes,
  Sparkles,
  Terminal,
  Workflow,
} from "lucide-react";
import { ThemeSwitcher } from "../components/ThemeSwitcher";
import { useTheme } from "../context/ThemeContext";
import type {
  ExecutionDiagnostic,
  ExecutionStep,
  ExecutionTrace,
} from "../engine/types";
import type {
  CodeSnippet,
  ExecutionHistoryRecord,
  SupportedLanguage,
} from "../utils/types";
import type { ExecutionClassroomFrame } from "../visualization/executionClassroom";
import { CommandPalette, type StudioCommand } from "./CommandPalette";
import { ConsolePanel } from "./ConsolePanel";
import { ExecutionTimeline } from "./ExecutionTimeline";
import { ResizeHandle } from "./ResizeHandle";
import { RuntimeInspector } from "./RuntimeInspector";
import {
  WorkspaceExplorer,
  type ExplorerProps,
  type StudioExample,
} from "./WorkspaceExplorer";
import { useStudioPreferences } from "./useStudioPreferences";
import type { StudioPreferences, StudioMode } from "./preferences";
import "./playground.css";
import { WorkspaceToolbar, studioModes as modes } from "./WorkspaceToolbar";

interface Props {
  userId: string;
  title: string;
  filename: string;
  language: SupportedLanguage;
  dirty: boolean;
  currentId: string | null;
  onTitle: (title: string) => void;
  onLanguage: (language: SupportedLanguage) => void;
  trace: ExecutionTrace;
  frame: ExecutionClassroomFrame;
  steps: ExecutionStep[];
  index: number;
  running: boolean;
  saving: boolean;
  stale: boolean;
  status: string;
  runtime: string;
  playback: ComponentProps<typeof ExecutionTimeline>;
  stdin: string;
  onInput: (value: string) => void;
  onRun: () => void;
  onSave: () => void;
  onNew: () => void;
  onClearTrace: () => void;
  onExample: (example: StudioExample) => void;
  onDiagnostic: (diagnostic: ExecutionDiagnostic) => void;
  snippets: CodeSnippet[];
  history: ExecutionHistoryRecord[];
  examples: StudioExample[];
  refreshing: boolean;
  onOpen: ExplorerProps["onOpen"];
  onDelete: ExplorerProps["onDelete"];
  onHistory: ExplorerProps["onHistory"];
  onRefresh: () => void;
  accountContent: ReactNode;
  menuActions: StudioCommand[];
  renderEditor: (preferences: StudioPreferences) => ReactNode;
  editorRef: RefObject<Monaco.editor.IStandaloneCodeEditor | null>;
}
const labels: Record<SupportedLanguage, string> = {
  javascript: "JavaScript",
  python: "Python",
  c: "C",
  cpp: "C++",
  java: "Java",
};

const CursorPosition = memo(function CursorPosition({
  editorRef,
}: Pick<Props, "editorRef">) {
  const [position, setPosition] = useState({ lineNumber: 1, column: 1 });
  useEffect(() => {
    let frame = 0;
    let listener: Monaco.IDisposable | undefined;
    const attach = () => {
      const editor = editorRef.current;
      if (!editor) {
        frame = requestAnimationFrame(attach);
        return;
      }
      const current = editor.getPosition();
      if (current) setPosition(current);
      listener = editor.onDidChangeCursorPosition((event) =>
        setPosition(event.position),
      );
    };
    attach();
    return () => {
      cancelAnimationFrame(frame);
      listener?.dispose();
    };
  }, [editorRef]);
  return (
    <span className="studio-cursor">
      Ln {position.lineNumber}, Col {position.column}
    </span>
  );
});
export function PlaygroundShell(p: Props) {
  const [narrow, setNarrow] = useState(
    () => matchMedia("(max-width: 1100px)").matches,
  );
  useEffect(() => {
    const media = matchMedia("(max-width: 1100px)");
    const changed = () => setNarrow(media.matches);
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  }, []);
  const { preferences: prefs, update, reset } = useStudioPreferences(p.userId);
  const { toggleTheme } = useTheme();
  const [panel, setPanel] = useState<ExplorerProps["panel"]>("explorer");
  const [mobile, setMobile] = useState("code");
  const [palette, setPalette] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [consoleTab, setConsoleTab] = useState("console");
  const showInspector = prefs.inspector && prefs.mode !== "focus" && !maximized;
  const showExplorer = prefs.explorer && !maximized;
  const closeExplorer = () => {
    update({ explorer: false });
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLButtonElement>(
          `.studio-activity button[aria-label="${panel === "settings" ? "Workspace settings" : panel === "history" ? "Execution history" : panel === "examples" ? "Examples" : "Explorer"}"]`,
        )
        ?.focus(),
    );
  };
  useEffect(() => {
    p.playback.onRate(prefs.playbackRate);
  }, [prefs.playbackRate]);
  const openPanel = (next: ExplorerProps["panel"]) => {
    setPanel(next);
    update({ explorer: panel === next ? !prefs.explorer : true });
  };
  const openInput = () => {
    setConsoleTab("input");
    update({ console: true });
    setMobile("output");
  };
  const toggleInspector = () => {
    if (window.innerWidth <= 760) {
      setMobile("visualize");
      update({
        inspector: true,
        mode: prefs.mode === "focus" ? "visualize" : prefs.mode,
      });
      return;
    }
    update({
      inspector: !showInspector,
      mode: prefs.mode === "focus" ? "visualize" : prefs.mode,
    });
  };
  const setWorkspaceMode = (mode: StudioMode) => {
    update({
      mode,
      inspector: mode !== "focus",
      ...(mode === "focus" ? { explorer: false } : {}),
    });
    setMobile(
      mode === "focus" ? "code" : mode === "learn" ? "learn" : "visualize",
    );
  };
  const commands: StudioCommand[] = [
    {
      id: "run",
      label: "Run & Visualize",
      hint: "Ctrl ↵",
      action: p.onRun,
      disabled: p.running,
    },
    {
      id: "save",
      label: "Save workspace",
      hint: "Ctrl S",
      action: p.onSave,
      disabled: p.saving,
    },
    {
      id: "examples",
      label: "Open an example",
      action: () => {
        setPanel("examples");
        update({ explorer: true });
      },
    },
    { id: "theme", label: "Toggle dark / light theme", action: toggleTheme },
    {
      id: "explorer",
      label: "Toggle Explorer",
      action: () => update({ explorer: !prefs.explorer }),
    },
    {
      id: "inspector",
      label: "Toggle Runtime Inspector",
      action: toggleInspector,
    },
    {
      id: "console",
      label: "Toggle Console",
      action: () => update({ console: !prefs.console }),
    },
    { id: "input", label: "Open Standard Input", action: openInput },
    {
      id: "reset",
      label: "Clear execution trace",
      action: p.onClearTrace,
      disabled: p.running,
    },
    {
      id: "settings",
      label: "Open workspace settings",
      action: () => {
        setPanel("settings");
        update({ explorer: true });
      },
    },
    ...modes.map((mode) => ({
      id: `mode-${mode.id}`,
      label: `Switch to ${mode.label} Mode`,
      action: () => setWorkspaceMode(mode.id),
    })),
    ...Object.entries(labels).map(([language, label]) => ({
      id: `language-${language}`,
      label: `Change language to ${label}`,
      action: () => p.onLanguage(language as SupportedLanguage),
      disabled: p.running,
    })),
    ...p.menuActions,
  ];
  const confirmLeave = () =>
    !p.dirty || window.confirm("You have unsaved changes. Leave this program?");
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const inEditor = (event.target as HTMLElement | null)?.closest(
        ".monaco-editor",
      );
      if (
        (event.ctrlKey || event.metaKey) &&
        ((event.key.toLowerCase() === "k" && !inEditor) ||
          (event.shiftKey && event.key.toLowerCase() === "p"))
      ) {
        event.preventDefault();
        event.stopPropagation();
        setPalette((current) => !current);
      }
      if (event.key === "Escape") {
        if (!palette && window.innerWidth < 1100) update({ explorer: false });
      }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [palette]);
  const editorSettings = (
    <div className="studio-settings">
      <h3>Make yourself at home.</h3>
      <p className="studio-muted">
        Preferences stay in this browser, scoped to your account.
      </p>
      <label>
        Font size{" "}
        <input
          aria-label="Editor font size"
          type="number"
          min={12}
          max={22}
          value={prefs.fontSize}
          onChange={(event) =>
            update({
              fontSize: Math.max(
                12,
                Math.min(22, Number(event.target.value) || 14),
              ),
            })
          }
        />
      </label>
      <label>
        Tab size
        <select
          value={prefs.tabSize}
          onChange={(event) => update({ tabSize: Number(event.target.value) })}
        >
          {[2, 4, 8].map((size) => (
            <option key={size} value={size}>
              {size} spaces
            </option>
          ))}
        </select>
      </label>
      {(
        [
          { key: "wrap", label: "Word wrap" },
          { key: "minimap", label: "Minimap" },
          { key: "lineNumbers", label: "Line numbers" },
          { key: "ligatures", label: "Font ligatures" },
        ] as const
      ).map((setting) => (
        <label key={setting.key}>
          {setting.label}
          <input
            type="checkbox"
            checked={prefs[setting.key]}
            onChange={(event) =>
              update({ [setting.key]: event.target.checked })
            }
          />
        </label>
      ))}
      <button onClick={reset}>Reset workspace layout & preferences</button>
      <ThemeSwitcher />
    </div>
  );
  const style = {
    "--studio-explorer-width": `${prefs.explorerWidth}px`,
    "--studio-inspector-width": `${prefs.inspectorWidth}px`,
    "--studio-console-height": `${prefs.consoleHeight}px`,
  } as CSSProperties;
  return (
    <main
      className="flow-studio"
      style={style}
      data-mobile-view={mobile}
      data-explorer={showExplorer}
      data-inspector={showInspector}
      data-console={prefs.console && !maximized}
    >
      <a href="#studio-source" className="skip-link">
        Skip to code editor
      </a>
      <WorkspaceToolbar
        title={p.title}
        language={p.language}
        labels={labels}
        running={p.running}
        saving={p.saving}
        mode={prefs.mode}
        maximized={maximized}
        menuActions={p.menuActions}
        onLanguage={p.onLanguage}
        onRun={p.onRun}
        onSave={p.onSave}
        onLeave={confirmLeave}
        onWorkspace={() => openPanel("explorer")}
        onPalette={() => setPalette(true)}
        onInput={openInput}
        onMaximize={() => setMaximized(!maximized)}
        onMode={setWorkspaceMode}
      />
      <div className="studio-workspace">
        <nav className="studio-activity" aria-label="Playground panels">
          {(
            [
              { id: "explorer", label: "Explorer", icon: FolderOpen },
              { id: "examples", label: "Examples", icon: Sparkles },
              { id: "history", label: "Execution history", icon: History },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              title={item.label}
              aria-label={item.label}
              aria-pressed={showExplorer && panel === item.id}
              onClick={() => openPanel(item.id)}
            >
              <item.icon size={19} />
            </button>
          ))}
          <button
            title="Toggle runtime inspector"
            aria-label="Toggle runtime inspector"
            aria-pressed={showInspector}
            onClick={toggleInspector}
          >
            <Workflow size={19} />
          </button>
          <div className="studio-activity-divider" />
          <Link
            to="/algorithms"
            onClick={(event) => {
              if (!confirmLeave()) event.preventDefault();
            }}
            title="Algorithms"
            aria-label="Algorithms"
          >
            <Shapes size={19} />
          </Link>
          <Link
            to="/data-structures"
            onClick={(event) => {
              if (!confirmLeave()) event.preventDefault();
            }}
            title="Data structures"
            aria-label="Data structures"
          >
            <Braces size={19} />
          </Link>
          <div className="studio-activity-spacer" />
          <button
            title="Command palette (Ctrl+Shift+P)"
            aria-label="Command palette"
            onClick={() => setPalette(true)}
          >
            <Command size={18} />
          </button>
          <button
            title="Workspace settings"
            aria-label="Workspace settings"
            aria-pressed={showExplorer && panel === "settings"}
            onClick={() => openPanel("settings")}
          >
            <Settings2 size={19} />
          </button>
        </nav>
        <div className="studio-explorer-slot" hidden={!showExplorer}>
          <WorkspaceExplorer
            panel={panel}
            title={p.title}
            filename={p.filename}
            dirty={p.dirty}
            snippets={p.snippets}
            history={p.history}
            currentId={p.currentId}
            refreshing={p.refreshing}
            examples={p.examples}
            accountContent={p.accountContent}
            settingsContent={editorSettings}
            onNew={p.onNew}
            onOpen={p.onOpen}
            onDelete={p.onDelete}
            onHistory={p.onHistory}
            onExample={(example, learn) => {
              p.onExample(example);
              if (learn) update({ mode: "learn", inspector: true });
              update({ explorer: false });
              setMobile("code");
            }}
            onRefresh={p.onRefresh}
            onClose={closeExplorer}
          />
        </div>
        {showExplorer && (
          <ResizeHandle
            label="Resize Explorer"
            min={200}
            max={300}
            value={prefs.explorerWidth}
            onChange={(explorerWidth) => update({ explorerWidth })}
          />
        )}
        <section
          inert={narrow && showExplorer}
          className="studio-editor-column"
          aria-label="Code workspace"
        >
          <div className="studio-editor-tabs">
            <div className="studio-editor-tab">
              <FileCode2 size={14} />
              <span>{p.filename}</span>
              {p.dirty && (
                <span
                  className="studio-unsaved-dot"
                  aria-label="Unsaved changes"
                />
              )}
            </div>
            <span className="studio-file-language">{labels[p.language]}</span>
            <div className="studio-editor-tools">
              <button
                aria-label="Toggle Explorer"
                title="Toggle Explorer"
                onClick={() => update({ explorer: !prefs.explorer })}
              >
                <PanelLeft size={14} />
              </button>
              <button
                aria-label="Open standard input"
                title="Open standard input"
                onClick={openInput}
              >
                <Terminal size={14} />
              </button>
              <button
                aria-label="Toggle console"
                title="Toggle console"
                onClick={() => update({ console: !prefs.console })}
              >
                <PanelBottom size={14} />
              </button>
              <button
                aria-label="Expand runtime inspector"
                title="Toggle runtime inspector"
                onClick={toggleInspector}
              >
                <PanelRight size={14} />
              </button>
              <button
                aria-label={
                  maximized ? "Restore editor layout" : "Maximize editor"
                }
                title={maximized ? "Restore editor layout" : "Maximize editor"}
                onClick={() => setMaximized(!maximized)}
              >
                <Maximize2 size={14} />
              </button>
            </div>
          </div>
          <div className="studio-document-title">
            <label>
              <span className="sr-only">Workspace name</span>
              <input
                value={p.title}
                onChange={(event) => p.onTitle(event.target.value)}
                placeholder="Untitled workspace"
              />
            </label>
            <span>
              {p.stale
                ? "Trace out of date"
                : p.dirty
                  ? "Unsaved changes"
                  : "Ready when you are"}
            </span>
          </div>
          <div id="studio-source" tabIndex={-1} className="studio-monaco">
            {p.renderEditor(prefs)}
          </div>
          <div className="studio-console-slot">
            <ResizeHandle
              label="Resize Console"
              horizontal
              reverse
              min={100}
              max={460}
              value={prefs.consoleHeight}
              onChange={(consoleHeight) => update({ consoleHeight })}
            />
            <ConsolePanel
              stale={p.stale}
              trace={p.trace}
              step={p.steps[p.index] ?? null}
              stdin={p.stdin}
              onInput={p.onInput}
              initialTab={consoleTab}
              onClose={() => update({ console: false })}
              onMaximize={() =>
                update({
                  consoleHeight: prefs.consoleHeight >= 360 ? 170 : 400,
                })
              }
              onDiagnostic={(diagnostic) => {
                if (!p.stale) p.onDiagnostic(diagnostic);
              }}
            />
          </div>
        </section>
        {showInspector && (
          <ResizeHandle
            label="Resize Runtime Inspector"
            reverse
            min={300}
            max={520}
            value={prefs.inspectorWidth}
            onChange={(inspectorWidth) => update({ inspectorWidth })}
          />
        )}
        <div inert={narrow && showExplorer} className="studio-inspector-slot">
          <RuntimeInspector
            trace={p.trace}
            frame={p.frame}
            steps={p.steps}
            index={p.index}
            stale={p.stale}
            running={p.running}
            learning={prefs.mode === "learn" || mobile === "learn"}
            onRun={p.onRun}
            onExample={() => {
              setPanel("examples");
              update({ explorer: true });
            }}
            onStep={p.playback.onScrub}
            onClose={() => update({ inspector: false })}
            onLeave={confirmLeave}
          />
        </div>
      </div>
      <ExecutionTimeline
        {...p.playback}
        onRate={(rate) => {
          update({ playbackRate: rate });
          p.playback.onRate(rate);
        }}
      />
      <nav className="studio-mobile-navigation" aria-label="Mobile workspace">
        {[
          { id: "code", label: "Code", icon: Braces },
          { id: "visualize", label: "Visualize", icon: Workflow },
          { id: "output", label: "Output", icon: Terminal },
          { id: "learn", label: "Learn", icon: BookOpen },
        ].map((item) => (
          <button
            key={item.id}
            aria-current={mobile === item.id ? "page" : undefined}
            onClick={() => {
              setMobile(item.id);
              if (item.id === "output") update({ console: true });
            }}
          >
            <item.icon size={16} />
            {item.label}
          </button>
        ))}
      </nav>
      <footer className="studio-status">
        <span
          className={`studio-execution-status ${p.trace.error ? "error" : ""}`}
          role="status"
        >
          <span className="studio-live-dot" />
          {p.stale ? "Trace out of date" : p.status}
        </span>
        <span className="studio-runtime-status">{p.runtime}</span>
        <div />
        <CursorPosition editorRef={p.editorRef} />
        <span className="studio-status-language">
          {labels[p.language]} · UTF-8
        </span>
        <button
          title="Workspace settings"
          onClick={() => {
            setPanel("settings");
            update({ explorer: true });
          }}
        >
          {prefs.mode.charAt(0).toUpperCase() + prefs.mode.slice(1)}{" "}
          <Settings2 size={11} />
        </button>
      </footer>
      <CommandPalette
        open={palette}
        onOpenChange={setPalette}
        commands={commands}
      />
    </main>
  );
}
