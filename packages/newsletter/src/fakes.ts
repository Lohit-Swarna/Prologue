import type { Ask, Due, Subscriber, Subscribers } from './types.ts'

/** Behaves as the database does. */
export function fakeSubscribers(now: () => number = Date.now) {
  const people = new Map<string, Subscriber & { address: string; confirmed: boolean; due: number; planned: string[] | null; sent: string[] }>()
  const blocked = new Map<string, string>()
  const asks: Ask[] = []
  const book: Subscribers = {
    async ask(ask) {
      if (asks.filter((a) => a.visitor === ask.visitor).length >= 3) return { refused: 'visitor' }
      asks.push(ask)
      if (['bounced', 'complained'].includes(blocked.get(ask.address) ?? '')) return null
      const { visitor: _v, address, wording: _w, ...rest } = ask
      const known = [...people.values()].find((p) => p.email === ask.email)
      if (known?.confirmed) return { id: known.id, confirmed: true }
      const id = known?.id ?? crypto.randomUUID()
      people.set(id, { ...rest, id, address, confirmed: false, due: 0, planned: null, sent: [] })
      return { id, confirmed: false }
    },
    async confirm(id) { const p = people.get(id); if (p) p.confirmed = true; return !!p },
    async get(id) { const p = people.get(id); if (!p?.confirmed) return null; const { id: _i, email, skills, stage, home, cities, remote, every, language } = p; return { id, email, skills, stage, home, cities, remote, every, language } },
    async change(id, next) { const p = people.get(id); if (p) Object.assign(p, next); return !!p },
    async leave(id) { const p = people.get(id); if (p) blocked.set(p.address, 'left'); people.delete(id) },
    async block(email, address, why) { blocked.set(address, why); for (const [id, p] of people) if (p.email === email) people.delete(id) },
    async due(most) { return [...people.values()].filter((p) => p.confirmed && p.due <= now()).slice(0, most).map((p): Due => ({ ...p, due: '20261225100000', sent: [...p.sent] })) },
    async plan(id, jobs) { const p = people.get(id); if (!p) return false; p.planned = jobs; p.sent.push(...jobs); return true },
    async done(id) { const p = people.get(id); if (p) { p.planned = null; p.due = now() + 7 * 86_400_000 } },
  }
  return { book, people, blocked, asks }
}
