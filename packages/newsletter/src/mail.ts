import type { Language } from '@prologue/core'
import { skillName } from '@prologue/skills/names'
import type { Found } from './digest.ts'
import type { Mail, Subscriber } from './types.ts'

const en = {
  confirmSubject: 'Do you want jobs by email?',
  confirmLead: 'Someone, hopefully you, asked {brand} to send new jobs to this address.',
  confirmButton: 'Yes, send me jobs',
  confirmIgnore: 'If it was not you, do nothing. You will get no more emails, and the address is deleted after 7 days.',
  already: 'This address already gets jobs from {brand}. You can change what you get, or stop.',
  alreadyButton: 'Change or stop',
  subject: 'New jobs for you: {n}',
  lead: 'These fit the skills, stage and place you chose.',
  fits: 'Fits: {skills}',
  today: 'today',
  days: '{n} days ago',
  posted: 'Posted {when}',
  found: 'Found {when}',
  remote: 'Remote',
  change: 'Change what you get',
  leave: 'Stop these emails',
  why: 'You get this because you asked {brand} for jobs by email.',
}
const texts: Record<Language, typeof en> = {
  en,
  hi: {
    confirmSubject: 'क्या आपको ईमेल पर नौकरियाँ चाहिए?',
    confirmLead: 'किसी ने, शायद आपने, {brand} से इस पते पर नई नौकरियाँ भेजने को कहा है।',
    confirmButton: 'हाँ, नौकरियाँ भेजें',
    confirmIgnore: 'अगर यह आप नहीं थे, तो कुछ न करें। और कोई ईमेल नहीं आएगा, और पता 7 दिन बाद मिटा दिया जाएगा।',
    already: 'इस पते पर {brand} से नौकरियाँ पहले से आ रही हैं। आप इसे बदल या बंद कर सकते हैं।',
    alreadyButton: 'बदलें या बंद करें',
    subject: 'आपके लिए नई नौकरियाँ: {n}',
    lead: 'ये आपके चुने हुए कौशल, पड़ाव और जगह से मेल खाती हैं।',
    fits: 'मेल: {skills}',
    today: 'आज',
    days: '{n} दिन पहले',
    posted: 'पोस्ट: {when}',
    found: 'मिली: {when}',
    remote: 'रिमोट',
    change: 'पसंद बदलें',
    leave: 'ये ईमेल बंद करें',
    why: 'यह ईमेल इसलिए आया क्योंकि आपने {brand} से ईमेल पर नौकरियाँ माँगी थीं।',
  },
  es: {
    confirmSubject: '¿Quieres recibir empleos por correo?',
    confirmLead: 'Alguien, esperamos que tú, pidió a {brand} que envíe empleos nuevos a esta dirección.',
    confirmButton: 'Sí, envíenme empleos',
    confirmIgnore: 'Si no fuiste tú, no hagas nada. No recibirás más correos y la dirección se borra a los 7 días.',
    already: 'Esta dirección ya recibe empleos de {brand}. Puedes cambiar lo que recibes o dejar de recibirlo.',
    alreadyButton: 'Cambiar o cancelar',
    subject: 'Empleos nuevos para ti: {n}',
    lead: 'Encajan con las habilidades, la etapa y el lugar que elegiste.',
    fits: 'Encaja: {skills}',
    today: 'hoy',
    days: 'hace {n} días',
    posted: 'Publicado: {when}',
    found: 'Encontrado: {when}',
    remote: 'Remoto',
    change: 'Cambiar lo que recibes',
    leave: 'Dejar de recibir estos correos',
    why: 'Recibes esto porque pediste a {brand} empleos por correo.',
  },
  pt: {
    confirmSubject: 'Quer receber vagas por e-mail?',
    confirmLead: 'Alguém, esperamos que você, pediu ao {brand} para enviar vagas novas a este endereço.',
    confirmButton: 'Sim, quero receber vagas',
    confirmIgnore: 'Se não foi você, não faça nada. Você não receberá mais e-mails, e o endereço é apagado após 7 dias.',
    already: 'Este endereço já recebe vagas do {brand}. Você pode mudar o que recebe ou parar.',
    alreadyButton: 'Mudar ou parar',
    subject: 'Vagas novas para você: {n}',
    lead: 'Elas combinam com as habilidades, a etapa e o lugar que você escolheu.',
    fits: 'Combina: {skills}',
    today: 'hoje',
    days: 'há {n} dias',
    posted: 'Publicada: {when}',
    found: 'Encontrada: {when}',
    remote: 'Remoto',
    change: 'Mudar o que você recebe',
    leave: 'Parar estes e-mails',
    why: 'Você recebe isto porque pediu vagas por e-mail ao {brand}.',
  },
  fr: {
    confirmSubject: 'Voulez-vous recevoir des offres par e-mail ?',
    confirmLead: 'Quelqu’un, vous sans doute, a demandé à {brand} d’envoyer de nouvelles offres à cette adresse.',
    confirmButton: 'Oui, envoyez-moi des offres',
    confirmIgnore: 'Si ce n’était pas vous, ne faites rien. Vous ne recevrez plus d’e-mail, et l’adresse est supprimée après 7 jours.',
    already: 'Cette adresse reçoit déjà des offres de {brand}. Vous pouvez changer ce que vous recevez, ou arrêter.',
    alreadyButton: 'Changer ou arrêter',
    subject: 'Nouvelles offres pour vous : {n}',
    lead: 'Elles correspondent aux compétences, à l’étape et au lieu que vous avez choisis.',
    fits: 'Correspond : {skills}',
    today: 'aujourd’hui',
    days: 'il y a {n} jours',
    posted: 'Publiée : {when}',
    found: 'Trouvée : {when}',
    remote: 'Télétravail',
    change: 'Changer ce que vous recevez',
    leave: 'Ne plus recevoir ces e-mails',
    why: 'Vous recevez ceci parce que vous avez demandé à {brand} des offres par e-mail.',
  },
  de: {
    confirmSubject: 'Möchtest du Jobs per E-Mail?',
    confirmLead: 'Jemand, hoffentlich du, hat {brand} gebeten, neue Jobs an diese Adresse zu schicken.',
    confirmButton: 'Ja, schickt mir Jobs',
    confirmIgnore: 'Wenn du das nicht warst, tu nichts. Du bekommst keine weiteren E-Mails, und die Adresse wird nach 7 Tagen gelöscht.',
    already: 'Diese Adresse bekommt schon Jobs von {brand}. Du kannst ändern, was du bekommst, oder es beenden.',
    alreadyButton: 'Ändern oder beenden',
    subject: 'Neue Jobs für dich: {n}',
    lead: 'Sie passen zu den Fähigkeiten, der Stufe und dem Ort, die du gewählt hast.',
    fits: 'Passt: {skills}',
    today: 'heute',
    days: 'vor {n} Tagen',
    posted: 'Veröffentlicht: {when}',
    found: 'Gefunden: {when}',
    remote: 'Remote',
    change: 'Ändern, was du bekommst',
    leave: 'Diese E-Mails beenden',
    why: 'Du bekommst das, weil du {brand} um Jobs per E-Mail gebeten hast.',
  },
  ja: {
    confirmSubject: '求人をメールで受け取りますか？',
    confirmLead: 'このアドレスに新着求人を送るよう、{brand}に依頼がありました。',
    confirmButton: 'はい、受け取ります',
    confirmIgnore: '心当たりがなければ、何もしないでください。以後メールは届かず、アドレスは7日後に削除されます。',
    already: 'このアドレスには、すでに{brand}から求人が届いています。内容の変更や停止ができます。',
    alreadyButton: '変更・停止する',
    subject: 'あなたへの新着求人：{n}件',
    lead: '選んだスキル、段階、場所に合う求人です。',
    fits: '合うスキル：{skills}',
    today: '今日',
    days: '{n}日前',
    posted: '掲載：{when}',
    found: '発見：{when}',
    remote: 'リモート',
    change: '受け取る内容を変更',
    leave: 'メールを停止',
    why: '{brand}に求人メールを依頼されたため、お送りしています。',
  },
}

