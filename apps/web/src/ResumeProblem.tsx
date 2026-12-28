import { useTranslation } from 'react-i18next'
import { useSetup } from './profile.ts'

/** Why a file could not be read, and what to do about it. */
export default function ResumeProblem() {
  const { t } = useTranslation('profile')
  const { problem } = useSetup().value
  return problem && problem !== 'load' ? <>{t(`problems.${problem}`)}</> : null
}
