// Runs before the stylesheet and React; external script also works with script-src 'self'.
(function () {
  var preference = "dark";
  try {
    var stored = localStorage.getItem("algoloom-theme") || localStorage.getItem("codesight-theme");
    if (stored === "light" || stored === "system") preference = stored;
  } catch (_) { /* Storage can be unavailable in private or desktop contexts. */ }
  var resolved = preference === "system"
    ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : preference;
  document.documentElement.dataset.algoloomTheme = resolved;
  document.documentElement.dataset.codesightTheme = resolved === "dark" ? "noctis" : "light";
  document.documentElement.style.colorScheme = resolved;
})();
