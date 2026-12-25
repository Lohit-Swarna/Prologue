// GitHub Pages serves one 404.html for the whole site. Send unknown staging paths to the staging app.
;(function () {
  var staging = document.currentScript.dataset.staging
  if (location.pathname.indexOf(staging) !== 0) return
  var rest = location.pathname.slice(staging.length) + location.search + location.hash
  location.replace(staging + 'app.html?p=' + encodeURIComponent(rest))
})()
