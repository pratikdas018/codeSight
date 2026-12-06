export const BRAND = {
  name: "AlgoLoom",
  legacyName: "CodeSight",
  tagline: "Understand code. Visualize logic. Build better software.",
  positioning: "Interactive programming education and developer productivity platform",
  descriptor: "Interactive Code Learning Platform",
  shortDescriptor: "Learn, visualize, and build better software.",
  colors: {
    background: "#090B14",
    surface: "#111522",
    elevated: "#171B2B",
    primary: "#6366F1",
    secondary: "#38BDF8",
    accent: "#A78BFA",
    text: "#F1F5F9",
    textMuted: "#94A3B8",
  },
} as const;

export type BrandTheme = "noctis" | "graphite" | "light";
