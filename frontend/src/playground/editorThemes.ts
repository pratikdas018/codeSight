import type * as Monaco from "monaco-editor";

export const studioThemeNames = {
  dark: "algoloom-studio-dark",
  light: "algoloom-studio-light",
};
export function registerStudioThemes(monaco: typeof Monaco) {
  monaco.editor.defineTheme(studioThemeNames.dark, {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "8694B0", fontStyle: "italic" },
      { token: "keyword", foreground: "C4B5FD" },
      { token: "string", foreground: "86EFAC" },
      { token: "number", foreground: "FBBF24" },
      { token: "identifier", foreground: "CBD5E1" },
      { token: "type.identifier", foreground: "93C5FD" },
      { token: "function", foreground: "93C5FD" },
    ],
    colors: {
      "editor.background": "#0E1220",
      "editor.foreground": "#E2E8F0",
      "editorGutter.background": "#0E1220",
      "editorLineNumber.foreground": "#8694B0",
      "editorLineNumber.activeForeground": "#C4B5FD",
      "editorCursor.foreground": "#A78BFA",
      "editor.selectionBackground": "#383963",
      "editor.lineHighlightBackground": "#171E32",
      "editor.inactiveSelectionBackground": "#292F49",
      "editorIndentGuide.background1": "#252D42",
      "editorIndentGuide.activeBackground1": "#566181",
      "editorWidget.background": "#171C2D",
      "editorWidget.border": "#35405A",
      "editorBracketHighlight.foreground1": "#A78BFA",
      "editorBracketHighlight.foreground2": "#93C5FD",
      "editorBracketHighlight.foreground3": "#FBBF24",
    },
  });
  monaco.editor.defineTheme(studioThemeNames.light, {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "596980", fontStyle: "italic" },
      { token: "keyword", foreground: "6D28D9" },
      { token: "string", foreground: "047857" },
      { token: "number", foreground: "92400E" },
      { token: "identifier", foreground: "24344D" },
      { token: "type.identifier", foreground: "1D4ED8" },
      { token: "function", foreground: "0369A1" },
    ],
    colors: {
      "editor.background": "#FFFFFF",
      "editor.foreground": "#0F172A",
      "editorGutter.background": "#FFFFFF",
      "editorLineNumber.foreground": "#63738A",
      "editorLineNumber.activeForeground": "#6D28D9",
      "editorCursor.foreground": "#6D28D9",
      "editor.selectionBackground": "#DDD6FE",
      "editor.lineHighlightBackground": "#F1F4FD",
      "editor.inactiveSelectionBackground": "#EDE9FE",
      "editorIndentGuide.background1": "#DCE3EE",
      "editorIndentGuide.activeBackground1": "#94A3B8",
      "editorWidget.background": "#FFFFFF",
      "editorWidget.border": "#DCE3EE",
      "editorBracketHighlight.foreground1": "#6D28D9",
      "editorBracketHighlight.foreground2": "#0369A1",
      "editorBracketHighlight.foreground3": "#92400E",
    },
  });
}
