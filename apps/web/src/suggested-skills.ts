import type { TargetRole } from '@prologue/core'

/** Offered first when someone picks skills. Search finds the rest. */
export const suggestedSkills: Record<TargetRole | 'any', string[]> = {
  frontend: ['javascript', 'typescript', 'react', 'nextjs', 'vue', 'angular', 'html', 'css', 'tailwind', 'redux', 'git', 'graphql'],
  backend: ['java', 'spring', 'python', 'django', 'nodejs', 'go', 'sql', 'postgresql', 'mongodb', 'redis', 'kafka', 'docker', 'aws', 'rest'],
  'full-stack': ['javascript', 'typescript', 'react', 'nodejs', 'nextjs', 'java', 'python', 'sql', 'postgresql', 'mongodb', 'docker', 'aws', 'git', 'rest'],
  mobile: ['android', 'ios', 'kotlin', 'swift', 'flutter', 'react-native', 'dart', 'java', 'git', 'rest'],
  data: ['sql', 'python', 'pandas', 'spark', 'airflow', 'dbt', 'snowflake', 'tableau', 'power-bi', 'excel', 'kafka', 'aws'],
  'ai-ml': ['python', 'machine-learning', 'deep-learning', 'pytorch', 'tensorflow', 'scikit-learn', 'nlp', 'llm', 'rag', 'pandas', 'sql', 'docker'],
  devops: ['aws', 'azure', 'gcp', 'kubernetes', 'docker', 'terraform', 'ansible', 'jenkins', 'cicd', 'linux', 'prometheus', 'grafana', 'python'],
  qa: ['selenium', 'cypress', 'playwright', 'appium', 'junit', 'postman', 'jmeter', 'java', 'python', 'sql', 'cicd'],
  any: ['javascript', 'typescript', 'react', 'nodejs', 'python', 'java', 'go', 'cpp', 'sql', 'aws', 'docker', 'git'],
}
