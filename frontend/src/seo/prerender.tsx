// Build-only entry: renders the same public components shown to visitors.
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import { ThemeProvider } from "../context/ThemeContext";
import { PublicLandingPage } from "../pages/PublicLandingPage";
import { AlgorithmExplorerPage } from "../pages/platform/AlgorithmExplorerPage";
import { PlatformSidebar } from "../components/platform/PlatformSidebar";
import { GuidePage, NotFoundPage } from "./GuidePage";
export {
  publicPages,
  privatePaths,
  resolveMetadata,
  pageSchema,
  SITE_URL,
  GOOGLE_VERIFICATION,
} from "./catalog";

export function renderPublicPage(path: string) {
  return renderToString(
    <StaticRouter location={path}>
      <ThemeProvider>
        <AuthProvider>
          {path === "/" ? (
            <PublicLandingPage />
          ) : path === "/algorithms" ? (
            <div className="smart-platform-layout">
              <PlatformSidebar isAdmin={false} />
              <div className="smart-platform-content">
                <AlgorithmExplorerPage />
              </div>
            </div>
          ) : path === "/404" ? (
            <NotFoundPage />
          ) : (
            <GuidePage />
          )}
        </AuthProvider>
      </ThemeProvider>
    </StaticRouter>,
  );
}
