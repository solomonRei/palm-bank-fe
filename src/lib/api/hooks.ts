import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { alerts, errorMessage, iam, orders, policies, portfolio } from './client'

/** Query keys in one place, so mutations can invalidate exactly what they change. */
export const qk = {
  accounts: ['iam', 'accounts'] as const,
  account: (id: number) => ['iam', 'accounts', id] as const,
  users: ['iam', 'users'] as const,
  impersonable: (username: string) => ['iam', 'users', username, 'impersonable'] as const,
  userAccounts: (username: string) => ['iam', 'users', username, 'accounts'] as const,
  profile: (partyId: number) => ['iam', 'profile', partyId] as const,
  configuration: (id: number) => ['iam', 'configuration', id] as const,
  banks: (id: number) => ['iam', 'banks', id] as const,
  authorizations: (id: number) => ['iam', 'authorizations', id] as const,
  assets: ['portfolio', 'assets'] as const,
  positions: (id: number) => ['portfolio', 'positions', id] as const,
  valuation: (id: number, basis: string) => ['portfolio', 'valuation', id, basis] as const,
  cash: (id: number) => ['portfolio', 'cash', id] as const,
  quotes: ['portfolio', 'quotes'] as const,
  bars: (code: string) => ['portfolio', 'bars', code] as const,
  transactions: (accountId?: number) => ['portfolio', 'transactions', accountId] as const,
  models: ['portfolio', 'models'] as const,
  drift: (id: number) => ['portfolio', 'drift', id] as const,
  evaluations: (id: number) => ['portfolio', 'evaluations', id] as const,
  orders: (filters?: object) => ['orders', 'list', filters ?? {}] as const,
  order: (id: number) => ['orders', 'detail', id] as const,
  audit: ['orders', 'audit'] as const,
  statistics: ['orders', 'statistics'] as const,
  policyCatalog: ['policies', 'catalog'] as const,
  policyEffective: (accountId?: number) => ['policies', 'effective', accountId] as const,
  alerts: (filters?: object) => ['alerts', 'list', filters ?? {}] as const,
  alertSummary: ['alerts', 'summary'] as const,
}

// ---------- IAM ----------
export const useAccounts = () => useQuery({ queryKey: qk.accounts, queryFn: iam.accounts })
export const useAccount = (id: number) =>
  useQuery({ queryKey: qk.account(id), queryFn: () => iam.account(id) })
export const useUsers = () =>
  useQuery({ queryKey: qk.users, queryFn: iam.users, staleTime: 5 * 60_000 })
/** Users the given user may impersonate (HO: any FA or CLIENT; FA: clients they advise). */
export const useImpersonable = (username: string, enabled = true) =>
  useQuery({
    queryKey: qk.impersonable(username),
    queryFn: () => iam.impersonable(username),
    enabled: enabled && !!username,
    staleTime: 60_000,
  })
/** Account ids the user can see. */
export const useUserAccounts = (username: string) =>
  useQuery({
    queryKey: qk.userAccounts(username),
    queryFn: () => iam.userAccounts(username),
    enabled: !!username,
  })
export const useProfile = (partyId?: number) =>
  useQuery({
    queryKey: qk.profile(partyId ?? 0),
    queryFn: () => iam.profile(partyId!),
    enabled: !!partyId,
  })
export const useBanks = (id: number) =>
  useQuery({ queryKey: qk.banks(id), queryFn: () => iam.banks(id) })
export const useAuthorizations = (id: number) =>
  useQuery({ queryKey: qk.authorizations(id), queryFn: () => iam.authorizations(id) })

// ---------- EsPortfolio ----------
export const useAssets = () => useQuery({ queryKey: qk.assets, queryFn: portfolio.assets })
export const usePositions = (id: number) =>
  useQuery({ queryKey: qk.positions(id), queryFn: () => portfolio.positions(id) })
export const useValuation = (id: number, basis: 'EOD' | 'LAST') =>
  useQuery({
    queryKey: qk.valuation(id, basis),
    queryFn: () => portfolio.valuation(id, basis),
  })
