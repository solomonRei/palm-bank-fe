import { humanize } from '@/lib/format'
import { getMessages, useLang } from '.'
import { common } from './common'

/** Translated label of a backend enum value (status, type, role…); unknown values are humanized. */
export function enumLabel(value: string | null | undefined): string {
  if (!value) return '—'
  const labels = getMessages(common).enum as Record<string, string>
  return labels[value] ?? humanize(value)
}

/** enumLabel for components: re-renders when the language changes. */
export function useEnumLabel() {
  useLang((s) => s.lang)
  return enumLabel
}
