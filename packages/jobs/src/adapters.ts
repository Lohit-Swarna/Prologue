import { z } from 'zod'
import { decodeEntities, htmlToText } from './text.ts'
import type { JobSource, Platform, RawJob } from './types.ts'

const webUrl = z.string().regex(/^https:\/\//)
const time = (value: string | number | null | undefined): string | null => {
  if (value === null || value === undefined) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}
const names = new Intl.DisplayNames('en', { type: 'region' })
/** "jp" as "Japan". Null for anything that is not a country's code. */
function countryName(code: string | null | undefined): string | null {
  if (!code || !/^[a-z]{2}$/i.test(code)) return null
  const name = names.of(code.toUpperCase())
  return name && name !== code.toUpperCase() ? name : null
}
const present = (values: (string | null | undefined)[]) => [...new Set(values.map((v) => v?.trim() ?? '').filter(Boolean))]

const greenhouseBody = z.object({
  jobs: z.array(z.object({
    id: z.number(), title: z.string(), absolute_url: webUrl, content: z.string().default(''),
    first_published: z.string().nullish(), location: z.object({ name: z.string().nullish() }).nullish(),
  })),
})
const greenhouse: JobSource = {
  url: (board) => `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board)}/jobs?content=true`,
  parse: (body) => greenhouseBody.parse(body).jobs.map((j): RawJob => ({
    sourceId: String(j.id), title: j.title, locations: present((j.location?.name ?? '').split(/[;•|]/)), remote: false,
    // The HTML itself arrives with its tags escaped.
    text: htmlToText(decodeEntities(j.content)), url: j.absolute_url, postedAt: time(j.first_published), pay: null,
  })),
}

const leverBody = z.array(z.object({
  id: z.string(), text: z.string(), hostedUrl: webUrl, createdAt: z.number().nullish(), country: z.string().nullish(),
  workplaceType: z.string().nullish(), descriptionPlain: z.string().default(''), additionalPlain: z.string().default(''),
  lists: z.array(z.object({ text: z.string(), content: z.string() })).default([]),
  categories: z.object({ location: z.string().nullish(), allLocations: z.array(z.string()).nullish() }),
  salaryRange: z.object({ min: z.number(), max: z.number(), currency: z.string(), interval: z.string() }).nullish(),
}))
const intervals: Record<string, string> = { 'per-year-salary': 'a year', 'per-month-salary': 'a month', 'per-hour-wage': 'an hour' }
const lever: JobSource = {
  url: (board) => `https://api.lever.co/v0/postings/${encodeURIComponent(board)}?mode=json`,
  parse: (body) => leverBody.parse(body).map((j): RawJob => {
    const locations = present([...(j.categories.allLocations ?? []), j.categories.location]).filter((l) => l !== 'multiple')
    const country = countryName(j.country)
    if (country && !locations.some((l) => l.toLowerCase().includes(country.toLowerCase()))) locations.push(country)
    const pay = j.salaryRange
    return {
      sourceId: j.id, title: j.text, locations, remote: j.workplaceType === 'remote',
      text: [j.descriptionPlain, ...j.lists.map((l) => `${l.text}\n${htmlToText(l.content)}`), j.additionalPlain].join('\n').trim(),
      url: j.hostedUrl, postedAt: time(j.createdAt),
      pay: pay ? `${pay.currency} ${pay.min.toLocaleString('en')}${pay.max > pay.min ? ` to ${pay.max.toLocaleString('en')}` : ''} ${intervals[pay.interval] ?? ''}`.trim() : null,
    }
  }),
}

const ashbyBody = z.object({
  jobs: z.array(z.object({
    id: z.string(), title: z.string(), jobUrl: webUrl, isListed: z.boolean().default(true), isRemote: z.boolean().nullish(),
    workplaceType: z.string().nullish(), publishedAt: z.string().nullish(), descriptionPlain: z.string().default(''),
    location: z.string().nullish(), secondaryLocations: z.array(z.object({ location: z.string().nullish() })).default([]),
    address: z.object({ postalAddress: z.object({ addressCountry: z.string().nullish() }).nullish() }).nullish(),
    shouldDisplayCompensationOnJobPostings: z.boolean().default(false),
    compensation: z.object({ compensationTierSummary: z.string().nullish() }).nullish(),
  })),
})
const ashby: JobSource = {
  url: (board) => `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(board)}?includeCompensation=true`,
  parse: (body) => ashbyBody.parse(body).jobs.filter((j) => j.isListed).map((j): RawJob => {
    const country = j.address?.postalAddress?.addressCountry
    const locations = present([j.location, ...j.secondaryLocations.map((l) => l.location)])
    // isRemote is also true for hybrid jobs, so only the workplace type counts when there is one.
    const remote = j.workplaceType ? j.workplaceType === 'Remote' : j.isRemote === true
    if (country && !locations.some((l) => l.includes(country))) locations.push(country)
    return {
      sourceId: j.id, title: j.title, locations, remote, text: j.descriptionPlain, url: j.jobUrl, postedAt: time(j.publishedAt),
      pay: j.shouldDisplayCompensationOnJobPostings ? (j.compensation?.compensationTierSummary ?? null) : null,
    }
  }),
}

const PAGE = 100
const smartPage = z.object({
  offset: z.number(), totalFound: z.number(),
  content: z.array(z.object({
    id: z.string().regex(/^[\w-]+$/), name: z.string(), releasedDate: z.string().nullish(),
    location: z.object({ city: z.string().nullish(), country: z.string().nullish(), remote: z.boolean().nullish() }).nullish(),
  })),
})
const section = z.object({ title: z.string().nullish(), text: z.string().nullish() }).nullish()
const smartDetail = z.object({
  postingUrl: webUrl,
  jobAd: z.object({ sections: z.object({ jobDescription: section, qualifications: section, additionalInformation: section }) }),
})
const smartList = (board: string, offset: number) =>
  `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(board)}/postings?limit=${PAGE}&offset=${offset}`
const smartrecruiters: JobSource = {
  url: (board) => smartList(board, 0),
  next: (board, body) => {
    const { offset, totalFound } = smartPage.parse(body)
    return offset + PAGE < totalFound ? smartList(board, offset + PAGE) : null
  },
  parse: (body) => smartPage.parse(body).content.map((j): RawJob => ({
    sourceId: j.id, title: j.name, locations: [present([j.location?.city, countryName(j.location?.country)]).join(', ')].filter(Boolean), remote: j.location?.remote === true,
    text: '', url: '', postedAt: time(j.releasedDate), pay: null,
  })),
  detail: {
    url: (board, id) => `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(board)}/postings/${encodeURIComponent(id)}`,
    parse: (body) => {
      const { postingUrl, jobAd: { sections: s } } = smartDetail.parse(body)
      const text = [s.jobDescription, s.qualifications, s.additionalInformation].flatMap((x) => (x?.text ? [`${x.title ?? ''}\n${htmlToText(x.text)}`] : [])).join('\n').trim()
      return { url: postingUrl, text }
    },
  },
}

export const adapters: Record<Platform, JobSource> = { greenhouse, lever, ashby, smartrecruiters }
