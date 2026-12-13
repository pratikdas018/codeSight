import { publicPageByPath, privatePaths } from "./seo/catalog";
import { Suspense, lazy, useEffect, useState, type ReactNode, type ComponentType } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";

import { AppStatusScreen } from "./components/AppStatusScreen";

import { useAdminAccess } from "./hooks/useAdminAccess";
import { useAuth } from "./hooks/useAuth";
import { hasSupabaseConfig, SUPABASE_CONFIG_ERROR } from "./lib/supabase";
import { captureCrashReportSafe, trackUserActivitySafe } from "./services/analyticsService";
import { createRendererLogger, logStructuredEntry } from "./utils/logger";
import type { Notice } from "./utils/types";
import { Seo } from "./seo";
import { safeReturnPath } from "./config/playgroundLinks";
import { PlatformSidebar } from "./components/platform/PlatformSidebar";

const AuthScreen = lazy(() => import("./components/AuthScreen").then((module) => ({ default: module.AuthScreen })));
const AuthConfirmScreen = lazy(() => import("./components/AuthConfirmScreen").then((module) => ({ default: module.AuthConfirmScreen })));
const ToastViewport = lazy(() => import("./components/ToastViewport").then((module) => ({ default: module.ToastViewport })));

const HomePage = lazy(() =>
  import("./pages/HomePage").then((module) => ({
    default: module.HomePage,
  })),
);

const PublicLandingPage = lazy(() =>
  import("./pages/PublicLandingPage").then((module) => ({
    default: module.PublicLandingPage,
  })),
);

const PlatformShell = lazy(() =>
  import("./components/platform/PlatformShell").then((module) => ({
    default: module.PlatformShell,
  })),
);

const PlatformModulePage = lazy(() =>
  import("./pages/platform/PlatformModulePage").then((module) => ({
    default: module.PlatformModulePage,
  })),
);

const DeveloperToolsPage = lazy(() =>
  import("./pages/platform/DeveloperToolsPage").then((module) => ({
    default: module.DeveloperToolsPage,
  })),
);

const AlgorithmExplorerPage = lazy(() =>
  import("./pages/platform/AlgorithmExplorerPage").then((module) => ({
    default: module.AlgorithmExplorerPage,
  })),
);

const DataStructureExplorerPage = lazy(() =>
  import("./pages/platform/DataStructureExplorerPage").then((module) => ({
    default: module.DataStructureExplorerPage,
  })),
);

const AdminLayout = lazy(() =>
  import("./pages/admin/AdminLayout").then((module) => ({
    default: module.AdminLayout,
  })),
);

const AdminOverviewPage = lazy(() =>
  import("./pages/admin/AdminOverviewPage").then((module) => ({
    default: module.AdminOverviewPage,
  })),
);

const AnalyticsPage = lazy(() =>
  import("./pages/admin/AnalyticsPage").then((module) => ({
    default: module.AnalyticsPage,
  })),
);

const UsersPage = lazy(() =>
  import("./pages/admin/UsersPage").then((module) => ({
    default: module.UsersPage,
  })),
);

const ExecutionsPage = lazy(() =>
  import("./pages/admin/ExecutionsPage").then((module) => ({
    default: module.ExecutionsPage,
  })),
);

const ErrorsPage = lazy(() =>
  import("./pages/admin/ErrorsPage").then((module) => ({
    default: module.ErrorsPage,
  })),
);

const FeedbackPage = lazy(() =>
  import("./pages/admin/FeedbackPage").then((module) => ({
    default: module.FeedbackPage,
  })),
);

const GuidePage = lazy(() => import("./seo/GuidePage").then(m => ({ default: m.GuidePage })));
const NotFoundPage = lazy(() => import("./seo/GuidePage").then(m => ({ default: m.NotFoundPage })));

