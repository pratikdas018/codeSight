import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Binary,
  Braces,
  ChartNoAxesCombined,
  ChevronLeft,
  Command,
  Focus,
  PanelLeft,
  PanelRight,
  Regex,
  Search,
  Star,
} from "lucide-react";
import { ThemeSwitcher } from "../../components/ThemeSwitcher";
import { WorkspaceSkeleton } from "../../components/WorkspaceSkeleton";
const BigOExplorer = lazy(() => import("./BigOExplorer").then(m => ({ default: m.BigOExplorer })));
const RegexStudio = lazy(() => import("./RegexStudio").then(m => ({ default: m.RegexStudio })));
const BitwiseLab = lazy(() => import("./BitwiseLab").then(m => ({ default: m.BitwiseLab })));
import type { GrowthId } from "./math";
import "./dev-studio.css";
const Analyzer = lazy(() =>
  import("./CodeAnalyzer").then((m) => ({ default: m.CodeAnalyzer })),
);
const tools = [
  {
    id: "big-o",
    label: "Big-O Explorer",
    short: "Growth & scale",
    icon: ChartNoAxesCombined,
  },
  {
    id: "regex",
    label: "Regex Studio",
    short: "Patterns & matches",
    icon: Regex,
  },
  { id: "bits", label: "Bitwise Lab", short: "Binary & logic", icon: Binary },
  {
    id: "complexity",
    label: "Code Analyzer",
    short: "Evidence & insight",
    icon: Braces,
  },
] as const;
type ToolId = (typeof tools)[number]["id"];
export function DevStudio() {
  const [params, setParams] = useSearchParams(),
    candidate = params.get("tool"),
    active: ToolId = tools.some((t) => t.id === candidate)
      ? (candidate as ToolId)
      : "big-o";
  const [query, setQuery] = useState(""),
    [searchOpen, setSearchOpen] = useState(false),
    [collapsed, setCollapsed] = useState(false),
    [inspector, setInspector] = useState(true),
    [focus, setFocus] = useState(false),
    [favorites, setFavorites] = useState<string[]>([]),
    [recent, setRecent] = useState<string[]>([]),
    [mobileInspect, setMobileInspect] = useState(false),
    [visited, setVisited] = useState<Set<string>>(() => new Set([active])),
    [growth, setGrowth] = useState<GrowthId | undefined>();
  const search = useRef<HTMLInputElement>(null);
  const scroll = useRef<HTMLDivElement>(null),
    positions = useRef<Record<string, number>>({});
  useLayoutEffect(() => {
    if (scroll.current)
      scroll.current.scrollTop = positions.current[active] ?? 0;
  }, [active]);
  useEffect(() => {
    setRecent((s) => [active, ...s.filter((id) => id !== active)].slice(0, 4));
    setVisited((s) => new Set([...s, active]));
    setMobileInspect(false);
  }, [active]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setFocus(false);
        setCollapsed(false);
        setSearchOpen(true);
        requestAnimationFrame(() => search.current?.focus());
      }
      if (e.key === "Escape") {
        setFocus(false);
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  function choose(id: ToolId) {
    setParams((p) => {
      const next = new URLSearchParams(p);
      next.set("tool", id);
      return next;
    });
  }
  const title = tools.find((t) => t.id === active)!;
  return (
    <div
      className={`dev-studio ${searchOpen ? "dev-search-open" : ""} ${collapsed ? "dev-nav-collapsed" : ""} ${!inspector ? "dev-inspector-hidden" : ""} ${focus ? "dev-focus" : ""} ${mobileInspect ? "dev-mobile-inspect" : ""}`}
    >
      <header className="dev-header">
        <Link className="dev-brand" to="/home" aria-label="AlgoLoom home">
          <span>
            <Command size={20} />
          </span>
        </Link>
        <div>
          <h1>
            Dev Studio<span> / AlgoLoom</span>
          </h1>
          <p>Your everyday developer workbench</p>
        </div>
        <div className="dev-header-actions">
          <button
            className="dev-search-trigger"
            aria-label="Find a tool"
            onClick={() => {
              setFocus(false);
              setCollapsed(false);
              setSearchOpen((s) => !s);
              requestAnimationFrame(() => search.current?.focus());
            }}
          >
            <Search size={17} />
          </button>
          <button
            aria-label={
              collapsed ? "Expand tool navigation" : "Collapse tool navigation"
            }
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((v) => !v)}
          >
            <PanelLeft size={17} />
          </button>
          <button
            aria-label={inspector ? "Hide inspectors" : "Show inspectors"}
            aria-pressed={inspector}
            onClick={() => setInspector((v) => !v)}
          >
            <PanelRight size={17} />
          </button>
          <button
            aria-label={focus ? "Exit focus mode" : "Enter focus mode"}
            aria-pressed={focus}
            onClick={() => setFocus((v) => !v)}
          >
            <Focus size={17} />
          </button>
          <ThemeSwitcher />
          <Link className="dev-open-playground" to="/playground">
            Playground ↗
          </Link>
        </div>
      </header>
      <div className="dev-body">
        <nav className="dev-navigation" aria-label="Developer tools">
          <label className="dev-search">
            <Search size={15} />
            <input
              ref={search}
              aria-label="Search tools"
              placeholder="Find a tool…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <kbd>⌘ K</kbd>
          </label>
          <div className="dev-nav-title">
            WORKBENCH <span>04</span>
          </div>
          <div className="dev-tool-links">
            {tools
              .filter((t) =>
                `${t.label} ${t.short}`
                  .toLowerCase()
                  .includes(query.toLowerCase()),
              )
              .map((t) => (
                <div key={t.id}>
                  <button
                    aria-label={t.label}
                    aria-current={active === t.id ? "page" : undefined}
                    onClick={() => choose(t.id)}
                    title={t.label}
                  >
                    <t.icon size={19} />
                    <span>
                      <strong>{t.label}</strong>
                      <small>{t.short}</small>
                    </span>
                  </button>
                  <button
                    className="dev-favorite"
                    aria-label={`${favorites.includes(t.id) ? "Unfavorite" : "Favorite"} ${t.label}`}
                    aria-pressed={favorites.includes(t.id)}
                    onClick={() =>
                      setFavorites((s) =>
                        s.includes(t.id)
                          ? s.filter((id) => id !== t.id)
                          : [...s, t.id],
                      )
                    }
                  >
                    <Star
                      size={13}
                      fill={favorites.includes(t.id) ? "currentColor" : "none"}
                    />
                  </button>
                </div>
              ))}
          </div>
          {!tools.some((t) =>
            `${t.label} ${t.short}`.toLowerCase().includes(query.toLowerCase()),
          ) && <p>No tools match “{query}”.</p>}
          <div className="dev-nav-secondary">
            {favorites.length > 0 && (
              <>
                <div className="dev-nav-title">FAVORITES</div>
                {favorites.map((id) => (
                  <button key={id} onClick={() => choose(id as ToolId)}>
                    {tools.find((t) => t.id === id)?.label}
                  </button>
                ))}
              </>
            )}
            <div className="dev-nav-title">RECENT IN THIS SESSION</div>
            {recent.map((id) => (
              <button key={id} onClick={() => choose(id as ToolId)}>
                <span>↗</span>
                {tools.find((t) => t.id === id)?.label}
              </button>
            ))}
            <div className="dev-nav-tip">
              <Command size={18} />
              <strong>
                A little clarity.
                <br />A lot of possibility.
              </strong>
              <p>Experiment locally. Keep your ideas yours.</p>
            </div>
            <Link to="/algorithms">
              <ChevronLeft size={14} /> Algorithm Lab
            </Link>
            <Link to="/data-structures">
              <ChevronLeft size={14} /> Structure Lab
            </Link>
          </div>
        </nav>
        <main className="dev-main" id="dev-workspace">
          <div className="dev-workspace-bar">
            <span>
              <title.icon size={15} />
              {title.label}
            </span>
            <span className="dev-local">
              <i />
              Local workspace
            </span>
            <div className="dev-mobile-panels">
              <button
                aria-pressed={!mobileInspect}
                onClick={() => setMobileInspect(false)}
              >
                Workspace
              </button>
              <button
                aria-pressed={mobileInspect}
                onClick={() => {
                  setInspector(true);
                  setMobileInspect(true);
                }}
              >
                Inspector
              </button>
            </div>
          </div>
          <div
            className="dev-tool-scroll"
            ref={scroll}
            onScroll={(e) => {
              positions.current[active] = e.currentTarget.scrollTop;
            }}
          >
            {(visited.has("big-o") || active === "big-o") && <div hidden={active !== "big-o"}>
              <Suspense fallback={<WorkspaceSkeleton />}>
              <BigOExplorer active={active === "big-o"} requested={growth} />
              </Suspense>
            </div>}
            {(visited.has("regex") || active === "regex") && (
              <div hidden={active !== "regex"}>
                <Suspense fallback={<WorkspaceSkeleton />}><RegexStudio active={active === "regex"} /></Suspense>
              </div>
            )}
            {(visited.has("bits") || active === "bits") && (
              <div hidden={active !== "bits"}>
                <Suspense fallback={<WorkspaceSkeleton />}><BitwiseLab /></Suspense>
              </div>
            )}
            {(visited.has("complexity") || active === "complexity") && (
              <div hidden={active !== "complexity"}>
                <Suspense
                  fallback={<p role="status">Loading code inspector…</p>}
                >
                  <Analyzer
                    onGrowth={(id) => {
                      setGrowth(id);
                      choose("big-o");
                    }}
                  />
                </Suspense>
              </div>
            )}
          </div>
        </main>
      </div>
      <footer className="dev-status">
        <span>
          <i />
          Ready to explore
        </span>
        <span>Inputs stay in memory · no auto-save or execution</span>
        <span>⌘ / Ctrl K · Find tool</span>
      </footer>
    </div>
  );
}