export interface Letterhead {
  brand: string
  /** The site's address, ending in "/". */
  site: string
  /** Where this service answers. */
  service: string
  /** A postal address for the end of each email, where the law asks for one. */
  postal: string | null
}
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, name: string) => String(values[name] ?? all))
const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
/** Titles come from other sites. In plain text, a line break in one could pretend to be another line of the email. */
const line = (s: string) => s.replace(/\s+/g, ' ').trim()
const page = (site: string, language: Language) => site + (language === 'en' ? '' : `${language}/`)

// Mail programs know little CSS, so each part has its own. The colours are readable on white and on dark backgrounds.
const button = 'display:inline-block;padding:12px 24px;border-radius:999px;background:#191a17;color:#ffffff;text-decoration:none;font-weight:600'
function layout(language: Language, title: string, body: string, end: string): string {
  return `<!DOCTYPE html><html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(title)}</title></head>` +
    `<body style="margin:0;background:#f1f1ed"><div style="max-width:560px;margin:0 auto;padding:32px 20px;font:16px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;color:#191a17;background:#ffffff">` +
    `<h1 style="font-size:24px;line-height:1.25;margin:0 0 16px">${escape(title)}</h1>${body}<div style="margin-top:32px;padding-top:16px;border-top:1px solid #dcdcd5;font-size:14px;color:#5b5c55">${end}</div></div></body></html>`
}

