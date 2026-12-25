// Runs before first paint so a saved theme never flashes. External, because the CSP forbids inline scripts.
;(function () {
  try {
    var theme = localStorage.getItem(document.currentScript.dataset.themeKey)
    if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme
  } catch {
    // Storage can be blocked. The system theme still applies.
  }
})()
