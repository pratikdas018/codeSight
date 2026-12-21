import {
  lazy,
  Suspense,
  startTransition,
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { MotionConfig } from "framer-motion";
import type { OnMount } from "@monaco-editor/react";
import { WorkspaceSkeleton } from "../components/WorkspaceSkeleton";
const Editor = lazy(() => import("../editor/WorkspaceEditor"));
import type * as Monaco from "monaco-editor";
import { useLocation, useNavigate } from "react-router-dom";
import { FeedbackPanel } from "../components/FeedbackPanel";
import { HelpPanel } from "../components/HelpPanel";
import { RuntimeManagerPanel } from "../components/RuntimeManagerPanel";
import { ToastViewport } from "../components/ToastViewport";
import { UpdateModal } from "../components/UpdateModal";
import { useAuth } from "../hooks/useAuth";
import { useAutoUpdate } from "../hooks/useAutoUpdate";
import { usePlayback } from "../hooks/usePlayback";
import {
  saveFeedbackRecord,
  type FeedbackCategory,
} from "../services/feedbackService";
import {
  trackExecutionLogSafe,
  trackUserActivitySafe,
  trackVisualizationSessionSafe,
} from "../services/analyticsService";
import {
  createExecutionHistory,
  listExecutionHistory,
} from "../services/historyService";
import {
  createSnippet,
  deleteSnippet as deleteSnippetRecord,
  getSnippetById,
  listSnippets,
  updateSnippet,
} from "../services/snippetService";
import {
  executeCodeRequest,
  fetchRuntimeHealth,
  fetchRuntimeManager,
  backendReadiness,
  type RuntimeManagerSnapshot,
} from "../utils/api";
import type { ConnectionState } from "../utils/backendReadiness";
import type { ExecutionTrace } from "../engine/types";
import { normalizeAuthEmail, validateEmailAddress } from "../utils/auth";
import type {
  CodeSnippet,
  ExecutionHistoryRecord,
  Notice,
  SupportedLanguage,
} from "../utils/types";
import {
  buildSuggestedFileName,
  inferLanguageFromPath,
  type MenuActionEvent,
  type RecentFileRecord,
} from "../utils/desktop";
import { formatDate } from "../utils/formatters";
import { createRendererLogger, logExecutionTrace } from "../utils/logger";
import { createExecutionClassroomFrame } from "../visualization/executionClassroom";
import type { BrandTheme } from "../brand";
import { useTheme } from "../context/ThemeContext";
import { FACTORIAL_CODE, parsePlaygroundLink } from "../config/playgroundLinks";
import "../styles/workspace-fonts.css";
import { PlaygroundShell } from "../playground/PlaygroundShell";
import {
  registerStudioThemes,
  studioThemeNames,
} from "../playground/editorThemes";
import type { StudioExample } from "../playground/WorkspaceExplorer";
import { getDefaultWorkspace } from "../services/workspaceService";
import { validateRuntimeTrace } from "../playground/validateRuntimeTrace";

const createClientLogId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const createEmptyTrace = (language: SupportedLanguage): ExecutionTrace => ({
  executionId: createClientLogId(),
  traceId: createClientLogId(),
  startedAt: new Date().toISOString(),
  completedAt: null,
  steps: [],
  traceFrames: [],
  traceSummary: {
    available: false,
    frameCount: 0,
    quality: "empty",
    source: "uninitialized",
    status: "empty",
    message: "Run your program to generate a visualization timeline.",
    error: "",
  },
  output: "",
  outputLines: [],
  error: "",
  executionTime: 0,
  timedOut: false,
  language,
  status: "completed",
  failurePhase: null,
  phases: {
    compile: null,
    run: null,
    trace: null,
  },
  mode: {
    selected: "trace",
    autoSelected: true,
    reason: "AlgoLoom has not analyzed this program yet.",
    traceStrategy: "full",
  },
  limits: {
    queueConcurrency: 1,
    queueDepthLimit: 0,
    compileTimeoutMs: 0,
    runTimeoutMs: 0,
    traceTimeoutMs: 0,
    memoryLimitMb: 0,
    cpuLimit: 0,
    pidsLimit: 0,
  },
  metrics: {
    queueTimeMs: 0,
    executionTimeMs: 0,
    compileTimeMs: 0,
    runTimeMs: 0,
    peakMemoryBytes: null,
    peakMemoryKb: null,
  },
  diagnostics: [],
  logs: {
    system: [],
    entries: [],
  },
  stdin: {
    provided: false,
    lineCount: 0,
    charCount: 0,
    preview: "",
  },
});

const languageLabels: Record<SupportedLanguage, string> = {
  javascript: "JavaScript",
  python: "Python",
  c: "C",
  cpp: "C++",
  java: "Java",
};

const monacoLanguageMap: Record<SupportedLanguage, string> = {
  javascript: "javascript",
  python: "python",
  c: "c",
  cpp: "cpp",
  java: "java",
};

const languageFiles: Record<SupportedLanguage, string> = {
  javascript: "main.js",
  python: "main.py",
  c: "main.c",
  cpp: "main.cpp",
  java: "Main.java",
};

type WorkspaceTab = "explorer" | "debugger" | "visualizer";
type ThemeMode = BrandTheme;
type SectionKey =
  "guide" | "variables" | "memory" | "flow" | "library" | "account";

interface RuntimeHealthSnapshot {
  connection: "checking" | "online" | "offline";
  executorMode: "local" | "remote";
  executionProvider: string;
  runtimeManager: RuntimeManagerSnapshot | null;
}

const defaultRuntimeHealth: RuntimeHealthSnapshot = {
  connection: "checking",
  executorMode: "local",
  executionProvider: "local",
  runtimeManager: null,
};

const monacoThemeMap: Record<ThemeMode, string> = {
  noctis: studioThemeNames.dark,
  graphite: studioThemeNames.dark,
  light: studioThemeNames.light,
};

const LANGUAGE_PRESETS: Record<
  SupportedLanguage,
  { title: string; code: string; headline: string; description: string }
> = {
  javascript: {
    title: "Square Accumulator",
    headline: "Trace JavaScript state line by line inside a focused workbench.",
    description:
      "Run code on the backend, scrub the execution timeline, and inspect variables as they change.",
    code: `function square(value) {
  const result = value * value;
  return result;
}

let total = 0;

for (let i = 1; i <= 3; i++) {
  total = total + square(i);
}

console.log("total", total);`,
  },
  python: {
    title: "Fibonacci Explorer",
    headline:
      "Watch Python execution unfold with variable snapshots and step playback.",
    description:
      "Use the editor, timeline, and memory view together to understand how each statement changes runtime state.",
    code: `def calculate_fibonacci(n):
    if n <= 1:
        return n
    else:
        return calculate_fibonacci(n - 1) + calculate_fibonacci(n - 2)


n_terms = 10
fib_sequence = []

for i in range(n_terms):
    fib_sequence.append(calculate_fibonacci(i))

print("Fibonacci Sequence:", fib_sequence)`,
  },
  c: {
    title: "Array Sum in C",
    headline: "Compile and inspect low-level programs in the same workspace.",
    description:
      "Use the same execution surface for compiled languages, with output capture and room for richer runtime views later.",
    code: `#include <stdio.h>

int main(void) {
    int values[] = {1, 2, 3, 4};
    int total = 0;

    for (int i = 0; i < 4; i++) {
        total += values[i];
    }

    printf("total %d\\n", total);
    return 0;
}`,
  },
  cpp: {
    title: "Vector Sum in C++",
    headline: "Run C++ safely and keep the same debugging rhythm.",
    description:
      "Switch languages without leaving the workbench, then inspect output, timing, and captured runtime context.",
    code: `#include <iostream>
#include <vector>

int main() {
    std::vector<int> values{1, 2, 3, 4};
    int total = 0;

    for (int value : values) {
        total += value;
    }

    std::cout << "total " << total << std::endl;
    return 0;
}`,
  },
  java: {
    title: "Java Loop Demo",
    headline: "Compile Java in a consistent visual debugger shell.",
    description:
      "Use one interface for editing, running, saving, and revisiting execution history across languages.",
    code: `public class Main {
    public static void main(String[] args) {
        int total = 0;

        for (int i = 1; i <= 4; i++) {
            total += i;
        }

        System.out.println("total " + total);
    }
}`,
  },
};

const normalizeTracePayload = (
  incomingTrace: ExecutionTrace,
): ExecutionTrace => {
  const frames =
    incomingTrace.traceFrames?.length > 0
      ? incomingTrace.traceFrames
      : (incomingTrace.steps ?? []);

  return {
    ...incomingTrace,
    steps: frames,
    traceFrames: frames,
    traceSummary: incomingTrace.traceSummary ?? {
      available: frames.length > 0,
      frameCount: frames.length,
      quality: frames.length > 0 ? "full" : "empty",
      source: "legacy-response",
      status: frames.length > 0 ? "ready" : "empty",
      message:
        frames.length > 0
          ? `Playback is ready with ${frames.length} execution frame${frames.length === 1 ? "" : "s"}.`
          : "Run your program to generate a visualization timeline.",
      error: "",
    },
  };
};

const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  Boolean(
    target.closest(
      'input, textarea, select, button, a, summary, [role="textbox"], [role="separator"], [role="tab"], [contenteditable="true"], .monaco-editor',
    ),
  );

interface HomePageProps {
  onGlobalNotice?: (notice: Notice) => void;
}

const HomePageContent = ({ onGlobalNotice }: HomePageProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const rendererLogger = useMemo(() => createRendererLogger("WORKBENCH"), []);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const { resolvedTheme } = useTheme();
  const themeMode: ThemeMode = resolvedTheme === "dark" ? "noctis" : "light";
  const [entry] = useState(() => parsePlaygroundLink(location.search));
  const [language, setLanguage] = useState<SupportedLanguage>(
    entry.language ?? "python",
  );
  const [title, setTitle] = useState(
    entry.labExample?.title ?? (entry.example
      ? "Factorial recursion"
      : LANGUAGE_PRESETS[entry.language ?? "python"].title),
  );
  const [code, setCode] = useState(
    entry.labExample?.source ?? (entry.example
      ? FACTORIAL_CODE
      : LANGUAGE_PRESETS[entry.language ?? "python"].code),
  );
  const [savedDocument, setSavedDocument] = useState(() => ({
    code,
    title,
    language,
  }));
  const [executedDocument, setExecutedDocument] = useState<{
    code: string;
    language: SupportedLanguage;
  } | null>(null);
  const isDirty =
    savedDocument.code !== code ||
    savedDocument.title !== title ||
    savedDocument.language !== language;
  const confirmReplace = () =>
    !isDirty ||
    window.confirm("You have unsaved changes. Replace the current program?");
  const executionInFlight = useRef(false);
  const pendingRun = useRef<AbortController | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState | "executing" | "execution-failed">("checking");
  const [connectionMessage, setConnectionMessage] = useState("");
  useEffect(() => () => pendingRun.current?.abort(), []);
  useEffect(() => {
    const controller = new AbortController();
    void backendReadiness.ensure(language, controller.signal, state => {
      setConnectionState(state);
      if (state === "runtime-ready") setRuntimeHealth(current => ({ ...current, connection: "online" }));
    }).catch(error => {
      if (!controller.signal.aborted) setConnectionMessage(error.message);
    });
    return () => controller.abort();
  }, [language]);
  const saveInFlight = useRef(false);
  const documentGeneration = useRef(0);
  const [programInput, setProgramInput] = useState("");
  const [trace, setTrace] = useState<ExecutionTrace>(() =>
    createEmptyTrace(entry.language ?? "python"),
  );
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [snippets, setSnippets] = useState<CodeSnippet[]>([]);
  const [history, setHistory] = useState<ExecutionHistoryRecord[]>([]);
  const [currentSnippetId, setCurrentSnippetId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isManagingDesktopFiles, setIsManagingDesktopFiles] = useState(false);
  const [desktopFilePath, setDesktopFilePath] = useState<string | null>(null);
  const [desktopFileName, setDesktopFileName] = useState<string | null>(null);
  const [recentFiles, setRecentFiles] = useState<RecentFileRecord[]>([]);
  const [runtimeHealth, setRuntimeHealth] =
    useState<RuntimeHealthSnapshot>(defaultRuntimeHealth);
  const [isRefreshingRuntimeManager, setIsRefreshingRuntimeManager] =
    useState(false);
  const { user, logout } = useAuth();
  const isDesktop = Boolean(window.electronAPI?.env.isElectron);
  const {
    updateState,
    isModalOpen: isUpdateModalOpen,
    setIsModalOpen: setIsUpdateModalOpen,
    checkForUpdates,
    downloadUpdate,
    cancelUpdateDownload,
    quitAndInstallUpdate,
  } = useAutoUpdate();

  const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null);
  const decorationsRef =
    useRef<Monaco.editor.IEditorDecorationsCollection | null>(null);
  const monacoRef = useRef<typeof Monaco | null>(null);
  const traceContext = useRef<Monaco.editor.IContextKey<boolean> | null>(null);
  const revealFrameRef = useRef<number | null>(null);
  const centerNextRevealRef = useRef(false);
  const accountSectionRef = useRef<HTMLDivElement | null>(null);
  const appliedSearch = useRef(location.search);

  useEffect(() => {
    if (appliedSearch.current === location.search) return;
    const next = parsePlaygroundLink(location.search);
    if (!next.language) return;
    if (!confirmReplace()) {
      navigate(
        { pathname: location.pathname, search: appliedSearch.current },
        { replace: true },
      );
      return;
    }
    appliedSearch.current = location.search;
    setSavedDocument({
      language: next.language,
      title: next.labExample?.title ?? (next.example
        ? "Factorial recursion"
        : LANGUAGE_PRESETS[next.language].title),
      code: next.labExample?.source ?? (next.example
        ? FACTORIAL_CODE
        : LANGUAGE_PRESETS[next.language].code),
    });
    setLanguage(next.language);
    setTitle(
      next.labExample?.title ?? (next.example
        ? "Factorial recursion"
        : LANGUAGE_PRESETS[next.language].title),
    );
    setCode(
      next.labExample?.source ?? (next.example ? FACTORIAL_CODE : LANGUAGE_PRESETS[next.language].code),
    );
    documentGeneration.current += 1;
    setExecutedDocument(null);
    setTrace(createEmptyTrace(next.language));
    setCurrentStepIndex(0);
    setCurrentSnippetId(null);
    setDesktopFilePath(null);
    setDesktopFileName(null);
  }, [location.search]);

  useEffect(() => {
    if (parsePlaygroundLink(location.search).feedback) setIsFeedbackOpen(true);
  }, [location.search]);

  const openedHistory = useRef<string | null>(null);
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("history");
    if (!id || id === openedHistory.current) return;
    const record = history.find(
      (item) => item.id === id && item.userId === user?.id,
    );
    if (!record) return;
    openedHistory.current = id;
    if (!confirmReplace()) return;
    setSavedDocument({
      code: record.codeSnippet.code,
      title: record.codeSnippet.title,
      language: record.codeSnippet.language,
    });
    setLanguage(record.codeSnippet.language);
    setTitle(record.codeSnippet.title);
    setCode(record.codeSnippet.code);
    setCurrentSnippetId(null);
    setDesktopFilePath(null);
    setDesktopFileName(null);
    documentGeneration.current += 1;
    setExecutedDocument(null);
    setTrace(createEmptyTrace(record.codeSnippet.language));
    setCurrentStepIndex(0);
  }, [history, location.search, user?.id]);

  const stepDurationMs = Math.round(900 / playbackRate);
  const playbackFrames =
    trace.traceFrames.length > 0 ? trace.traceFrames : trace.steps;

  const { isPlaying, togglePlayback, stopPlayback, setIsPlaying } = usePlayback(
    playbackFrames.length,
    setCurrentStepIndex,
    stepDurationMs,
  );

  useEffect(() => {
    monacoRef.current?.editor.setTheme(monacoThemeMap[themeMode]);
  }, [themeMode]);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    const loadRuntimeHealth = async () => {
      try {
        const health = await fetchRuntimeHealth(controller.signal);

        if (!isMounted) {
          return;
        }

        setRuntimeHealth({
          connection: health.executionEnabled ? "online" : "offline",
          executorMode: health.executorMode,
          executionProvider: health.executionProvider,
          runtimeManager: health.runtimeManager,
        });
      } catch {
        if (!isMounted) {
          return;
        }

        rendererLogger.debug("Runtime health check failed.", {
          backendUrl: window.electronAPI?.env.backendUrl ?? "",
        });

        setRuntimeHealth((current) => ({
          ...current,
          connection: "offline",
        }));
      }
    };

    void loadRuntimeHealth();
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  const refreshRuntimeManager = useEffectEvent(async () => {
    setIsRefreshingRuntimeManager(true);

    try {
      const runtimeManager = await fetchRuntimeManager({ refresh: true });
      setRuntimeHealth((current) => ({
        ...current,
        connection: "online",
        runtimeManager,
      }));
    } catch {
      setRuntimeHealth((current) => ({
        ...current,
        connection: "offline",
      }));
      rendererLogger.error(
        "Runtime Manager refresh failed in the renderer.",
        undefined,
        {
          backendUrl: window.electronAPI?.env.backendUrl ?? "",
        },
      );
      setNotice({
        tone: "error",
        message:
          "AlgoLoom could not refresh local runtime status. Make sure the embedded backend is still running.",
      });
    } finally {
      setIsRefreshingRuntimeManager(false);
    }
  });

  const isTraceStale = Boolean(
    executedDocument &&
    (executedDocument.code !== code || executedDocument.language !== language),
  );
  useEffect(() => {
    traceContext.current?.set(
      Boolean(playbackFrames.length && !isTraceStale && !isExecuting),
    );
  }, [playbackFrames.length, isTraceStale, isExecuting]);
  useEffect(() => {
    if (isTraceStale) stopPlayback();
  }, [isTraceStale]);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (isDirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);
  const activeStep = playbackFrames[currentStepIndex] ?? null;
  const previousStep =
    currentStepIndex > 0
      ? (playbackFrames[currentStepIndex - 1] ?? null)
      : null;
  const deferredCode = useDeferredValue(executedDocument?.code ?? code);
  const codeLines = useMemo(() => deferredCode.split(/\r?\n/), [deferredCode]);
  const classroomFrame = useMemo(
    () =>
      createExecutionClassroomFrame({
        trace,
        step: activeStep,
        previousStep,
        steps: playbackFrames,
        currentStepIndex,
        codeLines,
        language,
      }),
    [
      activeStep,
      codeLines,
      currentStepIndex,
      language,
      playbackFrames,
      previousStep,
      trace,
    ],
  );
  const activeLineNumber = classroomFrame.lineNumber;

  const enrichSnippetsWithExecutionCounts = (
    snippetList: CodeSnippet[],
    historyList: ExecutionHistoryRecord[],
  ) => {
    const counts = historyList.reduce<Map<string, number>>(
      (accumulator, entry) => {
        accumulator.set(
          entry.snippetId,
          (accumulator.get(entry.snippetId) ?? 0) + 1,
        );
        return accumulator;
      },
      new Map<string, number>(),
    );

    return snippetList.map((snippet) => ({
      ...snippet,
      executionCount: counts.get(snippet.id) ?? 0,
    }));
  };

  const refreshWorkspaceData = async () => {
    if (!user) {
      setSnippets([]);
      setHistory([]);
      return;
    }

    setIsRefreshing(true);

    try {
      const [snippetList, historyList] = await Promise.all([
        listSnippets(user.id),
        listExecutionHistory(user.id),
      ]);

      setSnippets(enrichSnippetsWithExecutionCounts(snippetList, historyList));
      setHistory(historyList);
    } finally {
      setIsRefreshing(false);
    }
  };

  const refreshRecentFiles = async () => {
    if (!window.electronAPI) {
      return;
    }

    const nextRecentFiles = await window.electronAPI.getRecentFiles();
    setRecentFiles(nextRecentFiles);
  };

  const resetWorkspace = (nextLanguage: SupportedLanguage) => {
    documentGeneration.current += 1;
    setExecutedDocument(null);
    setTrace(createEmptyTrace(nextLanguage));
    setCurrentStepIndex(0);
    setCurrentSnippetId(null);
  };

  const applyEditorDocument = ({
    nextLanguage,
    nextTitle,
    nextCode,
    nextFilePath,
    nextFileName,
  }: {
    nextLanguage: SupportedLanguage;
    nextTitle: string;
    nextCode: string;
    nextFilePath: string | null;
    nextFileName: string | null;
  }) => {
    stopPlayback();
    setIsPlaying(false);

    startTransition(() => {
      setLanguage(nextLanguage);
      setTitle(nextTitle);
      setCode(nextCode);
      setDesktopFilePath(nextFilePath);
      setDesktopFileName(nextFileName);
      resetWorkspace(nextLanguage);
    });
  };

  const createNewDesktopFile = () => {
    if (!confirmReplace()) return;
    setSavedDocument({ code: "", title: "Untitled", language });
    applyEditorDocument({
      nextLanguage: language,
      nextTitle: "Untitled",
      nextCode: "",
      nextFilePath: null,
      nextFileName: null,
    });
    setNotice({
      tone: "success",
      message: "Started a new local file in the desktop workspace.",
    });
  };

  const openDesktopFile = async (filePath?: string) => {
    if (!confirmReplace()) return;
    if (!window.electronAPI) {
      return;
    }

    setIsManagingDesktopFiles(true);

    try {
      const result = await window.electronAPI.openFile(filePath);

      if (result.canceled || typeof result.content !== "string") {
        return;
      }

      const resolvedPath = result.filePath ?? filePath ?? null;
      const resolvedName =
        result.name ??
        (resolvedPath ? (resolvedPath.split(/[/\\]/).pop() ?? null) : null);
      const nextLanguage = inferLanguageFromPath(
        resolvedPath ?? resolvedName ?? languageFiles[language],
      );
      const nextTitle =
        resolvedName?.replace(/\.[^.]+$/, "") ||
        LANGUAGE_PRESETS[nextLanguage].title;
      setSavedDocument({
        code: result.content,
        title: nextTitle,
        language: nextLanguage,
      });
      applyEditorDocument({
        nextLanguage,
        nextTitle,
        nextCode: result.content,
        nextFilePath: resolvedPath,
        nextFileName: resolvedName,
      });
      if (user?.id) {
        void trackUserActivitySafe({
          userId: user.id,
          action: "open_file",
          language: nextLanguage,
          metadata: {
            source: "desktop_file",
            fileName: resolvedName,
          },
        });
      }
      await refreshRecentFiles();
      setNotice({
        tone: "success",
        message: `Loaded "${resolvedName ?? "local file"}" into the editor.`,
      });
    } catch (error) {
      rendererLogger.error("Desktop file open failed.", error, {
        requestedPath: filePath ?? "",
      });
      setNotice({
        tone: "error",
        message:
          error instanceof Error ? error.message : "Unable to open the file.",
      });
    } finally {
      setIsManagingDesktopFiles(false);
    }
  };

  const saveDesktopFile = async () => {
    if (!window.electronAPI) {
      return;
    }

    setIsManagingDesktopFiles(true);

    try {
      const result = await window.electronAPI.saveFile({
        filePath: desktopFilePath,
        content: code,
        suggestedName: buildSuggestedFileName(title, language),
      });

      if (result.canceled) {
        return;
      }

      const nextFileName =
        result.name ??
        desktopFileName ??
        buildSuggestedFileName(title, language);
      setSavedDocument({ code, title, language });
      setDesktopFilePath(result.filePath ?? desktopFilePath);
      setDesktopFileName(nextFileName);
      if (user?.id) {
        void trackUserActivitySafe({
          userId: user.id,
          action: "save_file",
          language,
          metadata: {
            destination: "desktop_file",
            fileName: nextFileName,
          },
        });
      }
      await refreshRecentFiles();
      setNotice({
        tone: "success",
        message: `Saved "${nextFileName}" to your device.`,
      });
    } catch (error) {
      rendererLogger.error("Desktop file save failed.", error, {
        filePath: desktopFilePath ?? "",
        language,
      });
      setNotice({
        tone: "error",
        message:
          error instanceof Error ? error.message : "Unable to save the file.",
      });
    } finally {
      setIsManagingDesktopFiles(false);
    }
  };

  const saveDesktopSnippet = async () => {
    if (!window.electronAPI) {
      return;
    }

    setIsManagingDesktopFiles(true);

    try {
      const savedSnippet = await window.electronAPI.saveSnippetLocally({
        title: title.trim() || "Untitled snippet",
        language,
        code,
      });
      if (user?.id) {
        void trackUserActivitySafe({
          userId: user.id,
          action: "save_file",
          language,
          metadata: {
            destination: "local_snippet",
            title: savedSnippet.title,
          },
        });
      }

      setNotice({
        tone: "success",
        message: `Saved "${savedSnippet.title}" as a local AlgoLoom snippet.`,
      });
    } catch (error) {
      rendererLogger.error("Local snippet save failed.", error, {
        language,
      });
      setNotice({
        tone: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to save the local snippet.",
      });
    } finally {
      setIsManagingDesktopFiles(false);
    }
  };

  const openLocalDesktopSnippet = async () => {
    if (!confirmReplace()) return;
    if (!window.electronAPI) {
      return;
    }

    setIsManagingDesktopFiles(true);

    try {
      const result = await window.electronAPI.openLocalSnippet();

      if (result.canceled || !result.snippet) {
        return;
      }
      setSavedDocument({
        code: result.snippet.code,
        title: result.snippet.title,
        language: result.snippet.language,
      });
      applyEditorDocument({
        nextLanguage: result.snippet.language,
        nextTitle: result.snippet.title,
        nextCode: result.snippet.code,
        nextFilePath: result.filePath ?? result.snippet.filePath,
        nextFileName:
          (result.filePath ?? result.snippet.filePath).split(/[/\\]/).pop() ??
          null,
      });
      if (user?.id) {
        void trackUserActivitySafe({
          userId: user.id,
          action: "open_file",
          language: result.snippet.language,
          metadata: {
            source: "local_snippet",
            title: result.snippet.title,
          },
        });
      }
      setNotice({
        tone: "success",
        message: `Loaded local snippet "${result.snippet.title}".`,
      });
    } catch (error) {
      rendererLogger.error("Local snippet open failed.", error);
      setNotice({
        tone: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to load the local snippet.",
      });
    } finally {
      setIsManagingDesktopFiles(false);
    }
  };

  useEffect(() => {
    if (!user) {
      setSnippets([]);
      setHistory([]);
      setCurrentSnippetId(null);
      return;
    }

    refreshWorkspaceData().catch((error) => {
      rendererLogger.error("Workspace data refresh failed.", error, {
        userId: user.id,
      });
      setNotice({
        tone: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to load account data.",
      });
    });
  }, [user]);

  const handleDesktopMenuAction = useEffectEvent((event: MenuActionEvent) => {
    switch (event.type) {
      case "file:new":
        createNewDesktopFile();
        return;
      case "file:open":
        void openDesktopFile();
        return;
      case "file:open-recent":
        if (event.filePath) {
          void openDesktopFile(event.filePath);
        }
        return;
      case "file:save":
        void saveDesktopFile();
        return;
      case "file:save-local-snippet":
        void saveDesktopSnippet();
        return;
      case "file:load-local-snippet":
        void openLocalDesktopSnippet();
        return;
      case "run:execute":
        void runCode();
        return;
    }
  });

  useEffect(() => {
    if (!isDesktop || !window.electronAPI) {
      return;
    }

    refreshRecentFiles().catch(() => undefined);
    const unsubscribe = window.electronAPI.onMenuAction((event) => {
      handleDesktopMenuAction(event);
    });

    return unsubscribe;
    // Effect Events read the current render without re-subscribing on each render.
  }, [isDesktop]);

  useEffect(() => {
    if (
      currentStepIndex >= playbackFrames.length &&
      playbackFrames.length > 0
    ) {
      setCurrentStepIndex(playbackFrames.length - 1);
    }
  }, [currentStepIndex, playbackFrames.length]);

  useEffect(() => {
    if (isExecuting) {
      return;
    }

    if (playbackFrames.length > 0) {
      rendererLogger.runtime("Playback frames initialized in the renderer.", {
        executionId: trace.executionId,
        traceId: trace.traceId,
        language: trace.language,
        frameCount: playbackFrames.length,
        traceStatus: trace.traceSummary.status,
        traceQuality: trace.traceSummary.quality,
      });
      return;
    }

    if (trace.status === "completed") {
      rendererLogger.warn(
        "Execution completed without playback frames in the renderer.",
        {
          executionId: trace.executionId,
          traceId: trace.traceId,
          language: trace.language,
          traceStatus: trace.traceSummary.status,
          traceError: trace.traceSummary.error,
        },
      );
    }
  }, [
    isExecuting,
    playbackFrames.length,
    rendererLogger,
    trace.executionId,
    trace.language,
    trace.status,
    trace.traceId,
    trace.traceSummary.error,
    trace.traceSummary.quality,
    trace.traceSummary.status,
  ]);

  const focusDiagnostic = useEffectEvent(
    (diagnostic: ExecutionTrace["diagnostics"][number]) => {
      if (!diagnostic.line) {
        return;
      }

      const editor = editorRef.current;
      const monaco = monacoRef.current;

      if (!editor || !monaco) {
        return;
      }

      const column = Math.max(1, diagnostic.column ?? 1);
      editor.focus();
      editor.setPosition({ lineNumber: diagnostic.line, column });
      editor.revealPositionInCenter(
        { lineNumber: diagnostic.line, column },
        matchMedia("(prefers-reduced-motion: reduce)").matches
          ? monaco.editor.ScrollType.Immediate
          : monaco.editor.ScrollType.Smooth,
      );
    },
  );

  const syncEditorToLine = useEffectEvent(
    (lineNumber: number, column = 1, options: { center?: boolean } = {}) => {
      const editor = editorRef.current;
      const monaco = monacoRef.current;

      if (!editor || !monaco || lineNumber < 1) {
        return;
      }

      if (typeof revealFrameRef.current === "number") {
        window.cancelAnimationFrame(revealFrameRef.current);
      }

      revealFrameRef.current = window.requestAnimationFrame(() => {
        const safeColumn = Math.max(1, column);
        const model = editor.getModel();
        const targetLine = model
          ? Math.min(Math.max(lineNumber, 1), model.getLineCount())
          : lineNumber;
        const position = {
          lineNumber: targetLine,
          column: safeColumn,
        };
        const visibleRange = editor.getVisibleRanges()[0];
        const visibleLineCount = visibleRange
          ? visibleRange.endLineNumber - visibleRange.startLineNumber + 1
          : 0;
        const edgeBuffer = Math.max(3, Math.ceil(visibleLineCount * 0.22));
        const isVisible = visibleRange
          ? targetLine >= visibleRange.startLineNumber &&
            targetLine <= visibleRange.endLineNumber
          : false;
        const isNearViewportEdge =
          !visibleRange ||
          targetLine <= visibleRange.startLineNumber + edgeBuffer ||
          targetLine >= visibleRange.endLineNumber - edgeBuffer;

        editor.setPosition(position);

        if (options.center || !isVisible || isNearViewportEdge) {
          const lineHeight = editor.getOption(
            monaco.editor.EditorOption.lineHeight,
          );
          const editorHeight = editor.getLayoutInfo().height;
          const centeredTop = Math.max(
            0,
            editor.getTopForLineNumber(targetLine) -
              editorHeight / 2 +
              lineHeight / 2,
          );

          editor.setScrollTop(
            centeredTop,
            matchMedia("(prefers-reduced-motion: reduce)").matches
              ? monaco.editor.ScrollType.Immediate
              : monaco.editor.ScrollType.Smooth,
          );
          editor.revealLineInCenter(
            targetLine,
            matchMedia("(prefers-reduced-motion: reduce)").matches
              ? monaco.editor.ScrollType.Immediate
              : monaco.editor.ScrollType.Smooth,
          );
        } else {
          editor.revealLine(
            targetLine,
            matchMedia("(prefers-reduced-motion: reduce)").matches
              ? monaco.editor.ScrollType.Immediate
              : monaco.editor.ScrollType.Smooth,
          );
        }

        revealFrameRef.current = null;
      });
    },
  );

  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    decorationsRef.current = editor.createDecorationsCollection([]);
    traceContext.current = editor.createContextKey(
      "algoloom.traceReady",
      Boolean(playbackFrames.length && !isTraceStale && !isExecuting),
    );
    editor.addAction({
      id: "algoloom.run",
      label: "Run & Visualize",
      keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter],
      run: () => editorShortcut("run"),
    });
    editor.addAction({
      id: "algoloom.save",
      label: "Save workspace",
      keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS],
      run: () => editorShortcut("save"),
    });
    editor.addAction({
      id: "algoloom.next",
      precondition: "algoloom.traceReady",
      label: "Next execution step",
      keybindings: [monaco.KeyCode.F8],
      run: () => editorShortcut("next"),
    });
    editor.addAction({
      id: "algoloom.previous",
      precondition: "algoloom.traceReady",
      label: "Previous execution step",
      keybindings: [monaco.KeyMod.Shift | monaco.KeyCode.F8],
      run: () => editorShortcut("previous"),
    });

    monaco.editor.setTheme(monacoThemeMap[themeMode]);
  };

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;

    if (!editor || !monaco || !decorationsRef.current) {
      return;
    }

    if (!activeLineNumber || isTraceStale) {
      decorationsRef.current.set([]);
      return;
    }

    decorationsRef.current.set([
      {
        range: new monaco.Range(activeLineNumber, 1, activeLineNumber, 1),
        options: {
          isWholeLine: true,
          className: "current-execution-line",
          linesDecorationsClassName: "current-execution-gutter",
        },
      },
    ]);
    const shouldCenter = centerNextRevealRef.current;
    centerNextRevealRef.current = false;
    syncEditorToLine(activeLineNumber, 1, { center: shouldCenter });
  }, [activeLineNumber, currentStepIndex, isTraceStale, syncEditorToLine]);

  useEffect(
    () => () => {
      if (typeof revealFrameRef.current === "number") {
        window.cancelAnimationFrame(revealFrameRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    const model = editor?.getModel();

    if (!editor || !monaco || !model) {
      return;
    }

    const markers = (isTraceStale ? [] : trace.diagnostics)
      .filter((diagnostic) => typeof diagnostic.line === "number")
      .map((diagnostic) => ({
        startLineNumber: Math.max(1, diagnostic.line ?? 1),
        startColumn: Math.max(1, diagnostic.column ?? 1),
        endLineNumber: Math.max(1, diagnostic.endLine ?? diagnostic.line ?? 1),
        endColumn: Math.max(
          2,
          diagnostic.endColumn ?? (diagnostic.column ?? 1) + 1,
        ),
        severity:
          diagnostic.severity === "warning"
            ? monaco.MarkerSeverity.Warning
            : diagnostic.severity === "info"
              ? monaco.MarkerSeverity.Info
              : monaco.MarkerSeverity.Error,
        source: diagnostic.source,
        code: diagnostic.code,
        message: [diagnostic.summary, diagnostic.detail]
          .filter(Boolean)
          .join("\n\n"),
      }));

    monaco.editor.setModelMarkers(model, "codesight-runtime", markers);

    return () => {
      monaco.editor.setModelMarkers(model, "codesight-runtime", []);
    };
  }, [language, trace.diagnostics, isTraceStale]);

  const runCode = async () => {
    if (executionInFlight.current) return;
    // Monaco owns the live model. Read it at the action boundary so a shortcut
    // immediately after an edit cannot run a previous React render's source.
    const executionCode = editorRef.current?.getValue() ?? code;
    executionInFlight.current = true;
    const controller = new AbortController();
    pendingRun.current = controller;
    setConnectionMessage("");
    const requestDocument = documentGeneration.current;

    stopPlayback();
    setIsExecuting(true);

    try {
      const rawTrace = await executeCodeRequest(
        executionCode,
        language,
        programInput,
        { signal: controller.signal, onState: setConnectionState },
      );
      if (requestDocument !== documentGeneration.current) return;
      validateRuntimeTrace(rawTrace);
      setConnectionState(rawTrace.status === "completed" ? "runtime-ready" : "execution-failed");
      const nextTrace = normalizeTracePayload(rawTrace);
      setExecutedDocument({ code: executionCode, language });
      logExecutionTrace(nextTrace, {
        trigger: "runCode",
      });
      centerNextRevealRef.current = true;
      setTrace(nextTrace);
      setRuntimeHealth((current) => ({
        ...current,
        connection: "online",
      }));
      setCurrentStepIndex(0);
      setIsPlaying(false);
      const nextPlaybackFrames =
        nextTrace.traceFrames.length > 0
          ? nextTrace.traceFrames
          : nextTrace.steps;

      if (nextTrace.status !== "completed") {
        if (user?.id) {
          void trackUserActivitySafe({
            userId: user.id,
            action: nextTrace.error ? "runtime_error" : "failed_execution",
            language,
            metadata: {
              status: nextTrace.status,
              executionTime: nextTrace.executionTime,
              failurePhase: nextTrace.failurePhase,
            },
          });
        }
        const primaryDiagnostic = nextTrace.diagnostics[0];
        const timeoutHint =
          nextTrace.timedOut && !programInput.trim()
            ? " If your program expects input, add it in the Program Input box before running again."
            : "";
        setNotice({
          tone: "error",
          message: `${languageLabels[language]} ${nextTrace.status.replace(/_/g, " ")} in ${nextTrace.executionTime}ms. ${(primaryDiagnostic?.summary ?? nextTrace.error) || "Execution failed."}${timeoutHint}`,
        });
        if (primaryDiagnostic?.line) {
          focusDiagnostic(primaryDiagnostic);
        }

        if (nextTrace.status === "runtime_missing") {
          void refreshRuntimeManager();
        }
      } else {
        if (user?.id) {
          void trackUserActivitySafe({
            userId: user.id,
            action: "code_execution",
            language,
            metadata: {
              executionTime: nextTrace.executionTime,
              stepCount: nextPlaybackFrames.length,
              traceStatus: nextTrace.traceSummary.status,
            },
          });
        }
      }

      if (!user || !currentSnippetId) {
        if (user?.id) {
          void trackExecutionLogSafe({
            userId: user.id,
            language,
            code: executionCode,
            trace: nextTrace,
            metadata: {
              hadSavedSnippet: false,
              stdinLength: programInput.length,
            },
          });
        }
        return;
      }

      try {
        await trackExecutionLogSafe({
          userId: user.id,
          language,
          code: executionCode,
          trace: nextTrace,
          metadata: {
            snippetId: currentSnippetId,
            stdinLength: programInput.length,
          },
        });
        await createExecutionHistory({
          userId: user.id,
          snippetId: currentSnippetId,
          source: { title, language, code: executionCode },
          runtimeStatus: nextTrace.timedOut
            ? "timeout"
            : nextTrace.status === "completed"
              ? "completed"
              : "error",
          output:
            nextTrace.output || nextTrace.outputLines.join("\n") || undefined,
          executionTime: nextTrace.executionTime,
        });
        await refreshWorkspaceData();
      } catch (error) {
        rendererLogger.error(
          "Execution history persistence failed after a completed run.",
          error,
          {
            snippetId: currentSnippetId,
            language,
          },
        );
        setNotice({
          tone: "error",
          message:
            error instanceof Error
              ? error.message
              : "Execution ran, but history could not be saved.",
        });
      }
    } catch (error) {
      if (requestDocument !== documentGeneration.current) return;
      if (controller.signal.aborted) {
        setConnectionMessage("Waiting cancelled. Your code is unchanged.");
        setConnectionState("unavailable");
        return;
      }
      setConnectionMessage(error instanceof Error ? error.message : "Execution failed.");
      const message =
        error instanceof Error ? error.message : "Unable to execute code.";
      rendererLogger.error("Run request failed in the renderer.", error, {
        language,
        hasProgramInput: Boolean(programInput.trim()),
      });

      setExecutedDocument({ code: executionCode, language });
      setTrace({
        ...createEmptyTrace(language),
        status: "internal_error",
        error: message,
      });
      if (/fetch|network|backend request failed/i.test(message)) {
        setRuntimeHealth((current) => ({
          ...current,
          connection: "offline",
        }));
      }
      setNotice({
        tone: "error",
        message,
      });
    } finally {
      pendingRun.current = null;
      executionInFlight.current = false;
      setIsExecuting(false);
    }
  };

  const saveCode = async () => {
    if (!user) {
      setNotice({
        tone: "error",
        message: "Your session expired. Log in again to save snippets.",
      });
      return;
    }

    if (saveInFlight.current) return;
    saveInFlight.current = true;
    const sourceToSave = editorRef.current?.getValue() ?? code;
    const savedDocumentGeneration = documentGeneration.current;
    setIsSaving(true);

    try {
      const workspaceId = currentSnippetId
        ? snippets.find((snippet) => snippet.id === currentSnippetId)
            ?.workspaceId
        : (await getDefaultWorkspace(user.id)).id;
      const snippetPayload = {
        userId: user.id,
        workspaceId,
        title: title.trim() || "Untitled snippet",
        language,
        code: sourceToSave,
      };
      const savedSnippet = currentSnippetId
        ? await updateSnippet(currentSnippetId, snippetPayload)
        : await createSnippet(snippetPayload);

      if (savedDocumentGeneration !== documentGeneration.current) {
        await refreshWorkspaceData();
        setNotice({
          tone: "success",
          message:
            "Saved the previous document. Your current source is unchanged.",
        });
        return;
      }
      setSavedDocument({
        code: savedSnippet.code,
        title: savedSnippet.title,
        language: savedSnippet.language,
      });
      setCurrentSnippetId(savedSnippet.id);
      setTitle((current) => (current === title ? savedSnippet.title : current));
      void trackUserActivitySafe({
        userId: user.id,
        action: "save_file",
        language,
        metadata: {
          destination: "supabase_snippet",
          snippetId: savedSnippet.id,
          mode: currentSnippetId ? "update" : "create",
        },
      });
      await refreshWorkspaceData();
      setNotice({
        tone: "success",
        message: `${currentSnippetId ? "Updated" : "Saved"} "${savedSnippet.title}" to your dashboard.`,
      });
    } catch (error) {
      rendererLogger.error("Cloud snippet save failed.", error, {
        currentSnippetId: currentSnippetId ?? "",
        language,
      });
      setNotice({
        tone: "error",
        message:
          error instanceof Error ? error.message : "Unable to save code.",
      });
    } finally {
      saveInFlight.current = false;
      setIsSaving(false);
    }
  };

  const loadSnippet = async (snippetId: string) => {
    if (!confirmReplace()) return;
    if (!user) {
      return;
    }

    try {
      const snippet = await getSnippetById(snippetId, user.id);
      stopPlayback();
      setSavedDocument({
        code: snippet.code,
        title: snippet.title,
        language: snippet.language,
      });
      setLanguage(snippet.language);
      setCurrentSnippetId(snippet.id);
      setTitle(snippet.title);
      setCode(snippet.code);
      setDesktopFilePath(null);
      setDesktopFileName(null);
      documentGeneration.current += 1;
      setExecutedDocument(null);
      setTrace(createEmptyTrace(snippet.language));
      setCurrentStepIndex(0);
      setNotice({
        tone: "success",
        message: `Loaded "${snippet.title}" into the editor.`,
      });
      void trackUserActivitySafe({
        userId: user.id,
        action: "open_file",
        language: snippet.language,
        metadata: {
          source: "supabase_snippet",
          snippetId: snippet.id,
        },
      });
    } catch (error) {
      rendererLogger.error("Snippet load failed.", error, {
        snippetId,
      });
      setNotice({
        tone: "error",
        message:
          error instanceof Error ? error.message : "Unable to load snippet.",
      });
    }
  };

  const loadLinkedSnippet = useEffectEvent((id: string) => {
    void loadSnippet(id);
  });
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("snippet");
    if (
      user?.id &&
      id &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    )
      loadLinkedSnippet(id);
  }, [location.search, user?.id]);

  const deleteSnippet = async (snippetId: string, snippetTitle: string) => {
    if (!user) {
      return;
    }

    try {
      await deleteSnippetRecord(snippetId, user.id);
      if (currentSnippetId === snippetId) {
        setCurrentSnippetId(null);
      }
      await refreshWorkspaceData();
      setNotice({
        tone: "success",
        message: `Deleted "${snippetTitle}" from your library.`,
      });
    } catch (error) {
      rendererLogger.error("Snippet delete failed.", error, {
        snippetId,
      });
      setNotice({
        tone: "error",
        message:
          error instanceof Error ? error.message : "Unable to delete snippet.",
      });
    }
  };

  const handleLanguageChange = (nextLanguage: SupportedLanguage) => {
    if (nextLanguage === language || !confirmReplace()) return;
    setSavedDocument({
      ...LANGUAGE_PRESETS[nextLanguage],
      language: nextLanguage,
    });
    stopPlayback();
    setIsPlaying(false);
    setLanguage(nextLanguage);
    setTitle(LANGUAGE_PRESETS[nextLanguage].title);
    setCode(LANGUAGE_PRESETS[nextLanguage].code);
    setDesktopFilePath(null);
    setDesktopFileName(null);
    documentGeneration.current += 1;
    setExecutedDocument(null);
    setTrace(createEmptyTrace(nextLanguage));
    setCurrentStepIndex(0);
    setCurrentSnippetId(null);

    if (user?.id) {
      void trackUserActivitySafe({
        userId: user.id,
        action: "language_switch",
        language: nextLanguage,
        metadata: {
          previousLanguage: language,
        },
      });
    }
  };

  const handleLogout = async () => {
    if (!confirmReplace()) return;
    try {
      await logout();
      onGlobalNotice?.({
        tone: "success",
        message: "Signed out of your Supabase session.",
      });
    } catch (error) {
      rendererLogger.error("Logout failed.", error);
      setNotice({
        tone: "error",
        message: error instanceof Error ? error.message : "Unable to log out.",
      });
    }
  };

  const openHelpPanel = () => {
    setIsFeedbackOpen(false);
    setIsHelpOpen(true);
  };

  const openFeedbackPanel = () => {
    setIsHelpOpen(false);
    setIsFeedbackOpen(true);
  };

  const closeWorkspacePanels = () => {
    setIsHelpOpen(false);
    setIsFeedbackOpen(false);
  };

  const jumpToPlaybackIndex = (
    nextIndex: number,
    _tab: WorkspaceTab = "visualizer",
    _section: SectionKey = "flow",
  ) => {
    if (isTraceStale || isExecuting) return;
    closeWorkspacePanels();
    stopPlayback();
    centerNextRevealRef.current = true;
    // Keep the controlled range input in the same urgent update as its pointer
    // or keyboard event. Deferring it lets React restore an obsolete value
    // between consecutive arrow presses or drag events.
    setCurrentStepIndex(
      Math.max(0, Math.min(nextIndex, Math.max(playbackFrames.length - 1, 0))),
    );
  };

  const handlePrevious = () => {
    if (playbackFrames.length === 0 || isTraceStale || isExecuting) {
      return;
    }

    jumpToPlaybackIndex(currentStepIndex - 1, "debugger", "variables");
  };

  const handleNext = () => {
    if (playbackFrames.length === 0 || isTraceStale || isExecuting) {
      return;
    }

    jumpToPlaybackIndex(currentStepIndex + 1, "debugger", "variables");
  };

  const handleFirst = () => {
    if (playbackFrames.length > 0) {
      jumpToPlaybackIndex(0, "visualizer", "flow");
    }
  };

  const handleLast = () => {
    if (playbackFrames.length > 0) {
      jumpToPlaybackIndex(playbackFrames.length - 1, "visualizer", "flow");
    }
  };

  const handleRestart = () => {
    if (playbackFrames.length === 0 || isTraceStale || isExecuting) return;
    jumpToPlaybackIndex(0, "visualizer", "flow");
  };

  const handleTogglePlayback = () => {
    if (playbackFrames.length === 0 || isTraceStale || isExecuting) {
      return;
    }

    closeWorkspacePanels();
    centerNextRevealRef.current = true;

    if (!isPlaying && currentStepIndex >= playbackFrames.length - 1) {
      setCurrentStepIndex(0);
    } else if (!isPlaying && activeLineNumber) {
      syncEditorToLine(activeLineNumber, 1, { center: true });
    }

    if (!isPlaying && user?.id) {
      void trackVisualizationSessionSafe({
        userId: user.id,
        language,
        totalSteps: playbackFrames.length,
        playbackDuration: trace.executionTime,
        metadata: {
          currentStepIndex,
          traceStatus: trace.status,
        },
      });
      void trackUserActivitySafe({
        userId: user.id,
        action: "visualization_playback",
        language,
        metadata: {
          totalSteps: playbackFrames.length,
          currentStepIndex,
        },
      });
    }

    togglePlayback();
  };

  const editorShortcut = useEffectEvent(
    (action: "run" | "save" | "next" | "previous") => {
      if (action === "run") void runCode();
      else if (action === "save")
        void (isDesktop ? saveDesktopFile() : saveCode());
      else if (action === "next") handleNext();
      else handlePrevious();
    },
  );

  const handleExport = () => {
    const payload = {
      title,
      language,
      trace,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `codesight-${language}-trace.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    if (user?.id) {
      void trackUserActivitySafe({
        userId: user.id,
        action: "export_usage",
        language,
        metadata: {
          format: "json",
          stepCount: playbackFrames.length,
        },
      });
    }
  };

  const handleFeedbackSubmit = async ({
    category,
    email,
    message,
  }: {
    category: FeedbackCategory;
    email: string;
    message: string;
  }) => {
    const normalizedEmail = normalizeAuthEmail(email);
    const emailError = validateEmailAddress(normalizedEmail);

    if (emailError) {
      setNotice({
        tone: "error",
        message: emailError,
      });
      return;
    }

    if (!message.trim()) {
      setNotice({
        tone: "error",
        message: "Add a few details so the feedback is actionable.",
      });
      return;
    }

    setIsSubmittingFeedback(true);

    try {
      await saveFeedbackRecord({
        category,
        email: normalizedEmail,
        message: message.trim(),
        userId: user?.id ?? null,
        context: {
          appVersion: isDesktop
            ? (window.electronAPI?.env.version ?? "1.0.8")
            : "web-preview",
          currentLine: activeLineNumber,
          environment: isDesktop ? "desktop" : "web",
          language,
          stepCount: playbackFrames.length,
          traceStatus: trace.status,
          userId: user?.id ?? null,
        },
      });
      setIsFeedbackOpen(false);
      setNotice({
        tone: "success",
        message:
          "Feedback submitted to AlgoLoom. Thanks for helping improve the product.",
      });
    } catch (error) {
      rendererLogger.error("Feedback persistence failed.", error, {
        category,
        language,
      });
      setNotice({
        tone: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to submit feedback right now.",
      });
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && (isHelpOpen || isFeedbackOpen)) {
        event.preventDefault();
        closeWorkspacePanels();
        return;
      }

      if (isHelpOpen || isFeedbackOpen) {
        return;
      }
      if ((event.target as HTMLElement | null)?.closest('[role="dialog"]'))
        return;

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (isDesktop) {
          void saveDesktopFile();
        } else {
          void saveCode();
        }
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        void runCode();
        return;
      }
      if (event.key === "F8") {
        event.preventDefault();
        event.shiftKey ? handlePrevious() : handleNext();
        return;
      }
      if (isTypingTarget(event.target)) {
        return;
      }

      if (event.code === "Space") {
        event.preventDefault();
        handleTogglePlayback();
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        handleNext();
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        handlePrevious();
        return;
      }

      if (event.key === "Home") {
        event.preventDefault();
        handleFirst();
        return;
      }

      if (event.key === "End") {
        event.preventDefault();
        handleLast();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    handleNext,
    handleFirst,
    handleLast,
    handleRestart,
    handlePrevious,
    handleTogglePlayback,
    isDesktop,
    isFeedbackOpen,
    isHelpOpen,
    saveCode,
    saveDesktopFile,
  ]);
  const runtimeIds: Record<SupportedLanguage, string> = {
    javascript: "nodejs",
    python: "python",
    c: "gcc",
    cpp: "gpp",
    java: "java",
  };
  const selectedRuntime = runtimeHealth.runtimeManager?.items.find(
    (item) => item.id === runtimeIds[language],
  );
  const runtimeLabel =
    connectionState === "unavailable" || connectionState === "failed" ? "Runtime unavailable" :
    connectionState === "checking" || connectionState === "connecting" || connectionState === "runtime-initializing" ? "Connecting to runtime" :
    connectionState === "runtime-ready" ? (selectedRuntime ? languageLabels[language] + (selectedRuntime.installed ? " ready" : " unavailable") : "Runtime ready") :
    runtimeHealth.connection === "checking"
      ? "Checking runtimes"
      : runtimeHealth.connection === "offline"
        ? "Runtime offline"
        : selectedRuntime
          ? languageLabels[language] +
            (selectedRuntime.installed ? " ready" : " unavailable")
          : "Backend online";
  const isCheckingForUpdates = updateState.status === "checking";
  const isDownloadingUpdate = updateState.status === "downloading";
  const updateStatusTone =
    updateState.status === "error"
      ? "text-rose-200"
      : updateState.status === "downloaded"
        ? "text-[var(--cs-primary-bright)]"
        : updateState.status === "available"
          ? "text-[var(--cs-primary-soft)]"
          : "text-[var(--cs-text-muted)]";

  const studioExamples: StudioExample[] = Object.entries(LANGUAGE_PRESETS).map(
    ([id, preset]) => ({
      id,
      title: preset.title,
      language: id as SupportedLanguage,
      code: preset.code,
      description: preset.description,
      concept: "Variables, loops & functions",
      difficulty: "Beginner",
    }),
  );
  studioExamples.push({
    id: "factorial",
    title: "Factorial recursion",
    language: "javascript",
    code: FACTORIAL_CODE,
    description: "Follow the calls down and the values back up.",
    concept: "Recursion & return values",
    difficulty: "Intermediate",
  });
  const openExample = (example: StudioExample) => {
    if (!confirmReplace()) return;
    setSavedDocument({
      code: example.code,
      title: example.title,
      language: example.language,
    });
    applyEditorDocument({
      nextLanguage: example.language,
      nextTitle: example.title,
      nextCode: example.code,
      nextFilePath: null,
      nextFileName: null,
    });
  };
  const openHistory = (record: ExecutionHistoryRecord) => {
    if (record.userId !== user?.id || !confirmReplace()) return;
    const doc = record.codeSnippet;
    setSavedDocument({
      code: doc.code,
      title: doc.title,
      language: doc.language,
    });
    applyEditorDocument({
      nextLanguage: doc.language,
      nextTitle: doc.title,
      nextCode: doc.code,
      nextFilePath: null,
      nextFileName: null,
    });
  };
  const accountContent = (
    <section ref={accountSectionRef} className="space-y-4">
      {isDesktop ? (
        <div className="rounded-xl border border-[var(--cs-border)] bg-[var(--cs-elevated)] p-4">
          <div className="text-xs uppercase tracking-[0.18em] text-[var(--cs-text-subtle)]">
            Local workspace
          </div>
          <div className="mt-2 text-sm leading-6 text-[var(--cs-text-muted)]">
            {desktopFilePath ?? "No local file selected yet."}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                void saveDesktopSnippet();
              }}
              disabled={isManagingDesktopFiles}
              className="cs-button rounded-xl px-3 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Save local snippet
            </button>
            <button
              type="button"
              onClick={() => {
                void openLocalDesktopSnippet();
              }}
              disabled={isManagingDesktopFiles}
              className="cs-button rounded-xl px-3 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Open local snippet
            </button>
          </div>
        </div>
      ) : null}

      {isDesktop ? (
        <RuntimeManagerPanel
          runtimeManager={runtimeHealth.runtimeManager}
          isLoading={
            runtimeHealth.connection === "checking" ||
            isRefreshingRuntimeManager
          }
          onRefresh={() => {
            void refreshRuntimeManager();
          }}
        />
      ) : null}

      {isDesktop ? (
        <div className="rounded-xl border border-[var(--cs-border-strong)] bg-[var(--cs-surface)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs uppercase tracking-[0.18em] text-[var(--cs-text-subtle)]">
                Updates
              </div>
              <div className="mt-2 text-lg font-semibold text-[var(--cs-text)]">
                Current Version: {updateState.currentVersion}
              </div>
            </div>
            <div className="rounded-full border border-[var(--cs-border-strong)] bg-[var(--cs-primary-soft)] px-3 py-1 text-xs uppercase tracking-[0.16em] text-[var(--cs-primary-bright)]">
              GitHub Releases
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--cs-border)] bg-[var(--cs-elevated)] p-3">
              <div className="text-[11px] uppercase tracking-[0.18em] text-[var(--cs-text-subtle)]">
                Latest release
              </div>
              <div className="mt-2 text-sm text-[var(--cs-text)]">
                {updateState.latestVersion
                  ? `v${updateState.latestVersion}`
                  : "No update detected yet"}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--cs-border)] bg-[var(--cs-elevated)] p-3">
              <div className="text-[11px] uppercase tracking-[0.18em] text-[var(--cs-text-subtle)]">
                Last checked
              </div>
              <div className="mt-2 text-sm text-[var(--cs-text)]">
                {updateState.lastCheckedAt
                  ? formatDate(updateState.lastCheckedAt)
                  : "Never"}
              </div>
            </div>
          </div>

          <p className={`mt-4 text-sm leading-6 ${updateStatusTone}`}>
            {updateState.status === "downloading"
              ? `Downloading update... ${Math.round(updateState.progressPercent)}%`
              : updateState.message}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                void checkForUpdates();
              }}
              disabled={isCheckingForUpdates || isDownloadingUpdate}
              className="cs-button rounded-xl px-3 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isCheckingForUpdates ? "Checking..." : "Check For Updates"}
            </button>

            {updateState.status === "available" ? (
              <button
                type="button"
                onClick={() => setIsUpdateModalOpen(true)}
                className="cs-button rounded-xl px-3"
              >
                View Update
              </button>
            ) : null}

            {updateState.status === "downloaded" ? (
              <button
                type="button"
                onClick={() => {
                  void quitAndInstallUpdate();
                }}
                className="cs-button rounded-xl px-3"
              >
                Restart &amp; Install
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="rounded-xl border border-[var(--cs-border)] bg-[var(--cs-elevated)] p-4">
        <div className="text-xs uppercase tracking-[0.18em] text-[var(--cs-text-subtle)]">
          Signed in
        </div>
        <div className="mt-2 text-sm text-[var(--cs-text)]">
          {user?.email ?? "Authenticated user"}
        </div>
        {user?.isAdmin ? (
          <button
            type="button"
            onClick={() => {
              if (confirmReplace()) navigate("/admin");
            }}
            className="cs-button mt-3 w-full rounded-lg px-3 text-sm"
          >
            Admin dashboard
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => {
            void handleLogout();
          }}
          className="cs-button mt-2 rounded-lg px-3 text-sm"
        >
          Log out
        </button>
      </div>

      {/* Help & Feedback — moved from sidebar rail */}
      <div className="space-y-1 rounded-xl border border-[var(--cs-border)] bg-[var(--cs-elevated)] p-2">
        <button
          type="button"
          onClick={openHelpPanel}
          aria-haspopup="dialog"
          aria-expanded={isHelpOpen}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-[var(--cs-text-muted)] transition hover:bg-[var(--cs-elevated)] hover:text-[var(--cs-text)]"
        >
          <span className="material-symbols-outlined text-[16px]">
            help_outline
          </span>
          Help &amp; docs
        </button>
        <button
          type="button"
          onClick={openFeedbackPanel}
          aria-haspopup="dialog"
          aria-expanded={isFeedbackOpen}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-[var(--cs-text-muted)] transition hover:bg-[var(--cs-elevated)] hover:text-[var(--cs-text)]"
        >
          <span className="material-symbols-outlined text-[16px]">
            chat_bubble_outline
          </span>
          Send feedback
        </button>
      </div>
    </section>
  );
  return (
    <>
      {connectionState !== "runtime-ready" && <div role="status" className="flex flex-wrap items-center gap-3 bg-[var(--cs-surface)] px-4 py-2 text-sm text-[var(--cs-text)]">
        <span>{connectionMessage || ({ checking: "Checking connection…", connecting: "Connecting to the execution service. It may be waking up…", "backend-ready": "Backend connected.", "runtime-initializing": "Waiting for the runtime…", executing: "Running code…", unavailable: "Runtime temporarily unavailable.", failed: "Connection failed. Retry when ready.", "execution-failed": "Execution failed. See the console for details." }[connectionState])}</span>
        {isExecuting && connectionState !== "executing" ? <button type="button" className="underline" onClick={() => pendingRun.current?.abort()}>Cancel waiting</button> : !isExecuting && connectionState === "failed" ? <button type="button" className="underline" onClick={() => { setConnectionMessage(""); void runCode(); }}>Retry Run</button> : null}
      </div>}
      <PlaygroundShell
        userId={user?.id ?? "guest"}
        title={title}
        filename={desktopFileName ?? languageFiles[language]}
        language={language}
        dirty={isDirty}
        currentId={currentSnippetId}
        onTitle={setTitle}
        onLanguage={handleLanguageChange}
        trace={trace}
        frame={classroomFrame}
        steps={playbackFrames}
        index={currentStepIndex}
        running={isExecuting}
        saving={isSaving}
        stale={isTraceStale}
        status={
          isExecuting
            ? "Running program?"
            : isPlaying
              ? "Playing trace"
              : trace.error
                ? "Execution error"
                : playbackFrames.length
                  ? currentStepIndex === playbackFrames.length - 1
                    ? "Completed"
                    : "Trace ready"
                  : "Ready"
        }
        runtime={runtimeLabel}
        playback={{
          count: playbackFrames.length,
          index: currentStepIndex,
          playing: isPlaying,
          disabled: isTraceStale || isExecuting,
          rate: playbackRate,
          onFirst: handleFirst,
          onLast: handleLast,
          onPrevious: handlePrevious,
          onNext: handleNext,
          onPlay: handleTogglePlayback,
          onReset: handleRestart,
          onScrub: (index) => {
            if (!isTraceStale && !isExecuting) jumpToPlaybackIndex(index);
          },
          onRate: setPlaybackRate,
        }}
        stdin={programInput}
        onInput={setProgramInput}
        onRun={() => void runCode()}
        onSave={() => void (isDesktop ? saveDesktopFile() : saveCode())}
        onNew={() => {
          if (!confirmReplace()) return;
          setSavedDocument({ code: "", title: "Untitled", language });
          applyEditorDocument({
            nextLanguage: language,
            nextTitle: "Untitled",
            nextCode: "",
            nextFilePath: null,
            nextFileName: null,
          });
        }}
        onClearTrace={() => {
          stopPlayback();
          documentGeneration.current += 1;
          setExecutedDocument(null);
          setTrace(createEmptyTrace(language));
          documentGeneration.current += 1;
          setExecutedDocument(null);
          setCurrentStepIndex(0);
        }}
        onExample={openExample}
        onDiagnostic={focusDiagnostic}
        snippets={snippets}
        history={history}
        examples={studioExamples}
        refreshing={isRefreshing}
        onOpen={(id) => void loadSnippet(id)}
        onDelete={(id, name) => {
          if (
            window.confirm('Delete "' + name + '" from your saved workspaces?')
          )
            void deleteSnippet(id, name);
        }}
        onHistory={openHistory}
        onRefresh={() => void refreshWorkspaceData()}
        accountContent={accountContent}
        menuActions={[
          { id: "help", label: "Help & documentation", action: openHelpPanel },
          { id: "feedback", label: "Send feedback", action: openFeedbackPanel },
          {
            id: "export",
            label: "Export execution trace",
            action: handleExport,
            disabled: !playbackFrames.length,
          },
          ...(isDesktop
            ? [
                {
                  id: "desktop-open",
                  label: "Open local file",
                  action: () => void openDesktopFile(),
                },
                {
                  id: "desktop-save",
                  label: "Save local file",
                  action: () => void saveDesktopFile(),
                },
                ...recentFiles.map((file) => ({
                  id: file.filePath,
                  label: "Open recent: " + file.name,
                  action: () => void openDesktopFile(file.filePath),
                })),
              ]
            : []),
          {
            id: "logout",
            label: "Sign out",
            action: () => void handleLogout(),
          },
        ]}
        editorRef={editorRef}
        renderEditor={(preferences) => (
          <Suspense fallback={<WorkspaceSkeleton />}>
          <Editor
            beforeMount={registerStudioThemes}
            height="100%"
            defaultLanguage={monacoLanguageMap[language]}
            language={monacoLanguageMap[language]}
            value={code}
            onChange={(value) => setCode(value ?? "")}
            onMount={handleEditorMount}
            theme={monacoThemeMap[themeMode]}
            options={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: preferences.fontSize,
              fontLigatures: preferences.ligatures,
              tabSize: preferences.tabSize,
              minimap: {
                enabled: preferences.minimap,
                scale: 1,
                showSlider: "mouseover",
              },
              lineNumbers: preferences.lineNumbers ? "on" : "off",
              wordWrap: preferences.wrap ? "on" : "off",
              automaticLayout: true,
              scrollBeyondLastLine: false,
              lineNumbersMinChars: 4,
              padding: { top: 14, bottom: 14 },
              roundedSelection: false,
              overviewRulerBorder: false,
              renderLineHighlight: "all",
              smoothScrolling: !matchMedia("(prefers-reduced-motion: reduce)")
                .matches,
              cursorBlinking: "blink",
              bracketPairColorization: { enabled: true },
            }}
          />
          </Suspense>
        )}
      />
      <HelpPanel open={isHelpOpen} onClose={closeWorkspacePanels} />
      <FeedbackPanel
        open={isFeedbackOpen}
        onClose={closeWorkspacePanels}
        initialEmail={user?.email ?? ""}
        isSubmitting={isSubmittingFeedback}
        onSubmit={handleFeedbackSubmit}
      />
      {isDesktop && (
        <UpdateModal
          open={isUpdateModalOpen}
          onOpenChange={setIsUpdateModalOpen}
          updateState={updateState}
          onCheckForUpdates={checkForUpdates}
          onDownloadUpdate={downloadUpdate}
          onCancelDownload={cancelUpdateDownload}
          onQuitAndInstall={quitAndInstallUpdate}
        />
      )}
      <ToastViewport notice={notice} onDismiss={() => setNotice(null)} />
    </>
  );
};

export const HomePage = (props: HomePageProps) => (
  <MotionConfig reducedMotion="user">
    <HomePageContent {...props} />
  </MotionConfig>
);