export function confirmMail({ brand, site, postal }: Letterhead, to: string, language: Language, token: string, already: boolean): Omit<Mail, 'key'> {
  const t = texts[language]
  const link = `${page(site, language)}email/#${already ? 'change' : 'confirm'}=${token}`
  const lead = fill(already ? t.already : t.confirmLead, { brand })
  const name = already ? t.alreadyButton : t.confirmButton
  const ignore = already ? '' : t.confirmIgnore
  return {
    to, subject: already ? fill(t.alreadyButton, { brand }) : t.confirmSubject,
    text: [lead, `${name}: ${link}`, ignore, postal ?? ''].filter(Boolean).join('\n\n'),
    html: layout(language, already ? t.alreadyButton : t.confirmSubject, `<p>${escape(lead)}</p><p style="margin:24px 0"><a href="${escape(link)}" style="${button}">${escape(name)}</a></p>`, [ignore, postal ?? ''].filter(Boolean).map((p) => `<p>${escape(p)}</p>`).join('')),
  }
}

const DAY = 24 * 60 * 60 * 1000
export function digestMail({ brand, site, service, postal }: Letterhead, { email, language }: Pick<Subscriber, 'email' | 'language'>, found: Found[], token: string, now: number): Omit<Mail, 'key'> {
  const t = texts[language]
  const home = page(site, language)
  const change = `${home}email/#change=${token}`
  const leave = `${home}email/#leave=${token}`
  const jobs = found.map(({ job, matching }) => {
    const days = Math.max(0, Math.floor((now - Date.parse(job.postedAt ?? job.firstSeen)) / DAY))
    const age = fill(job.postedAt ? t.posted : t.found, { when: days ? fill(t.days, { n: days }) : t.today })
    const where = line(job.places.slice(0, 3).join(' / ')) || (job.remote ? t.remote : '')
    return { title: line(job.title), about: [line(job.company), where].filter(Boolean).join(', '), fits: fill(t.fits, { skills: matching.map(skillName).join(', ') }), age, link: `${home}jobs/${encodeURIComponent(job.id)}/` }
  })
  const subject = fill(t.subject, { n: jobs.length })
  const why = fill(t.why, { brand })
  return {
    to: email, subject,
    text: [t.lead, ...jobs.map((j) => `${j.title}\n${j.about}\n${j.fits}\n${j.age}\n${j.link}`), [why, `${t.change}: ${change}`, `${t.leave}: ${leave}`, ...(postal ? [postal] : [])].join('\n')].join('\n\n'),
    html: layout(language, subject, `<p>${escape(t.lead)}</p>` + jobs.map((j) =>
      `<div style="margin-top:20px"><a href="${escape(j.link)}" style="color:#191a17;font-weight:600">${escape(j.title)}</a><br>${escape(j.about)}<br><span style="font-size:14px;color:#5b5c55">${escape(j.fits)}<br>${escape(j.age)}</span></div>`).join(''),
      `<p>${escape(why)}</p><p><a href="${escape(change)}" style="color:#5b5c55">${escape(t.change)}</a> &nbsp; <a href="${escape(leave)}" style="color:#5b5c55">${escape(t.leave)}</a></p>${postal ? `<p>${escape(postal)}</p>` : ''}`),
    headers: { 'List-Unsubscribe': `<${service}?leave=${encodeURIComponent(token)}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  }
}
