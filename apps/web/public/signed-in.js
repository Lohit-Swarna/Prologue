// Google and Microsoft return here. The answer goes to the page that asked, in this browser, and nowhere else.
const answer = location.hash || location.search
history.replaceState(null, '', location.pathname)
const channel = new BroadcastChannel(`signed-in ${location.pathname.replace(/signed-in\.html$/, '')}`)
channel.postMessage(answer)
channel.close()
window.close()
