import { expect, it } from 'vitest'
import { jobRole, jobStage, yearsAsked } from './index.ts'

it.each([
  ['5+ years of experience', 5], ['3-5 years of experience in Java and 2 years experience with AWS', 3], ['8+ years building products, 3+ years on platform teams', 8], ['5+ years in security', 5], ['20 years in business', null], ['3 to 7 yrs exp', 3],
  ['At least 8 years building software', 8], ['For over 15 years we have worked with banks', null], ['founded 10 years ago', null],
  ['99 years of experience', null], ['A great place', null],
])('years in "%s": %s', (text, years) => expect(yearsAsked(text)).toBe(years))

it.each([
  ['Software Engineering Intern', '', 'intern'], ['Engineering Manager', '10 years of experience', 'lead'], ['New Grad Software Engineer', '', 'fresher'],
  ['Principal Engineer', '', 'lead'], ['Staff Engineer', '', 'senior'], ['Senior Engineer', '5+ years of experience', 'mid'], ['Senior Engineer', '8+ years of experience', 'senior'],
  ['Senior Engineer', '', 'senior'], ['Engineer', '0-1 years of experience', 'fresher'], ['Engineer', '1-2 years of experience', 'early'], ['Engineer', '4 years of experience', 'mid'],
  ['Engineer', '9 years of experience', 'senior'], ['Member of Technical Staff', '', null], ['Architect', '5+ years of experience', 'mid'], ['Solution Architect', '', 'senior'], ['Junior Developer', '', 'early'], ['Software Engineer II, Search', '', 'mid'], ['Software Engineer III', '', 'senior'], ['Software Engineer', '', null],
])('stage of %s (%s): %s', (title, text, stage) => expect(jobStage(title, text)).toBe(stage))

it.each([
  ['Frontend Engineer', 'frontend'], ['Backend Developer', 'backend'], ['Full Stack Engineer', 'full-stack'], ['Android Developer', 'mobile'], ['Data Engineer', 'data'],
  ['Machine Learning Engineer', 'ai-ml'], ['Site Reliability Engineer', 'devops'], ['SDET II', 'qa'], ['Software Engineer', 'other'], ['Software Engineer, Payroll', 'other'],
  ['Sales Engineer', null], ['Field Software Sales Engineer', null], ['Mechanical Engineer', null], ['Account Executive', null], ['Executive Assistant, Engineering', null], ['Product Designer', null],
])('role of %s: %s', (title, role) => expect(jobRole(title)).toBe(role))

it.each([
  ['バックエンドエンジニア', 'backend'], ['シニアフロントエンドエンジニア', 'frontend'], ['セールスエンジニア', null], ['クラウドインフラエンジニア', 'devops'], ['データサイエンティスト', 'data'],
  ['Desarrollador/a Full Stack', 'full-stack'], ['Ingeniero de Datos', 'data'], ['Pessoa Desenvolvedora Mobile', 'mobile'], ['Desenvolvedor Backend Pleno', 'backend'], ['Développeur·se Frontend', 'frontend'], ['Ingénieur Logiciel', 'other'], ['Softwareentwickler (m/w/d)', 'other'], ['Contador/a', null],
  ['Bioassay Scientist', null], ['Scientist II', null], ['Research Scientist, NLP', 'ai-ml'], ['Pessoa de Engenharia de Plataforma de dados Sênior', 'data'], ['Ingénieur Commercial', null], ['工程設計エンジニア', null],
])('role of %s: %s', (title, role) => expect(jobRole(title)).toBe(role))

it.each([
  ['新卒 ソフトウェアエンジニア', '', 'fresher'], ['ソフトウェアエンジニア', '3年以上の開発経験', 'mid'], ['Stage - Développeur Backend', '', 'intern'], ['Praktikant Softwareentwicklung', '', 'intern'], ['Desarrollador Junior', '', 'early'],
  ['Engenheiro de Software Sênior', '', 'senior'], ['Desarrollador', 'al menos 2 años de experiencia', 'early'], ['Entwickler', 'mindestens 4 Jahre Erfahrung', 'mid'], ['Stage Manager Engineer', '', 'lead'],
])('stage of %s (%s): %s', (title, text, stage) => expect(jobStage(title, text)).toBe(stage))
