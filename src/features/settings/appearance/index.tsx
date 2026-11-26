import { useMessages } from '@/i18n'
import { shell } from '@/i18n/messages/shell'
import { ContentSection } from '../components/content-section'
import { AppearanceForm } from './appearance-form'

export function SettingsAppearance() {
  const t = useMessages(shell).settings.appearance
  return (
    <ContentSection
      title={t.title}
      desc={t.description}
    >
      <AppearanceForm />
    </ContentSection>
  )
}
