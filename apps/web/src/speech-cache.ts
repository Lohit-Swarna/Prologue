import { storageKey } from '@prologue/core'
import { brand } from '../../../brand.config.ts'

/** Where the browser keeps the speech model, so it is downloaded once. */
export const speechCache = storageKey(brand.slug, __DEPLOY_ENV__, 'speech')
