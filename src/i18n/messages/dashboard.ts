import { defineMessages } from '..'

/** Russian plural: 1 заказ, 2 заказа, 5 заказов. */
const ruPlural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few
  return many
}

/** Romanian count: 1 avertisment, 5 avertismente, 20 de avertismente. */
const roCount = (n: number, one: string, many: string) => {
  if (n === 1) return `1 ${one}`
  const m100 = n % 100
  return n === 0 || (m100 >= 1 && m100 <= 19) ? `${n} ${many}` : `${n} de ${many}`
}

export const dashboard = defineMessages({
  en: {
    title: 'Dashboard',
    description: 'Money movement, client alerts and markets at a glance.',
    newOrder: 'New order',
    stats: {
      orders: 'Orders',
      ordersHint: (completed: number, inFlight: number) => `${completed} completed · ${inFlight} in flight`,
      awaitingApproval: 'Awaiting approval',
      awaitingHint: 'Four-eyes check before submit',
      passRate: 'Eligibility pass rate',
      passRateHint: (eligible: number, total: number) => `${eligible} of ${total} checks passed`,
      openAlerts: 'Open alerts',
      critical: (n: number) => `${n} critical`,
      warning: (n: number) => `${n} warning`,
    },
    byStatus: 'Orders by status',
    byStatusDesc: 'Lifecycle DRAFT → QUEUED → COMPLETED, live from EligibilityService',
    chartOrders: 'Orders',
    orderMix: 'Order mix',
    orderMixDesc: 'Journals and ACH transfers',
    market: 'Market',
    marketDesc: 'Last trade vs official end-of-day close',
    allQuotes: 'All quotes',
    recentOrders: 'Recent orders',
    newestFirst: 'Newest first',
    allOrders: 'All orders',
    openAlerts: 'Open alerts',
    openAlertsDesc: 'Pushed live by AlertService',
    allAlerts: 'All alerts',
    nothing: 'Nothing needs attention.',
  },
  ro: {
    title: 'Panou',
    description: 'Mișcări de bani, alerte ale clienților și piețe dintr-o privire.',
    newOrder: 'Ordin nou',
    stats: {
      orders: 'Ordine',
      ordersHint: (completed, inFlight) => `${completed} finalizate · ${inFlight} în curs`,
      awaitingApproval: 'Așteaptă aprobare',
      awaitingHint: 'Verificare cu patru ochi înainte de trimitere',
      passRate: 'Rată de eligibilitate',
      passRateHint: (eligible, total) => `${eligible} din ${total} verificări reușite`,
      openAlerts: 'Alerte deschise',
      critical: (n) => roCount(n, 'critică', 'critice'),
      warning: (n) => roCount(n, 'avertisment', 'avertismente'),
    },
    byStatus: 'Ordine după stare',
    byStatusDesc: 'Ciclu de viață DRAFT → QUEUED → COMPLETED, live din EligibilityService',
    chartOrders: 'Ordine',
    orderMix: 'Structura ordinelor',
    orderMixDesc: 'Jurnale și transferuri ACH',
    market: 'Piață',
    marketDesc: 'Ultima tranzacție vs închiderea oficială de sfârșit de zi',
    allQuotes: 'Toate cotațiile',
    recentOrders: 'Ordine recente',
    newestFirst: 'Cele mai noi primele',
    allOrders: 'Toate ordinele',
    openAlerts: 'Alerte deschise',
    openAlertsDesc: 'Transmise live de AlertService',
    allAlerts: 'Toate alertele',
    nothing: 'Nimic nu necesită atenție.',
  },
  ru: {
    title: 'Дашборд',
    description: 'Движение денег, алерты клиентов и рынки — коротко.',
    newOrder: 'Новый заказ',
    stats: {
      orders: 'Заказы',
      ordersHint: (completed, inFlight) => `Завершено: ${completed} · в работе: ${inFlight}`,
      awaitingApproval: 'Ждут одобрения',
      awaitingHint: 'Проверка «четыре глаза» перед отправкой',
      passRate: 'Доля допустимых',
      passRateHint: (eligible, total) => `Пройдено проверок: ${eligible} из ${total}`,
      openAlerts: 'Открытые алерты',
      critical: (n) => `${n} ${ruPlural(n, 'критический', 'критических', 'критических')}`,
      warning: (n) => `${n} ${ruPlural(n, 'предупреждение', 'предупреждения', 'предупреждений')}`,
    },
    byStatus: 'Заказы по статусам',
    byStatusDesc: 'Жизненный цикл DRAFT → QUEUED → COMPLETED, в реальном времени из EligibilityService',
    chartOrders: 'Заказы',
    orderMix: 'Структура заказов',
    orderMixDesc: 'Журналы и ACH-переводы',
    market: 'Рынок',
    marketDesc: 'Последняя сделка и официальное закрытие дня',
    allQuotes: 'Все котировки',
    recentOrders: 'Последние заказы',
    newestFirst: 'Сначала новые',
    allOrders: 'Все заказы',
    openAlerts: 'Открытые алерты',
    openAlertsDesc: 'Приходят в реальном времени из AlertService',
    allAlerts: 'Все алерты',
    nothing: 'Ничего не требует внимания.',
  },
})
