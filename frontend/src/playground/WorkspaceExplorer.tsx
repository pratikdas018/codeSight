import { useState, type ReactNode } from "react";
import {
  FileCode2,
  FolderOpen,
  Plus,
  RotateCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type {
  CodeSnippet,
  ExecutionHistoryRecord,
  SupportedLanguage,
} from "../utils/types";
export interface StudioExample {
  id: string;
  title: string;
  language: SupportedLanguage;
  description: string;
  concept: string;
  difficulty: string;
  code: string;
}
export interface ExplorerProps {
  panel: "explorer" | "examples" | "history" | "settings";
  title: string;
  filename: string;
  dirty: boolean;
  snippets: CodeSnippet[];
  history: ExecutionHistoryRecord[];
  currentId: string | null;
  refreshing: boolean;
  examples: StudioExample[];
  accountContent: ReactNode;
  settingsContent: ReactNode;
  onNew: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string, title: string) => void;
  onHistory: (record: ExecutionHistoryRecord) => void;
  onExample: (example: StudioExample, learn?: boolean) => void;
  onRefresh: () => void;
  onClose: () => void;
}
export function WorkspaceExplorer(p: ExplorerProps) {
  const [query, setQuery] = useState("");
  return (
    <aside
      className="studio-explorer"
      aria-label={
        p.panel === "settings"
          ? "Workspace settings"
          : p.panel === "examples"
            ? "Example programs"
            : p.panel === "history"
              ? "Execution history"
              : "Workspace explorer"
      }
    >
      <div className="studio-panel-heading">
        <span>
          {p.panel === "settings"
            ? "Personalize your space"
            : p.panel === "history"
              ? "Execution history"
              : p.panel === "examples"
                ? "Find your next aha."
                : "Explorer"}
        </span>
        <button
          aria-label="Close explorer"
          title="Close explorer"
          onClick={p.onClose}
        >
          <X size={14} />
        </button>
      </div>
      <div className="studio-explorer-body">
        {p.panel === "settings" ? (
          <>
            {p.settingsContent}
            {p.accountContent}
          </>
        ) : p.panel === "examples" ? (
          <>
            <p className="studio-muted">Small programs. Big discoveries.</p>
            <label className="studio-search">
              <Search size={13} />
              <input
                aria-label="Search examples"
                placeholder="Search a concept or language…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            {p.examples
              .filter((example) =>
                `${example.title} ${example.language} ${example.concept}`
                  .toLowerCase()
                  .includes(query.toLowerCase()),
              )
              .map((example) => (
                <article className="studio-example" key={example.id}>
                  <span>
                    {example.language} · {example.difficulty}
                  </span>
                  <h3>{example.title}</h3>
                  <p>{example.description}</p>
                  <small>{example.concept}</small>
                  <div>
                    <button onClick={() => p.onExample(example)}>
                      Open example
                    </button>
                    <button onClick={() => p.onExample(example, true)}>
                      Learn
                    </button>
                  </div>
                </article>
              ))}
          </>
        ) : p.panel === "history" ? (
          <>
            <div className="studio-subheading">
              <h3>Your recent runs</h3>
              <button
                aria-label="Refresh history"
                disabled={p.refreshing}
                onClick={p.onRefresh}
              >
                <RotateCw size={13} />
              </button>
            </div>
            {p.history.map((record) => (
              <button
                className="studio-file-row history"
                key={record.id}
                onClick={() => p.onHistory(record)}
              >
                <FileCode2 size={15} />
                <span>
                  {record.codeSnippet.title}
                  <small>
                    {record.codeSnippet.language} ·{" "}
                    {new Date(record.createdAt).toLocaleDateString()}
                  </small>
                  <code>
                    {record.output?.slice(0, 90) || "No captured output"}
                  </code>
                </span>
              </button>
            ))}
            {!p.history.length && (
              <p className="studio-muted">
                Your saved snippet runs will appear here. Save a program, then
                run it to keep a source snapshot.
              </p>
            )}
          </>
        ) : (
          <>
            <div className="studio-workspace-label">
              <FolderOpen size={15} />
              <span>{p.title || "Untitled workspace"}</span>
              <button
                aria-label="New workspace"
                title="New workspace"
                onClick={p.onNew}
              >
                <Plus size={14} />
              </button>
            </div>
            <div className="studio-current-file">
              <FileCode2 size={15} />
              <span>{p.filename}</span>
              {p.dirty && (
                <span className="studio-unsaved-dot" title="Unsaved changes" />
              )}
            </div>
            <p className="studio-single-source">One source file per program.</p>
            <div className="studio-subheading">
              <h3>Saved workspaces</h3>
              <button
                title="Refresh saved workspaces"
                aria-label="Refresh saved workspaces"
                disabled={p.refreshing}
                onClick={p.onRefresh}
              >
                <RotateCw size={13} />
              </button>
            </div>
            {p.snippets.map((snippet) => (
              <div
                className={`studio-saved-file ${p.currentId === snippet.id ? "selected" : ""}`}
                key={snippet.id}
              >
                <button
                  className="studio-file-row"
                  onClick={() => p.onOpen(snippet.id)}
                >
                  <FileCode2 size={14} />
                  <span>
                    {snippet.title}
                    <small>
                      {snippet.language} · {snippet.executionCount ?? 0} runs
                    </small>
                  </span>
                </button>
                <button
                  className="studio-delete"
                  aria-label={`Delete ${snippet.title}`}
                  title={`Delete ${snippet.title}`}
                  onClick={() => p.onDelete(snippet.id, snippet.title)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
            {!p.snippets.length && (
              <p className="studio-muted">
                A home for your experiments. Save this program to find it here
                next time.
              </p>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
