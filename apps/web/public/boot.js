// Runs before first paint, so a saved theme never flashes, nor jobs from another country than the visitor's.
// External, because the CSP forbids inline scripts.
;(function () {
  var page = document.documentElement
  var keys = document.currentScript.dataset
  var country = null
  try {
    var theme = localStorage.getItem(keys.themeKey)
    if (theme === 'light' || theme === 'dark') page.dataset.theme = theme
    country = localStorage.getItem(keys.countryKey)
    // Someone whose resume is here goes straight to their jobs, so the first screen stays hidden until then.
    if (localStorage.getItem(keys.knownKey)) page.dataset.known = ''
  } catch {
    // Storage can be blocked. The system theme still applies.
  }
  // The page is drawn with jobs in India. Elsewhere they stay hidden until the right ones have loaded.
  var india = country ? country === 'in' : /^Asia\/(Kolkata|Calcutta)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone)
  if (!india) page.dataset.elsewhere = ''
})()
