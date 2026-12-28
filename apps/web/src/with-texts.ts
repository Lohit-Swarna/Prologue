import { lazy, type ComponentType } from 'react'
import { preparePageTexts } from './i18n.ts'
import { parseRoute } from './routes.ts'

/** A part of the site that is loaded when it is opened, together with its texts. */
export const withTexts = <P = object>(load: () => Promise<{ default: ComponentType<P> }>) => lazy(async () => {
  const { language } = parseRoute(location.pathname.slice(import.meta.env.BASE_URL.length - 1))
  const [part] = await Promise.all([load(), preparePageTexts(language)])
  return part
})
