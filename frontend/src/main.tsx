import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { ThemeProvider } from "./context/ThemeContext";
import "./index.css";
import "./styles/fonts.css";
import "./styles/theme.css";

const Router = window.electronAPI?.env.isElectron ? HashRouter : BrowserRouter;

function mount(initialPage?: React.ComponentType, initialPath?: string) {
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <ErrorBoundary
        onError={(error) => {
          console.error("[RENDERER] Unhandled React render error.", error);
        }}
      >
        <ThemeProvider>
          <Router>
            <AuthProvider>
              <App initialPage={initialPage} initialPath={initialPath} />
            </AuthProvider>
          </Router>
        </ThemeProvider>
      </ErrorBoundary>
    </React.StrictMode>,
  );
}

// Keep the complete static page visible until its interactive component is ready.
// Heavy workspaces retain their existing lazy loading and Electron entry path.
const initialPath = window.location.pathname.replace(/\/+$/, "") || "/";
const publicEntry =
  !window.electronAPI?.env.isElectron &&
  new URLSearchParams(window.location.search).get("auth") !== "1";
const preload =
  publicEntry && initialPath === "/"
    ? import("./pages/PublicLandingPage").then((m) => m.PublicLandingPage)
    : publicEntry && initialPath === "/algorithms"
      ? import("./pages/platform/AlgorithmExplorerPage").then(
          (m) => m.AlgorithmExplorerPage,
        )
      : publicEntry &&
          (initialPath === "/about" || initialPath === "/learn" || initialPath.startsWith("/learn/"))
        ? import("./seo/GuidePage").then((m) => m.GuidePage)
        : null;
if (preload)
  void preload
    .then((component) => mount(component, initialPath))
    .catch(() => mount());
else mount();
