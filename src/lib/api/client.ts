import axios, { AxiosError } from 'axios'
import type * as T from './types'
import { getMessages } from '@/i18n'
import { common } from '@/i18n/common'
import { enumLabel } from '@/i18n/enum'
import { useSession } from '@/stores/session-store'

/**
 * One axios instance for all four services: the dev server (vite.config.ts) and nginx in production
 * route /api/iam, /api/portfolio, /api/alerts and the rest of /api to the right microservice.
 */
export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE ?? '',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15_000,
})

export const CORRELATION_HEADER = 'X-Correlation-Id'

/**
 * Identity and tracing headers on every request: X-User is the signed-in user, X-Impersonate the
 * user they act as (omitted otherwise), X-Correlation-Id a fresh id the services log and echo back.
 */
http.interceptors.request.use((config) => {
  const { username, impersonating } = useSession.getState()
  config.headers.set('X-User', username)
  if (impersonating) config.headers.set('X-Impersonate', impersonating)
  else config.headers.delete('X-Impersonate')
  config.headers.set(CORRELATION_HEADER, crypto.randomUUID())
  return config
})

const get = <R>(url: string, params?: object) =>
  http.get<R>(url, { params }).then((r) => r.data)
const post = <R>(url: string, body?: unknown, headers?: Record<string, string>) =>
  http.post<R>(url, body, { headers }).then((r) => r.data)
const put = <R>(url: string, body?: unknown) =>
  http.put<R>(url, body).then((r) => r.data)
const patch = <R>(url: string, body?: unknown) =>
  http.patch<R>(url, body).then((r) => r.data)
const del = <R>(url: string, params?: object) =>
  http.delete<R>(url, { params }).then((r) => r.data)

/** Error codes of the access rules; their translated label leads the toast. */
const ACCESS_CODES = new Set([
  'HO_REQUIRED',
  'IMPERSONATION_DENIED',
  'APPROVER_NOT_AUTHORIZED',
  'FOUR_EYES_VIOLATION',
  'ACCOUNT_ACCESS_DENIED',
])

/** Correlation id of a failed call: the one the server echoed, else the one we sent. */
export function correlationId(error: unknown): string | undefined {
  if (!(error instanceof AxiosError)) return undefined
  const echoed = error.response?.headers?.[CORRELATION_HEADER.toLowerCase()] as string | undefined
  const sent = error.config?.headers?.get?.(CORRELATION_HEADER) as string | undefined
  return echoed || sent || undefined
}

/** Backend error code ({code} of the error body), if any. */
export function errorCode(error: unknown): string | undefined {
  if (!(error instanceof AxiosError)) return undefined
  return (error.response?.data as Partial<T.ApiError> | undefined)?.code
}

/**
 * Readable message from the services' error body {status, code, message}, followed by the short
 * correlation id ("… · ref 1a2b3c4d") so users can quote it.
 */
export function errorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as Partial<T.ApiError> & {
      order?: unknown
    }
    let text: string
    if (data?.message) {
      text = data.code && ACCESS_CODES.has(data.code) ? `${enumLabel(data.code)}: ${data.message}` : data.message
    } else if (data?.code) text = enumLabel(data.code)
    else if (error.response) text = `${error.response.status} ${error.response.statusText}`
    else text = error.message
    const ref = correlationId(error)
    return ref ? `${text} · ${getMessages(common).errors.ref(ref.slice(0, 8))}` : text
  }
  return error instanceof Error ? error.message : getMessages(common).errors.generic
}