const App = ({ initialPage, initialPath }: { initialPage?: ComponentType; initialPath?: string }) => {
  const Landing = initialPath === "/" && initialPage ? initialPage : PublicLandingPage;
  const Guide = (initialPath === "/about" || initialPath?.startsWith("/learn")) && initialPage ? initialPage : GuidePage;
  const Algorithms = initialPath === "/algorithms" && initialPage ? initialPage : AlgorithmExplorerPage;
  const location = useLocation();
  const [notice, setNotice] = useState<Notice | null>(null);
  const rendererLogger = createRendererLogger("RENDERER");
  const isAuthConfirmRoute = location.pathname === "/auth/confirm";
  const isElectron = Boolean(window.electronAPI?.env.isElectron);
  const isAuthEntry = new URLSearchParams(location.search).get("auth") === "1";
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname, isAuthEntry]);
  const {
    user,
    pendingConfirmationEmail,
    isLoading,
    isAuthenticating,
    authenticate,
    resendConfirmation,
  } = useAuth();
  const adminAccess = useAdminAccess();
  const seo = <Seo />;

  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      rendererLogger.error("Unhandled renderer error.", event.error ?? event.message, {
        filename: event.filename,
        line: event.lineno,
        column: event.colno,
      });
      if (user?.id) {
        void captureCrashReportSafe({
          userId: user.id,
          errorMessage: event.message || "Unhandled renderer error",
          stackTrace: event.error?.stack ?? null,
          metadata: {
            filename: event.filename,
            line: event.lineno,
            column: event.colno,
          },
        });
      }
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      rendererLogger.error("Unhandled renderer promise rejection.", event.reason, {});
      if (user?.id) {
        void captureCrashReportSafe({
          userId: user.id,
          errorMessage:
            event.reason instanceof Error
              ? event.reason.message
              : "Unhandled renderer promise rejection",
          stackTrace:
            event.reason instanceof Error ? event.reason.stack ?? null : null,
          metadata: {
            source: "promise_rejection",
          },
        });
      }
    };

    const unsubscribeSystemLog = window.electronAPI?.onSystemLog((entry) => {
      logStructuredEntry(entry);
    });

    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    return () => {
      unsubscribeSystemLog?.();
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
    };
  }, [rendererLogger, user?.id]);

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    void trackUserActivitySafe({
      userId: user.id,
      action: "app_open",
      metadata: {
        route: window.location.hash || "#/",
      },
    });
  }, [user?.id]);

  const isPublicGuide = location.pathname === "/about" || location.pathname === "/learn" || location.pathname.startsWith("/learn/");
  const showPlatformSidebar = !isPublicGuide && (location.pathname !== "/" && location.pathname !== "/auth/confirm") || Boolean(isElectron && user && !isAuthEntry && location.pathname === "/");

  if (!hasSupabaseConfig && privatePaths.includes(location.pathname) && !isAuthConfirmRoute) {
    return (
      <>
        {seo}
        <AppStatusScreen
          eyebrow="Configuration"
          title="Supabase is required to open AlgoLoom."
          description={SUPABASE_CONFIG_ERROR}
        />
      </>
    );
  }

  if (isAuthConfirmRoute) {
    return (
      <>
        {seo}
        <Suspense fallback={<AppStatusScreen eyebrow="Account" title="Opening sign-in confirmation." description="Preparing your account confirmation." showSpinner />}><AuthConfirmScreen /></Suspense>
      </>
    );
  }

  return (
    <>
      {seo}
      <div className={showPlatformSidebar ? "smart-platform-layout" : undefined}>
      {showPlatformSidebar && <PlatformSidebar isAdmin={Boolean(user && adminAccess.isAdmin)} />}
      <div className={showPlatformSidebar ? "smart-platform-content" : undefined}>
      <Routes>
        <Route
          path="/"
          element={
            <>
              {!isElectron && !isAuthEntry ? (
                <div key="landing">
                  <Suspense
                    fallback={
                      <AppStatusScreen
                        eyebrow="AlgoLoom"
                        title="Preparing the learning platform."
                        description="Loading the public AlgoLoom experience."
                        showSpinner
                      />
                    }
                  >
                    <Landing />
                  </Suspense>
                </div>
              ) : isLoading ? (
                <div key="loading">
                  <AppStatusScreen
                    eyebrow="Launching"
                    title="Restoring your secure desktop session."
                    description="AlgoLoom checks for an existing Supabase session before the workspace can render."
                    showSpinner
                  />
                </div>
              ) : user && !isElectron ? (
                <Navigate to={safeReturnPath(new URLSearchParams(location.search).get("next"))} replace />
              ) : user ? (
                <div key="workspace">
                  <Suspense
                    fallback={
                      <AppStatusScreen
                        eyebrow="Workspace"
                        title="Opening your AlgoLoom workspace."
                        description="The authenticated workspace is loading."
                        showSpinner
                      />
                    }
                  >
                    <HomePage onGlobalNotice={setNotice} />
                  </Suspense>
                </div>
              ) : (
                <div key="auth">
                  <Suspense fallback={<AppStatusScreen eyebrow="Account" title="Opening sign in." description="Preparing secure sign in." showSpinner />}><AuthScreen
                    isAuthenticating={isAuthenticating}
                    pendingConfirmationEmail={pendingConfirmationEmail}
                    onAuthenticate={authenticate}
                    onResendConfirmation={resendConfirmation}
                    onNotice={setNotice}
                  /></Suspense>
                </div>
              )}
            </>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedAdminRoute
              isLoading={isLoading || adminAccess.isLoading}
              isAuthenticated={Boolean(user)}
              isAdmin={adminAccess.isAdmin}
            />
          }
        >
          <Route
            element={
              <Suspense
                fallback={
                  <AppStatusScreen
                    eyebrow="Admin"
                    title="Loading dashboard shell."
                    description="AlgoLoom is streaming the admin workspace."
                    showSpinner
                  />
                }
              >
                <AdminLayout />
              </Suspense>
            }
          >
            <Route
              index
              element={
                <Suspense fallback={<AdminRouteFallback title="Loading overview." />}>
                  <AdminOverviewPage />
                </Suspense>
              }
            />
            <Route
              path="analytics"
              element={
                <Suspense fallback={<AdminRouteFallback title="Loading analytics." />}>
                  <AnalyticsPage />
                </Suspense>
              }
            />
            <Route
              path="users"
              element={
                <Suspense fallback={<AdminRouteFallback title="Loading users." />}>
                  <UsersPage />
                </Suspense>
              }
            />
            <Route
              path="executions"
              element={
                <Suspense fallback={<AdminRouteFallback title="Loading executions." />}>
                  <ExecutionsPage />
                </Suspense>
              }
            />
            <Route
              path="errors"
              element={
                <Suspense fallback={<AdminRouteFallback title="Loading errors." />}>
                  <ErrorsPage />
                </Suspense>
              }
            />
            <Route
              path="feedback"
              element={
                <Suspense fallback={<AdminRouteFallback title="Loading feedback." />}>
                  <FeedbackPage />
                </Suspense>
              }
            />
          </Route>
        </Route>
        <Route
          path="/playground"
          element={
            <ProtectedPlatformRoute isLoading={isLoading} isAuthenticated={Boolean(user)}>
              <Suspense
                fallback={
                  <AppStatusScreen
                    eyebrow="Playground"
                    title="Opening your AlgoLoom playground."
                    description="The existing execution workspace is loading."
                    showSpinner
                  />
                }
              >
                <HomePage onGlobalNotice={setNotice} />
              </Suspense>
            </ProtectedPlatformRoute>
          }
        />
        <Route
          path="/algorithms"
          element={
            <Suspense
              fallback={
                <AppStatusScreen
                  eyebrow="Algorithms"
                  title="Loading algorithm studio."
                  description="AlgoLoom is preparing the interactive algorithm visualizer."
                  showSpinner
                />
              }
            >
              <PlatformShell />
            </Suspense>
          }
        >
          <Route index element={<Algorithms />} />
        </Route>
        <Route
          element={
            <ProtectedPlatformRoute isLoading={isLoading} isAuthenticated={Boolean(user)}>
              <Suspense
                fallback={
                  <AppStatusScreen
                    eyebrow="AlgoLoom"
                    title="Loading the platform shell."
                    description="The platform navigation is loading."
                    showSpinner
                  />
                }
              >
                <PlatformShell />
              </Suspense>
            </ProtectedPlatformRoute>
          }
        >
          <Route path="/home" element={<PlatformModulePage moduleId="home" />} />
          <Route path="/data-structures" element={<DataStructureExplorerPage />} />
          <Route path="/compiler" element={<PlatformModulePage moduleId="compiler" />} />
          <Route path="/sql-lab" element={<PlatformModulePage moduleId="sql-lab" />} />
          <Route path="/tools" element={<DeveloperToolsPage />} />
          <Route path="/resources" element={<PlatformModulePage moduleId="resources" />} />
        </Route>
        {[...publicPageByPath.keys()].filter(path => path === "/about" || path.startsWith("/learn")).map(path => <Route key={path} path={path} element={<Suspense fallback={<AppStatusScreen eyebrow="Learning guides" title="Opening guide." description="Loading the AlgoLoom learning library." />}><Guide /></Suspense>} />)}
        <Route path="*" element={<Suspense fallback={null}><NotFoundPage /></Suspense>} />
      </Routes>
      </div></div>
      {notice && <Suspense fallback={null}><ToastViewport notice={notice} onDismiss={() => setNotice(null)} /></Suspense>}
    </>
  );
};

