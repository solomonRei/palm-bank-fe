import { defineMessages } from '..'

const ruPlural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few
  return many
}

const roCount = (n: number, one: string, other: string) => {
  if (n === 1) return `1 ${one}`
  const m100 = n % 100
  return n === 0 || (m100 >= 1 && m100 <= 19) ? `${n} ${other}` : `${n} de ${other}`
}

export const market = defineMessages({
  en: {
    title: 'Market',
    description: 'Intraday quotes and official end-of-day closes used for valuation and rebalancing.',
    closeDay: 'Close trading day',
    closeDaySuccess: 'Trading day closed — EOD prices published',
    searchPlaceholder: 'Search symbols…',
    confirm: {
      title: 'Close the trading day?',
      desc: 'Publishes the current last prices as official EOD closes (sandbox). EOD valuations and drift use the new closes.',
      confirmText: 'Publish EOD',
    },
    columns: {
      symbol: 'Symbol',
      trend: '1 month',
      last: 'Last',
      change: 'Change',
      prevClose: 'Prev. close',
      eodClose: 'EOD close',
      session: 'Session',
    },
    detail: {
      today: (change: string) => `${change} today`,
      lastTrade: (when: string) => `Last trade ${when}`,
      eodClose: 'EOD close',
      previousClose: 'Previous close',
      sessionBeforeEod: 'Session before EOD',
      range: '1-month range',
      dailyBars: (n: number) => `${n} daily ${n === 1 ? 'bar' : 'bars'}`,
      return: '1-month return',
      firstToLast: 'First to last close',
      dailyCloses: 'Daily closes',
      dailyClosesDesc: 'Official end-of-day bars; adjusted close accounts for splits and dividends',
      close: 'Close',
      adjClose: 'Adj. close',
      noBars: (code: string) => `No bar history for ${code}.`,
      volume: 'Volume',
      shares: (value: string) => `${value} shares`,
    },
  },
  ro: {
    title: 'Piață',
    description: 'Cotații intraday și prețuri oficiale de închidere (EOD) folosite la evaluare și reechilibrare.',
    closeDay: 'Închide ziua de tranzacționare',
    closeDaySuccess: 'Ziua de tranzacționare a fost închisă — prețurile EOD au fost publicate',
    searchPlaceholder: 'Caută simboluri…',
    confirm: {
      title: 'Închizi ziua de tranzacționare?',
      desc: 'Publică ultimele prețuri curente ca închideri EOD oficiale (sandbox). Evaluările EOD și abaterile vor folosi noile închideri.',
      confirmText: 'Publică EOD',
    },
    columns: {
      symbol: 'Simbol',
      trend: '1 lună',
      last: 'Ultimul',
      change: 'Variație',
      prevClose: 'Închidere ant.',
      eodClose: 'Închidere EOD',
      session: 'Sesiune',
    },
    detail: {
      today: (change) => `${change} azi`,
      lastTrade: (when) => `Ultima tranzacție ${when}`,
      eodClose: 'Închidere EOD',
      previousClose: 'Închidere anterioară',
      sessionBeforeEod: 'Sesiunea dinaintea EOD',
      range: 'Interval pe 1 lună',
      dailyBars: (n) => roCount(n, 'bară zilnică', 'bare zilnice'),
      return: 'Randament pe 1 lună',
      firstToLast: 'De la prima la ultima închidere',
      dailyCloses: 'Închideri zilnice',
      dailyClosesDesc: 'Bare oficiale de sfârșit de zi; închiderea ajustată ține cont de splituri și dividende',
      close: 'Închidere',
      adjClose: 'Închidere ajust.',
      noBars: (code) => `Nu există istoric de bare pentru ${code}.`,
      volume: 'Volum',
      shares: (value) => `${value} acțiuni`,
    },
  },
  ru: {
    title: 'Рынок',
    description: 'Внутридневные котировки и официальные цены закрытия (EOD) для оценки и ребалансировки.',
    closeDay: 'Закрыть торговый день',
    closeDaySuccess: 'Торговый день закрыт — цены EOD опубликованы',
    searchPlaceholder: 'Поиск по тикерам…',
    confirm: {
      title: 'Закрыть торговый день?',
      desc: 'Текущие последние цены будут опубликованы как официальные цены закрытия EOD (песочница). Оценка EOD и отклонения будут считаться по новым ценам.',
      confirmText: 'Опубликовать EOD',
    },
    columns: {
      symbol: 'Тикер',
      trend: '1 месяц',
      last: 'Последняя',
      change: 'Изменение',
      prevClose: 'Пред. закрытие',
      eodClose: 'Закрытие EOD',
      session: 'Сессия',
    },
    detail: {
      today: (change) => `${change} сегодня`,
      lastTrade: (when) => `Последняя сделка ${when}`,
      eodClose: 'Закрытие EOD',
      previousClose: 'Предыдущее закрытие',
      sessionBeforeEod: 'Сессия перед EOD',
      range: 'Диапазон за месяц',
      dailyBars: (n) => `${n} ${ruPlural(n, 'дневной бар', 'дневных бара', 'дневных баров')}`,
      return: 'Доходность за месяц',
      firstToLast: 'От первого до последнего закрытия',
      dailyCloses: 'Дневные закрытия',
      dailyClosesDesc: 'Официальные дневные бары; скорректированное закрытие учитывает сплиты и дивиденды',
      close: 'Закрытие',
      adjClose: 'Скорр. закрытие',
      noBars: (code) => `Нет истории баров для ${code}.`,
      volume: 'Объём',
      shares: (value) => `${value} шт.`,
    },
  },
})
