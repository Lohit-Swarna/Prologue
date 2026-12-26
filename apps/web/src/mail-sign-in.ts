import { finishSignIn, startSignIn, type MailName } from '@prologue/assistant'
import { changeSecrets, signInIds } from './extras.ts'

/** Opens the provider's own sign-in window, and waits for it to come back to signed-in.html. */
export async function signIn(name: MailName): Promise<boolean> {
  const redirect = `${location.origin}${import.meta.env.BASE_URL}signed-in.html`
  // Opened before anything is awaited, or the browser would block it.
  const popup = window.open('', '_blank', 'popup,width=520,height=680')
  if (!popup) return false
  const started = await startSignIn(name, signInIds[name], redirect)
  // The window goes to another site, which must not be able to reach back into this page.
  popup.opener = null
  const answer = new Promise<string | null>((resolve) => {
    const channel = new BroadcastChannel(`signed-in ${import.meta.env.BASE_URL}`)
    const stop = (value: string | null) => { clearTimeout(timer); channel.close(); resolve(value) }
    const timer = setTimeout(() => stop(null), 5 * 60_000)
    channel.onmessage = (e: MessageEvent<unknown>) => { if (typeof e.data === 'string' && new URLSearchParams(e.data.slice(1)).get('state') === started.state) stop(e.data) }
  })
  popup.location.href = started.url
  const got = await answer
  const pass = got && (await finishSignIn(name, started, got, signInIds[name], redirect, Date.now()).catch(() => null))
  if (pass) changeSecrets({ [name]: pass })
  return !!pass
}
