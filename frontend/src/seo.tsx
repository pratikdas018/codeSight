import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  GOOGLE_VERIFICATION,
  pageSchema,
  resolveMetadata,
  SITE_URL,
} from "./seo/catalog";
export const siteUrl = SITE_URL;
export const socialImageUrl = SITE_URL + "/og-image.png";
function meta(kind: "name" | "property", key: string, value: string) {
  let element = document.head.querySelector<HTMLMetaElement>(
    "meta[" + kind + '="' + key + '"]',
  );
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(kind, key);
    document.head.append(element);
  }
  element.content = value;
}
export function Seo() {
  const location = useLocation();
  useEffect(() => {
    const metadata = resolveMetadata(location.pathname, location.search);
    document.documentElement.lang = "en";
    document.title = metadata.title;
    meta("name", "description", metadata.description);
    meta("name", "robots", metadata.robots);
    meta("property", "og:type", "website");
    meta("property", "og:site_name", "AlgoLoom");
    for (const prefix of ["og", "twitter"]) {
      const kind = prefix === "og" ? "property" : "name";
      meta(kind, prefix + ":title", metadata.title);
      meta(kind, prefix + ":description", metadata.description);
      meta(kind, prefix + ":image", socialImageUrl);
      meta(
        kind,
        prefix + ":image:alt",
        "AlgoLoom ? understand code, visualize logic, build better software",
      );
    }
    meta("name", "twitter:card", "summary_large_image");
    meta("property", "og:image:type", "image/png");
    meta("property", "og:locale", "en_US");
    let canonical = document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (metadata.canonical) {
      if (!canonical) {
        canonical = document.createElement("link");
        canonical.rel = "canonical";
        document.head.append(canonical);
      }
      canonical.href = metadata.canonical;
      meta("property", "og:url", metadata.canonical);
    } else {
      canonical?.remove();
      document.head.querySelector('meta[property="og:url"]')?.remove();
    }
    meta(
      "name",
      "google-site-verification",
      import.meta.env.VITE_GOOGLE_SITE_VERIFICATION?.trim() ||
        GOOGLE_VERIFICATION,
    );
    const bing = import.meta.env.VITE_BING_SITE_VERIFICATION?.trim();
    if (bing) meta("name", "msvalidate.01", bing);
    let schema = document.head.querySelector<HTMLScriptElement>(
      'script[data-codesight-schema="true"]',
    );
    if (metadata.page) {
      if (!schema) {
        schema = document.createElement("script");
        schema.type = "application/ld+json";
        schema.dataset.codesightSchema = "true";
        document.head.append(schema);
      }
      schema.textContent = JSON.stringify(pageSchema(metadata.page));
    } else schema?.remove();
  }, [location.pathname, location.search]);
  return null;
}
