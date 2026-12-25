import type { City } from '@prologue/core'

type Name = Exclude<City, 'anywhere'>
/** Names as most people in the city's country write them in Latin letters. */
const names: Record<Name, string> = {
  bengaluru: 'Bengaluru', hyderabad: 'Hyderabad', pune: 'Pune', mumbai: 'Mumbai', 'delhi-ncr': 'Delhi NCR', chennai: 'Chennai', kolkata: 'Kolkata',
  tokyo: 'Tokyo', osaka: 'Osaka', fukuoka: 'Fukuoka', madrid: 'Madrid', barcelona: 'Barcelona', valencia: 'Valencia',
  'mexico-city': 'Mexico City', guadalajara: 'Guadalajara', monterrey: 'Monterrey', 'sao-paulo': 'São Paulo', rio: 'Rio de Janeiro', 'belo-horizonte': 'Belo Horizonte',
  paris: 'Paris', lyon: 'Lyon', nantes: 'Nantes', bordeaux: 'Bordeaux', berlin: 'Berlin', munich: 'Munich', hamburg: 'Hamburg', cologne: 'Cologne',
  london: 'London', manchester: 'Manchester', edinburgh: 'Edinburgh', 'san-francisco': 'San Francisco', 'new-york': 'New York', seattle: 'Seattle', austin: 'Austin', boston: 'Boston', chicago: 'Chicago',
  toronto: 'Toronto', vancouver: 'Vancouver', montreal: 'Montreal',
}
/** Where a language has its own name. */
const own: Partial<Record<string, Partial<Record<Name, string>>>> = {
  hi: { bengaluru: 'बेंगलुरु', hyderabad: 'हैदराबाद', pune: 'पुणे', mumbai: 'मुंबई', 'delhi-ncr': 'दिल्ली NCR', chennai: 'चेन्नई', kolkata: 'कोलकाता', tokyo: 'टोक्यो', london: 'लंदन', paris: 'पेरिस', berlin: 'बर्लिन', 'new-york': 'न्यूयॉर्क' },
  ja: {
    bengaluru: 'ベンガルール', hyderabad: 'ハイデラバード', pune: 'プネー', mumbai: 'ムンバイ', 'delhi-ncr': 'デリー首都圏', chennai: 'チェンナイ', kolkata: 'コルカタ', tokyo: '東京', osaka: '大阪', fukuoka: '福岡',
    madrid: 'マドリード', barcelona: 'バルセロナ', valencia: 'バレンシア', 'mexico-city': 'メキシコシティ', guadalajara: 'グアダラハラ', monterrey: 'モンテレイ', 'sao-paulo': 'サンパウロ', rio: 'リオデジャネイロ', 'belo-horizonte': 'ベロオリゾンテ',
    paris: 'パリ', lyon: 'リヨン', nantes: 'ナント', bordeaux: 'ボルドー', berlin: 'ベルリン', munich: 'ミュンヘン', hamburg: 'ハンブルク', cologne: 'ケルン', london: 'ロンドン', manchester: 'マンチェスター', edinburgh: 'エディンバラ',
    'san-francisco': 'サンフランシスコ', 'new-york': 'ニューヨーク', seattle: 'シアトル', austin: 'オースティン', boston: 'ボストン', chicago: 'シカゴ', toronto: 'トロント', vancouver: 'バンクーバー', montreal: 'モントリオール',
  },
  es: { 'mexico-city': 'Ciudad de México', london: 'Londres', munich: 'Múnich', hamburg: 'Hamburgo', cologne: 'Colonia', berlin: 'Berlín', paris: 'París', 'new-york': 'Nueva York', edinburgh: 'Edimburgo', tokyo: 'Tokio' },
  fr: { 'mexico-city': 'Mexico', london: 'Londres', hamburg: 'Hambourg', barcelona: 'Barcelone', valencia: 'Valence', edinburgh: 'Édimbourg', montreal: 'Montréal' },
  de: { 'mexico-city': 'Mexiko-Stadt', munich: 'München', cologne: 'Köln', tokyo: 'Tokio' },
  pt: { 'mexico-city': 'Cidade do México', london: 'Londres', munich: 'Munique', hamburg: 'Hamburgo', cologne: 'Colônia', berlin: 'Berlim', 'new-york': 'Nova York', edinburgh: 'Edimburgo', madrid: 'Madri', tokyo: 'Tóquio', valencia: 'Valência' },
}
export const cityName = (city: Name, language: string): string => own[language]?.[city] ?? names[city]
