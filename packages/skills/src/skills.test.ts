import { expect, it } from 'vitest'
import { findJobSkills, findSkills, skillName, skills } from './index.ts'

it.each([
  ['ReactJS, React.js and React', ['react']],
  ['React Native developer', ['react-native']],
  ['You will react quickly to express an idea in the spring', []],
  ['JavaScript', ['javascript']],
  ['Java and JavaScript', ['java', 'javascript']],
  ['C++, C# and .NET', ['cpp', 'csharp', 'dotnet']],
  ['Experience in Go, Python or Java', ['go', 'java', 'python']],
  ['Own our Go to market plan with sales', []],
  ['Services written in Go.', ['go']],
  ['golang', ['go']],
  ['Go Developer', ['go']],
  ['Python, R, SQL', ['python', 'r', 'sql']],
  ['R&D team', []],
  ['Vitamin C and Series C funding', []],
  ['Programming in C or Rust', ['c', 'rust']],
  ['Node.js. Next.js', ['nextjs', 'nodejs']],
  ['Spring Boot', ['spring']],
  ['Kubernetes (K8s), CI/CD', ['cicd', 'kubernetes']],
  ['AWS/GCP/Azure', ['aws', 'azure', 'gcp']],
  ['We excel at this, with a swift start', []],
  ['Rest and holidays', []],
  ['RESTful APIs with PostgreSQL', ['postgresql', 'rest']],
  ['Visit example.js.org', []],
])('%s', (text, expected) => expect(findSkills(text)).toEqual(expected))

it('has unique ids, and finds every skill by its own name', () => {
  expect(new Set(skills.map((s) => s.id)).size).toBe(skills.length)
  for (const s of skills) expect(findSkills(`Python, ${s.name}, Java`), s.name).toContain(s.id)
  expect(skillName('react')).toBe('React')
  expect(skillName('unknown')).toBe('unknown')
})

it('reads compounds, shared names and short forms', () => {
  expect(findSkills('LLM-based agents, Git-based work, AI/ML, REST, gRPC and C/C++')).toEqual(['c', 'cpp', 'git', 'grpc', 'llm', 'machine-learning', 'rest'])
  expect(findSkills('React Native, react-native')).toEqual(['react-native'])
})

it('does not count the company name as a skill', () => {
  expect(findJobSkills('Engineer', 'Databricks is hiring for Python.', 'Databricks')).toEqual(['python'])
  expect(findJobSkills('Engineer', 'Databricks and Python.', 'Acme')).toEqual(['databricks', 'python'])
})