export default App;

const ProtectedAdminRoute = ({
  isLoading,
  isAuthenticated,
  isAdmin,
}: {
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
}) => {
  if (isLoading) {
    return (
      <AppStatusScreen
        eyebrow="Admin"
        title="Validating admin session."
        description="AlgoLoom is checking your session and role-based permissions."
        showSpinner
      />
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (!isAdmin) {
    return (
      <AppStatusScreen
        eyebrow="Access denied"
        title="This route is reserved for AlgoLoom admins."
        description="Set `profiles.is_admin = true` for your account in Supabase before opening the dashboard."
      />
    );
  }

  return <Outlet />;
};

const ProtectedPlatformRoute = ({
  isLoading,
  isAuthenticated,
  children,
}: {
  isLoading: boolean;
  isAuthenticated: boolean;
  children: ReactNode;
}) => {
  const location = useLocation();
  if (isLoading) {
    return (
      <AppStatusScreen
        eyebrow="AlgoLoom"
        title="Restoring your secure session."
        description="The platform is checking your authenticated workspace."
        showSpinner
      />
    );
  }

  return isAuthenticated ? children : <Navigate to={`/?auth=1&next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
};

const AdminRouteFallback = ({ title }: { title: string }) => (
  <AppStatusScreen
    eyebrow="Admin"
    title={title}
    description="The dashboard module is being prepared."
    showSpinner
  />
);