export const iam = {
  accounts: () => get<T.Account[]>('/api/iam/accounts'),
  account: (id: number) => get<T.Account>(`/api/iam/accounts/${id}`),
  users: () => get<T.IamUser[]>('/api/iam/users'),
  impersonable: (username: string) =>
    get<T.IamUser[]>(`/api/iam/users/${encodeURIComponent(username)}/impersonable`),
  /** 200 when allowed, 403 IMPERSONATION_DENIED otherwise. */
  checkImpersonation: (username: string, target: string) =>
    get<T.ImpersonationCheck>(
      `/api/iam/users/${encodeURIComponent(username)}/impersonation/${encodeURIComponent(target)}`
    ),
  userAccounts: (username: string) =>
    get<number[]>(`/api/iam/users/${encodeURIComponent(username)}/accounts`),
  profile: (partyId: number) => get<T.Profile>(`/api/iam/parties/${partyId}/profile`),
  updateProfile: (partyId: number, body: Partial<T.Profile>) =>
    patch<T.Profile>(`/api/iam/parties/${partyId}/profile`, body),
  configuration: (id: number) =>
    get<T.AccountConfiguration>(`/api/iam/accounts/${id}/configuration`),
  updateConfiguration: (
    id: number,
    body: Partial<T.AccountConfiguration> & { updatedBy: string }
  ) => patch<T.AccountConfiguration>(`/api/iam/accounts/${id}/configuration`, body),
  banks: (id: number) =>
    get<T.BankRelationship[]>(`/api/iam/accounts/${id}/bank-relationships`),
  linkBank: (id: number, body: T.CreateBankRelationship) =>
    post<T.BankRelationship>(`/api/iam/accounts/${id}/bank-relationships`, body),
  microDeposits: (id: number, rid: number) =>
    get<{ amounts: number[] }>(
      `/api/iam/accounts/${id}/bank-relationships/${rid}/sandbox/micro-deposits`
    ),
  verifyBank: (id: number, rid: number, amounts: number[]) =>
    post<T.BankRelationship>(
      `/api/iam/accounts/${id}/bank-relationships/${rid}/verify`,
      { amounts }
    ),
  removeBank: (id: number, rid: number) =>
    del<void>(`/api/iam/accounts/${id}/bank-relationships/${rid}`),
  authorizations: (id: number) =>
    get<T.Authorization[]>(`/api/iam/accounts/${id}/authorizations`),
  /** Upload a document; it starts as ADA_PENDING until a Home Office user reviews it. */
  createAuthorization: (id: number, body: T.CreateAuthorization) =>
    post<T.Authorization>(`/api/iam/accounts/${id}/authorizations`, body),
  /** HO only (403 HO_REQUIRED). reviewedBy is a fallback for services that ignore X-User. */
  approveAuthorization: (authId: number, note: string | undefined, reviewedBy: string) =>
    post<T.Authorization>(`/api/iam/authorizations/${authId}/ada/approve`, { note, reviewedBy }),
  /** HO only; the note is required. */
  rejectAuthorization: (authId: number, note: string, reviewedBy: string) =>
    post<T.Authorization>(`/api/iam/authorizations/${authId}/ada/reject`, { note, reviewedBy }),
  revokeAuthorization: (authId: number) =>
    del<T.Authorization>(`/api/iam/authorizations/${authId}`),
}

export const portfolio = {
  assets: () => get<T.Asset[]>('/api/portfolio/assets'),
  positions: (id: number) => get<T.Position[]>(`/api/portfolio/accounts/${id}/positions`),
  valuation: (id: number, priceBasis: 'EOD' | 'LAST' = 'LAST') =>
    get<T.Valuation>(`/api/portfolio/accounts/${id}/valuation`, { priceBasis }),
  cash: (id: number) => get<T.CashBalance[]>(`/api/portfolio/accounts/${id}/cash`),
  quotes: (codes?: string[]) =>
    get<T.Quote[]>('/api/portfolio/market/quotes', codes ? { codes: codes.join(',') } : undefined),
  quote: (code: string) => get<T.Quote>(`/api/portfolio/market/quotes/${code}`),
  bars: (code: string) => get<T.Bar[]>(`/api/portfolio/market/bars/${code}`),
  closeDay: () => post<unknown>('/api/portfolio/market/eod/close'),
  transactions: (params?: { accountId?: number; status?: string }) =>
    get<T.LedgerTransaction[]>('/api/portfolio/transactions', params),
  transactionByOrder: (orderRef: string) =>
    get<T.LedgerTransaction>(`/api/portfolio/transactions/by-order/${orderRef}`),
  businessWindow: () => get<T.BusinessWindow>('/api/portfolio/business-window'),
  demoClock: () => get<T.DemoClock>('/api/portfolio/demo-clock'),
  setDemoClock: (preset: T.DemoClockPreset) => put<T.DemoClock>('/api/portfolio/demo-clock', { preset }),
  models: () => get<T.Model[]>('/api/portfolio/models'),
  assignModel: (id: number, modelId: number) =>
    put<unknown>(`/api/portfolio/accounts/${id}/model`, { modelId }),
  drift: (id: number) => get<T.Drift>(`/api/portfolio/accounts/${id}/drift`),
  proposal: (id: number) =>
    post<T.Proposal>(`/api/portfolio/accounts/${id}/rebalance/proposal`),
  execute: (id: number) =>
    post<T.Execution>(`/api/portfolio/accounts/${id}/rebalance/execute`),
  evaluations: (id: number) =>
    get<T.Evaluation[]>(`/api/portfolio/accounts/${id}/rebalance/evaluations`),
}

