import { defineMessages } from '..'

const ruPlural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few
  return many
}
const roCount = (n: number, one: string, many: string) =>
  n === 1 ? `1 ${one}` : n % 100 >= 20 || (n > 0 && n % 100 === 0) ? `${n} de ${many}` : `${n} ${many}`

/** Transactions (legs) of an order. */
export const orderLegs = defineMessages({
  en: {
    title: 'Transactions',
    description: 'One transaction per asset. They are checked one by one and settle together — or none of them does.',
    count: (n: number) => `${n} transaction${n === 1 ? '' : 's'}`,
    assets: (n: number) => `${n} asset${n === 1 ? '' : 's'}`,
    columns: { ref: 'Reference', asset: 'Asset', quantity: 'Quantity', eligibility: 'Eligibility', ledger: 'Ledger' },
    notChecked: 'not checked',
    notSent: 'not sent',
  },
  ro: {
    title: 'Tranzacții',
    description: 'O tranzacție pentru fiecare activ. Sunt verificate pe rând și se decontează împreună — sau niciuna.',
    count: (n: number) => roCount(n, 'tranzacție', 'tranzacții'),
    assets: (n: number) => roCount(n, 'activ', 'active'),
    columns: { ref: 'Referință', asset: 'Activ', quantity: 'Cantitate', eligibility: 'Eligibilitate', ledger: 'Registru' },
    notChecked: 'neverificat',
    notSent: 'netrimis',
  },
  ru: {
    title: 'Транзакции',
    description: 'По одной транзакции на актив. Каждая проверяется отдельно, исполняются они вместе — или ни одна.',
    count: (n: number) => `${n} ${ruPlural(n, 'транзакция', 'транзакции', 'транзакций')}`,
    assets: (n: number) => `${n} ${ruPlural(n, 'актив', 'актива', 'активов')}`,
    columns: { ref: 'Ссылка', asset: 'Актив', quantity: 'Количество', eligibility: 'Допустимость', ledger: 'Леджер' },
    notChecked: 'не проверена',
    notSent: 'не отправлена',
  },
})
