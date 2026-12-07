import type { SupportedLanguage } from "../utils/types";
import { getLabExample } from './labExamples';
import { getDevStudioDraft } from './devStudioDraft';

export const FACTORIAL_CODE = `function factorial(n) {
  if (n <= 1) return 1;
  return n * factorial(n - 1);
}

const result = factorial(4);
console.log(result);`;

export const EVENT_LOOP_CODE = `console.log("Start");
setTimeout(() => {
  console.log("Timer");
}, 0);
Promise.resolve().then(() => {
  console.log("Promise");
});
console.log("End");`;

export function playgroundLink(language: SupportedLanguage = "javascript", example?: "factorial", mode?: "run") {
  const params = new URLSearchParams({ language });
  if (example) params.set("example", example);
  if (mode) params.set("mode", mode);
  return `/playground?${params}`;
}

export function parsePlaygroundLink(search: string) {
  const params = new URLSearchParams(search);
  const candidate = params.get("language");
  const labExample = getLabExample(params.get('lab')) ?? getDevStudioDraft(params.get('devDraft'));
  const language: SupportedLanguage | null = candidate && ["javascript", "python", "c", "cpp", "java"].includes(candidate)
    ? candidate as SupportedLanguage : null;
  return {
    language: params.get("example") === "factorial" || labExample ? "javascript" as const : language,
    labExample,
    example: params.get("example") === "factorial" ? "factorial" as const : null,
    feedback: params.get("panel") === "feedback",
  };
}

// Auth return destinations are local, known routes. Never accept an external URL.
export function safeReturnPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/playground";
  try {
    const url = new URL(value, "https://algoloom.invalid");
    const allowed = ["/playground", "/home", "/algorithms", "/data-structures", "/compiler", "/sql-lab", "/tools", "/resources", "/admin", "/admin/analytics", "/admin/users", "/admin/executions", "/admin/errors", "/admin/feedback"];
    return url.origin === "https://algoloom.invalid" && allowed.includes(url.pathname) ? `${url.pathname}${url.search}` : "/playground";
  } catch { return "/playground"; }
}
