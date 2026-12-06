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

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary
      onError={(error) => {
        console.error("[RENDERER] Unhandled React render error.", error);
      }}
    >
      <ThemeProvider><Router>
        <AuthProvider>
          <App />
        </AuthProvider>
      </Router></ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);