export const orders = {
  list: (params?: { accountId?: number; status?: string; type?: string }) =>
    get<T.Order[]>('/api/orders', params),
  get: (id: number) => get<T.Order>(`/api/orders/${id}`),
  createJournal: (body: T.CreateJournal) => post<T.Order>('/api/transfers', body),
  createAch: (body: T.CreateAch) => post<T.Order>('/api/ach-transfers', body),
  checkJournal: (body: T.CreateJournal) =>
    post<T.Eligibility>('/api/eligibility/check', body),
  checkAch: (body: T.CreateAch) => post<T.Eligibility>('/api/ach-transfers/check', body),
  eligibility: (id: number) => post<T.Eligibility>(`/api/orders/${id}/eligibility`),
  approve: (id: number, approvedBy: string) =>
    post<T.Order>(`/api/orders/${id}/approve`, { approvedBy }),
  /** 202 when queued; a failed re-check comes back as 409 with the same SubmitResponse body. */
  submit: async (id: number) => {
    try {
      return await post<T.SubmitResponse>(`/api/orders/${id}/submit`, undefined, {
        'Idempotency-Key': `ui-${id}-${crypto.randomUUID()}`,
      })
    } catch (e) {
      const data = (e as AxiosError<T.SubmitResponse>).response?.data
      if (data && typeof data === 'object' && 'accepted' in data) return data
      throw e
    }
  },
  cancel: (id: number, canceledBy: string) =>
    post<T.Order>(`/api/orders/${id}/cancel`, { canceledBy }),
  /** HO waives one document requirement for this order; returns the re-checked order. */
  addDocumentOverride: (id: number, body: { conditionCode: string; reason: string; grantedBy: string }) =>
    post<T.Order>(`/api/orders/${id}/document-overrides`, body),
  removeDocumentOverride: (id: number, overrideId: number) =>
    del<T.Order>(`/api/orders/${id}/document-overrides/${overrideId}`),
  audit: () => get<T.AuditEvent[]>('/api/audit-events'),
  statistics: () => get<T.TransferStatistics>('/api/metrics/transfer-statistics'),
}

export const policies = {
  catalog: () => get<T.PolicyCatalogItem[]>('/api/policies'),
  effective: (accountId?: number) =>
    get<T.EffectivePolicy[]>('/api/policies/effective', accountId ? { accountId } : undefined),
  put: (
    key: string,
    body: { scope: T.PolicyScope; scopeValue?: string; value: number; updatedBy: string }
  ) => put<T.PolicyOverride>(`/api/policies/${key}`, body),
  remove: (key: string, scope: T.PolicyScope, scopeValue: string | undefined, deletedBy: string) =>
    del<void>(`/api/policies/${key}`, { scope, scopeValue, deletedBy }),
}

export const alerts = {
  list: (params?: { accountId?: number; type?: string; status?: string; severity?: string }) =>
    get<T.Alert[]>('/api/alerts', params),
  summary: () => get<T.AlertSummary>('/api/alerts/summary'),
  acknowledge: (id: number, acknowledgedBy: string) =>
    post<T.Alert>(`/api/alerts/${id}/acknowledge`, { acknowledgedBy }),
  streamUrl: `${import.meta.env.VITE_API_BASE ?? ''}/api/alerts/stream`,
}
