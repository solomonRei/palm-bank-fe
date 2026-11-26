import { useState } from 'react'
import { Info } from 'lucide-react'
import { LANGS, useLang, useMessages } from '@/i18n'
import { shell } from '@/i18n/messages/shell'
import { dateTime, money, num, pct, relative } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ContentSection } from '../components/content-section'

const sample = { money: 1234567.89, number: 98765.4321, percent: 12.5 }

export function SettingsLanguage() {
  const t = useMessages(shell).settings.language
  const { lang, setLang } = useLang()
  // Fixed sample instants, taken once when the page opens.
  const [{ now, earlier }] = useState(() => {
    const at = Date.now()
    return { now: new Date(at).toISOString(), earlier: new Date(at - 3 * 3600_000).toISOString() }
  })

  return (
    <ContentSection title={t.title} desc={t.description}>
      <div className='space-y-8'>
        <div className='space-y-3'>
          <p className='text-sm font-medium'>{t.label}</p>
          <div className='grid gap-3 sm:grid-cols-3'>
            {LANGS.map((l) => (
              <button
                key={l.code}
                type='button'
                onClick={() => setLang(l.code)}
                aria-pressed={l.code === lang}
                className={cn(
                  'flex flex-col items-start gap-1 rounded-lg border-2 p-4 text-start transition-colors hover:bg-accent',
                  l.code === lang ? 'border-primary bg-primary/5' : 'border-muted'
                )}
              >
                <span className='text-xs font-semibold text-muted-foreground'>{l.short}</span>
                <span className='text-base font-medium'>{l.label}</span>
                <span className='text-xs text-muted-foreground'>{l.locale}</span>
              </button>
            ))}
          </div>
        </div>

        <div className='space-y-3'>
          <p className='text-sm font-medium'>{t.preview}</p>
          <dl className='divide-y rounded-lg border text-sm'>
            {[
              [t.money, money(sample.money)],
              [t.number, num(sample.number)],
              [t.percent, pct(sample.percent, 2, true)],
              [t.date, dateTime(now)],
              [t.relative, relative(earlier)],
            ].map(([k, v]) => (
              <div key={k} className='flex justify-between gap-4 px-4 py-2.5'>
                <dt className='text-muted-foreground'>{k}</dt>
                <dd className='font-medium tabular-nums'>{v}</dd>
              </div>
            ))}
          </dl>
          <p className='flex gap-2 text-xs text-muted-foreground'>
            <Info className='mt-0.5 size-3.5 shrink-0' /> {t.note}
          </p>
        </div>
      </div>
    </ContentSection>
  )
}
