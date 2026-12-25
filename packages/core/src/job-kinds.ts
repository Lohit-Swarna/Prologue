// Apart from the rules that read them from a title, which only the collector and the CV reader need.
export const jobStages = ['intern', 'fresher', 'early', 'mid', 'senior', 'lead'] as const
export type JobStage = (typeof jobStages)[number]

export const jobRoles = ['frontend', 'backend', 'full-stack', 'mobile', 'data', 'ai-ml', 'devops', 'qa', 'other'] as const
export type JobRole = (typeof jobRoles)[number]
