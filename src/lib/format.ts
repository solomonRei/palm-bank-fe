import { currentLocale } from '@/i18n'
import { currentTimeZone } from '@/stores/time-zone-store'

// Every formatter reads the current language's locale at call time; pages re-render on a language
// switch (they subscribe through useMessages), so numbers and dates follow the UI language.

const cache = new Map<string, Intl.NumberFormat>()
function nf(key: string, make: (locale: string) => Intl.NumberFormat) {
  const locale = currentLocale()
  const k = `${locale}|${key}`
  let f = cache.get(k)
  if (!f) {
    f = make(locale)
    cache.set(k, f)
  }
  return f
}

export function money(value: number | null | undefined, currency = 'USD') {
  if (value == null) return '—'
  return nf(`money|${currency}`, (l) => {
    try {
      return new Intl.NumberFormat(l, { style: 'currency', currency })
    } catch {
      return new Intl.NumberFormat(l, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    }
  }).format(value)
}

export function compactMoney(value: number | null | undefined, currency = 'USD') {
  if (value == null) return '—'
  return nf(`compact|${currency}`, (l) =>
    new Intl.NumberFormat(l, { style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1 })
  ).format(value)
}

export function compact(value: number | null | undefined) {
  if (value == null) return '—'
  return nf('compact', (l) => new Intl.NumberFormat(l, { notation: 'compact', maximumFractionDigits: 1 })).format(value)
}

export function num(value: number | null | undefined, digits = 4) {
  if (value == null) return '—'
  return nf(`num|${digits}`, (l) => new Intl.NumberFormat(l, { maximumFractionDigits: digits })).format(value)
}

export function pct(value: number | null | undefined, digits = 2, signed = false) {
  if (value == null) return '—'
  const s = nf(`pct|${digits}`, (l) =>
    new Intl.NumberFormat(l, { minimumFractionDigits: digits, maximumFractionDigits: digits })
  ).format(value)
  return `${signed && value > 0 ? '+' : ''}${s}%`
}

export function signed(value: number | null | undefined, digits = 2) {
  if (value == null) return '—'
  const s = nf(`pct|${digits}`, (l) =>
    new Intl.NumberFormat(l, { minimumFractionDigits: digits, maximumFractionDigits: digits })
  ).format(value)
  return `${value > 0 ? '+' : ''}${s}`
}

export function dateTime(value: string | null | undefined) {
  if (!value) return '—'
  const timeZone = currentTimeZone()
  return new Date(value).toLocaleString(currentLocale(), {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone,
    // name the zone when it is not the viewer's own, so "16:00" is never ambiguous
    timeZoneName: timeZone ? 'short' : undefined,
  })
}

export function date(value: string | null | undefined) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString(currentLocale(), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: currentTimeZone(),
  })
}

/** "03 Dec" style label for chart axes. */
export function shortDate(value: string | null | undefined) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString(currentLocale(), { day: '2-digit', month: 'short', timeZone: currentTimeZone() })
}

export function relative(value: string | null | undefined) {
  if (!value) return '—'
  const diff = (new Date(value).getTime() - Date.now()) / 1000
  const rtf = new Intl.RelativeTimeFormat(currentLocale(), { numeric: 'auto', style: 'short' })
  const abs = Math.abs(diff)
  if (abs < 60) return rtf.format(Math.round(diff), 'second')
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour')
  return rtf.format(Math.round(diff / 86400), 'day')
}

/** JOURNAL_SECURITIES -> Journal securities (fallback for values without a translation) */
export function humanize(value: string | null | undefined) {
  if (!value) return '—'
  const s = value.replace(/[_.-]+/g, ' ').toLowerCase()
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** Weekday and time, e.g. "Sat 12:00", in the chosen display zone. */
export function clockLabel(value: string | Date | null | undefined) {
  if (!value) return '—'
  return new Date(value).toLocaleString(currentLocale(), {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: currentTimeZone(),
  })
}
