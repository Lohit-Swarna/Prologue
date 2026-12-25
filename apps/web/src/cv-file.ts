import type { CvProblem } from '@prologue/core'
import { strFromU8, unzipSync } from 'fflate'
import { getDocument, GlobalWorkerOptions, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs'
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = worker
const MAX_SIZE = 10 * 1024 * 1024
const MAX_TEXT = 20 * 1024 * 1024
const MAX_PAGES = 20
const TIME_LIMIT = 30_000

export class CvError extends Error {
  readonly problem: CvProblem
  constructor(problem: CvProblem) { super(problem); this.problem = problem }
}

/** The text of a PDF or DOCX file. It is read here in the browser, and never sent anywhere. */
export async function readCvFile(file: File): Promise<string> {
  if (file.size > MAX_SIZE) throw new CvError('size')
  if (!file.size) throw new CvError('empty')
  const data = new Uint8Array(await file.arrayBuffer())
  // The first bytes, not the name, say what a file really is.
  const starts = (text: string) => [...text].every((c, i) => data[i] === c.charCodeAt(0))
  const text = starts('%PDF') ? await readPdf(data) : starts('PK') ? readDocx(data) : null
  if (text === null) throw new CvError('type')
  if (text.replace(/\s/g, '').length < 40) throw new CvError('empty')
  return text
}

async function readPdf(data: Uint8Array): Promise<string> {
  const task = getDocument({ data, disableFontFace: true, isEvalSupported: false } as Parameters<typeof getDocument>[0])
  const timer = setTimeout(() => void task.destroy(), TIME_LIMIT)
  try {
    const pdf = await task.promise
    let text = ''
    let pictures = false
    for (let n = 1; n <= Math.min(pdf.numPages, MAX_PAGES); n++) {
      const page = await pdf.getPage(n)
      for (const item of (await page.getTextContent()).items) if ('str' in item) text += item.str + (item.hasEOL ? '\n' : '')
      text += '\n'
      if (!text.trim()) pictures ||= (await page.getOperatorList()).fnArray.some((f) => f === OPS.paintImageXObject || f === OPS.paintInlineImageXObject || f === OPS.paintImageMaskXObject)
    }
    if (!text.trim() && pictures) throw new CvError('scanned')
    return text
  } catch (error) {
    if (error instanceof CvError) throw error
    if (error instanceof Error && error.name === 'PasswordException') throw new CvError('encrypted')
    throw new CvError(error instanceof Error && error.message.includes('worker') ? 'load' : 'broken')
  } finally {
    clearTimeout(timer)
    void task.destroy()
  }
}

function readDocx(data: Uint8Array): string {
  let xml: Uint8Array | undefined
  try {
    // Only the text part is unpacked, and only up to a limit, so a file cannot fill the memory.
    xml = unzipSync(data, { filter: (f) => f.name === 'word/document.xml' && f.originalSize <= MAX_TEXT })['word/document.xml']
  } catch {
    throw new CvError('broken')
  }
  if (!xml) throw new CvError('type')
  const doc = new DOMParser().parseFromString(strFromU8(xml), 'application/xml')
  if (doc.querySelector('parsererror')) throw new CvError('broken')
  const word = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
  return [...doc.getElementsByTagNameNS(word, 'p')].map((p) =>
    [...p.getElementsByTagNameNS(word, '*')].map((n) => (n.localName === 't' ? n.textContent : n.localName === 'tab' ? ' ' : n.localName === 'br' ? '\n' : '')).join('')).join('\n')
}