export const useCash = (id: number) =>
  useQuery({ queryKey: qk.cash(id), queryFn: () => portfolio.cash(id) })
export const useQuotes = () =>
  useQuery({ queryKey: qk.quotes, queryFn: () => portfolio.quotes(), refetchInterval: 30_000 })
export const useBars = (code: string) =>
  useQuery({ queryKey: qk.bars(code), queryFn: () => portfolio.bars(code), enabled: !!code })
export const useTransactions = (accountId?: number) =>
  useQuery({
    queryKey: qk.transactions(accountId),
    queryFn: () => portfolio.transactions(accountId ? { accountId } : undefined),
  })
export const useLedgerTransaction = (orderRef?: string, status?: string) =>
  useQuery({
    queryKey: ['portfolio', 'transaction', orderRef, status],
    queryFn: () => portfolio.transactionByOrder(orderRef!),
    enabled: !!orderRef,
    retry: false,
  })
export const useBusinessWindow = () =>
  useQuery({ queryKey: ['portfolio', 'business-window'], queryFn: portfolio.businessWindow, refetchInterval: 60_000 })
export const useDemoClock = () =>
  useQuery({ queryKey: ['portfolio', 'demo-clock'], queryFn: portfolio.demoClock, refetchInterval: 15_000 })
export const useModels = () => useQuery({ queryKey: qk.models, queryFn: portfolio.models })
export const useDrift = (id: number, enabled = true) =>
  useQuery({
    queryKey: qk.drift(id),
    queryFn: () => portfolio.drift(id),
    enabled,
    retry: false,
  })
export const useEvaluations = (id: number, enabled = true) =>
  useQuery({
    queryKey: qk.evaluations(id),
    queryFn: () => portfolio.evaluations(id),
    enabled,
    retry: false,
  })

// ---------- Orders ----------
export const useOrders = (filters?: { accountId?: number; status?: string; type?: string }) =>
  useQuery({
    queryKey: qk.orders(filters),
    queryFn: () => orders.list(filters),
    refetchInterval: 5_000,
  })
export const useOrder = (id: number) =>
  useQuery({
    queryKey: qk.order(id),
    queryFn: () => orders.get(id),
    // Status moves asynchronously after submit (RabbitMQ), so poll while the order is in flight.
    refetchInterval: (q) =>
      ['QUEUED', 'PROCESSING'].includes(q.state.data?.status ?? '') ? 1_500 : false,
  })
export const useAudit = () => useQuery({ queryKey: qk.audit, queryFn: orders.audit })
export const useStatistics = () =>
  useQuery({ queryKey: qk.statistics, queryFn: orders.statistics, refetchInterval: 10_000 })

// ---------- Policies ----------
export const usePolicyCatalog = () =>
  useQuery({ queryKey: qk.policyCatalog, queryFn: policies.catalog })
export const useEffectivePolicies = (accountId?: number) =>
  useQuery({
    queryKey: qk.policyEffective(accountId),
    queryFn: () => policies.effective(accountId),
  })

// ---------- Alerts ----------
export const useAlerts = (filters?: {
  accountId?: number
  type?: string
  status?: string
  severity?: string
}) => useQuery({ queryKey: qk.alerts(filters), queryFn: () => alerts.list(filters) })
export const useAlertSummary = () =>
  useQuery({ queryKey: qk.alertSummary, queryFn: alerts.summary })

/**
 * Mutation that shows a toast with the backend's message on failure and refreshes the given
 * query prefixes on success.
 */
export function useApiMutation<V, R>(
  fn: (vars: V) => Promise<R>,
  opts: {
    invalidate?: QueryKey[]
    success?: string | ((r: R) => string | undefined)
    onSuccess?: (r: R, vars: V) => void
  } = {}
) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (r, vars) => {
      opts.invalidate?.forEach((queryKey) => qc.invalidateQueries({ queryKey }))
      const msg = typeof opts.success === 'function' ? opts.success(r) : opts.success
      if (msg) toast.success(msg)
      opts.onSuccess?.(r, vars)
    },
    onError: (e) => {
      toast.error(errorMessage(e))
    },
  })
}
