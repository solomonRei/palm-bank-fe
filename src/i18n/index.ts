import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/**
 * Minimal typed i18n. Each feature owns a message file made with `defineMessages`: English is the
 * source of truth, Romanian and Russian must have exactly the same shape (TypeScript enforces it).
 * Values are strings or functions, so parameters and plural forms stay in the language that needs
 * them:  `rulesChecked: (n: number) => \`${n} rules checked\``.
 */
export const LANGS = [
  { code: 'en', label: 'English', short: 'EN', locale: 'en-US' },
  { code: 'ro', label: 'Română', short: 'RO', locale: 'ro-RO' },
  { code: 'ru', label: 'Русский', short: 'RU', locale: 'ru-RU' },
] as const

export type Lang = (typeof LANGS)[number]['code']

function detect(): Lang {
  const nav = typeof navigator !== 'undefined' ? navigator.language.slice(0, 2) : 'en'
  return nav === 'ro' || nav === 'ru' ? nav : 'en'
}

type LangState = { lang: Lang; setLang: (lang: Lang) => void }

export const useLang = create<LangState>()(
  persist(
    (set) => ({
      lang: detect(),
      setLang: (lang) => set({ lang }),
    }),
    { name: 'palm-lang' }
  )
)

const syncHtmlLang = (lang: Lang) => {
  if (typeof document !== 'undefined') document.documentElement.lang = lang
}
syncHtmlLang(useLang.getState().lang)
useLang.subscribe((s) => syncHtmlLang(s.lang))

/** BCP 47 locale for Intl formatting of the current language. */
export const currentLocale = () =>
  LANGS.find((l) => l.code === useLang.getState().lang)?.locale ?? 'en-US'

// ---------- typed message catalogs ----------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Fn = (...args: any[]) => string
type Tree = { [key: string]: string | Fn | Tree }

/** Same keys as the English catalog; strings stay strings, functions keep their parameters. */
export type Shape<T> = {
  [K in keyof T]: T[K] extends string
    ? string
    : T[K] extends (...args: infer A) => string
      ? (...args: A) => string
      : Shape<T[K]>
}

export type Messages<T extends Tree> = { en: T; ro: Shape<T>; ru: Shape<T> }

export function defineMessages<T extends Tree>(messages: Messages<T>): Messages<T> {
  return messages
}

/** Catalog of the current language; the component re-renders when the language changes. */
export function useMessages<T extends Tree>(messages: Messages<T>): Shape<T> {
  const lang = useLang((s) => s.lang)
  return messages[lang] as Shape<T>
}

/** Same as useMessages for code outside React (toasts in callbacks, formatters). */
export function getMessages<T extends Tree>(messages: Messages<T>): Shape<T> {
  return messages[useLang.getState().lang] as Shape<T>
}
