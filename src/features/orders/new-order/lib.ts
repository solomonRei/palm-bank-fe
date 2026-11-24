import { useQueries } from '@tanstack/react-query'
import { orders } from '@/lib/api/client'
import type { Account, Eligibility, Reason } from '@/lib/api/types'

/**
 * Reasons that depend only on the amount of the sample probe (1 USD) — they say nothing about whether
 * the destination can receive at all, so the destination step ignores them.
 */
const AMOUNT_CODES = new Set([
  'INSUFFICIENT_FUNDS',
  'INSUFFICIENT_WITHDRAWABLE',
  'LIMIT_EXCEEDED',
  'DAILY_LIMIT_EXCEEDED',
  'PRECISION_EXCEEDED',
  'NON_POSITIVE_AMOUNT',
  'DUPLICATE_TRANSFER',
  'IRA_CONTRIBUTION_LIMIT_EXCEEDED',
])

/** Reasons that only rule out the sample asset (cash) — another asset may still go through. */
const ASSET_CODES = new Set(['RECEIVER_DOES_NOT_SUPPORT_ASSET'])

export type Group = 'available' | 'conditional' | 'documents' | 'blocked'
export const GROUPS: Group[] = ['available', 'conditional', 'documents', 'blocked']

export type Availability = {
  group: Group
  /** Reasons that matter for the destination (amount reasons removed). */
  reasons: Reason[]
  approval: boolean
  conditions: string[]
}

export function classify(e: Eligibility): Availability {
  const reasons = e.reasons.filter((r) => !AMOUNT_CODES.has(r.code))
  const conditions = e.conditions.filter((c) => c.code !== 'APPROVAL_REQUIRED').map((c) => c.code)
  const base = { reasons, approval: e.approvalRequired, conditions }
  if (reasons.some((r) => r.code !== 'DOCUMENT_REQUIRED' && !ASSET_CODES.has(r.code))) return { ...base, group: 'blocked' }
  if (reasons.some((r) => r.code === 'DOCUMENT_REQUIRED')) return { ...base, group: 'documents' }
  if (reasons.length || e.approvalRequired || conditions.length) return { ...base, group: 'conditional' }
  return { ...base, group: 'available' }
}

export const owners = (a: Account) => a.owners.map((o) => o.alias).join(' & ')

export const sameOwner = (a: Account, b: Account) =>
  a.owners.some((o) => b.owners.some((p) => p.partyId === o.partyId))

/** One asset the source account can send. */
export type Line = {
  assetCode: string
  assetType: 'CASH' | 'SECURITY'
  held: number
  /** Cash: withdrawable amount; securities: quantity held. */
  available: number
  price: number
  currency: string
}

export type Chosen = { line: Line; quantity: number }

export function useLineChecks(from: number, to: number, chosen: Chosen[]) {
  return useQueries({
    queries: chosen.map((c) => ({
      queryKey: ['new-order', 'line', from, to, c.line.assetCode, c.quantity],
      queryFn: () =>
        orders.checkJournal({ fromAccountId: from, toAccountId: to, assetCode: c.line.assetCode, quantity: c.quantity }),
      staleTime: 0,
      retry: false,
    })),
  })
}


export type ReviewState = 'checking' | 'eligible' | 'documents' | 'blocked'

/**
 * Whether the order is worth creating. Missing documents can still be fixed on the order page (upload, ADA,
 * Home Office override), so such a draft is allowed; any other refusal (asset not accepted, insufficient funds,
 * restrictions...) cannot, and creating the order would only leave a dead draft.
 */
export function reviewState(checks: { data?: Eligibility; isFetching: boolean; error: unknown }[]): ReviewState {
  if (!checks.length || checks.some((c) => c.isFetching || (!c.data && !c.error))) return 'checking'
  if (checks.some((c) => c.error)) return 'blocked'
  const reasons = checks.flatMap((c) => c.data!.reasons)
  if (reasons.some((r) => r.code !== 'DOCUMENT_REQUIRED')) return 'blocked'
  return reasons.length ? 'documents' : 'eligible'
}
