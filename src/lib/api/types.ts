// Response and request shapes of the Palm Transactions microservices.
// Monetary values arrive as JSON numbers (BigDecimal on the backend).

// ---------- IAM (:8081, /api/iam) ----------
export type AccountType = 'CURRENT' | 'BROKERAGE' | 'CUSTODY'
export type AccountStatus = 'ACTIVE' | 'FROZEN' | 'CLOSED' | 'PENDING' | string

export type Owner = {
  partyId: number
  alias: string
  partyType: string
  role: string
  dateOfBirth?: string | null
  kycStatus: string
}

export type AccountConfiguration = {
  accountId?: number
  achDepositEnabled: boolean
  achWithdrawalEnabled: boolean
  journalsInEnabled: boolean
  journalsOutEnabled: boolean
  securitiesTransferOutEnabled: boolean
  thirdPartyTransfersEnabled: boolean
  transfersSuspended: boolean
  updatedBy?: string | null
  updatedAt?: string | null
}

export type Restriction = {
  code: string
  reason?: string | null
  since?: string | null
}

export type Account = {
  id: number
  accountNum: string
  accountType: AccountType
  registrationType: string
  status: AccountStatus
  settlementCurrency: string
  openedAt: string
  owners: Owner[]
  restrictions: Restriction[]
  configuration: AccountConfiguration
  /** Username of the Financial Advisor (FA) who advises this account. */
  advisor?: string | null
}

/** HO = Home Office, FA = Financial Advisor (reports to an HO supervisor), CLIENT = account owner. */
export type Role = 'HO' | 'FA' | 'CLIENT'
export const ROLES: readonly Role[] = ['HO', 'FA', 'CLIENT']

export type IamUser = {
  username: string
  displayName: string
  active: boolean
  roles: Role[]
  /** HO username an FA reports to. */
  supervisor: string | null
  /** Party a CLIENT user is linked to. */
  partyId: number | null
  partyAlias: string | null
}

export type ImpersonationCheck = { actor: string; target: string; allowed: boolean }

export type Address = {
  street?: string | null
  city?: string | null
  state?: string | null
  postalCode?: string | null
  country?: string | null
}

export type Profile = {
  partyId: number
  givenName?: string | null
  familyName?: string | null
  email?: string | null
  phone?: string | null
  address?: Address | null
  taxIdType?: string | null
  taxIdLast4?: string | null
  citizenship?: string | null
  taxResidency?: string | null
  employmentStatus?: string | null
  riskTolerance?: string | null
  investmentObjective?: string | null
  notificationPreferences?: {
    channels: string[]
    mutedAlertTypes: string[]
  } | null
  updatedAt?: string | null
}

export type BankRelationship = {
  id: number
  accountId: number
  status: string
  accountOwnerName: string
  ownerNameMatches: boolean
  bankName: string
  routingNumber: string
  accountNumberLast4: string
  bankAccountType: 'CHECKING' | 'SAVINGS'
  nickname?: string | null
  createdAt: string
  approvedAt?: string | null
  verificationAttempts: number
}

export type CreateBankRelationship = {
  accountOwnerName: string
  bankName: string
  routingNumber: string
  accountNumber: string
  bankAccountType: 'CHECKING' | 'SAVINGS'
  nickname?: string
}

export type AuthorizationType = 'LOA' | 'SLOA' | 'IRA_DISTRIBUTION_FORM'
export const AUTHORIZATION_TYPES: readonly AuthorizationType[] = ['LOA', 'SLOA', 'IRA_DISTRIBUTION_FORM']

/** ADA = Account Document Approval: every uploaded document waits for a Home Office review. */
export type AuthorizationStatus =
  | 'ADA_PENDING'
  | 'ADA_APPROVED'
  | 'ADA_REJECTED'
  | 'ADA_EXPIRED'
  | 'USED'
  | 'REVOKED'

export type Authorization = {
  id: number
  accountId: number
  type: AuthorizationType | string
  payeeAccountId?: number | null
  assetCode?: string | null
  maxAmount?: number | null
  validFrom?: string | null
  validUntil?: string | null
  status: AuthorizationStatus | string
  signedByAllOwners: boolean
  medallionGuaranteed: boolean
  consumedByTransferRef?: string | null
  createdAt: string
  uploadedBy?: string | null
  reviewedBy?: string | null
  reviewedAt?: string | null
  reviewNote?: string | null
}

export type CreateAuthorization = {
  type: AuthorizationType
  payeeAccountId?: number | null
  assetCode?: string | null
  maxAmount?: number | null
  /** ISO instants. */
  validFrom?: string | null
  validUntil?: string | null
  signedByAllOwners: boolean
  medallionGuaranteed: boolean
}

// ---------- EsPortfolio (:8082, /api/portfolio) ----------
export type Asset = {
  code: string
  type: 'CASH' | 'SECURITY'
  name: string
  currency: string
  quantityScale: number
  status: string
  lastPrice?: number | null
  priceAsOf?: string | null
  previousClose?: number | null
  eodClose?: number | null
  eodDate?: string | null
  lastTradeAt?: string | null
  exchange?: string | null
  session?: string | null
}

export type Position = {
  assetCode: string
  assetType: 'CASH' | 'SECURITY'
  quantity: number
  lastPrice: number
  price: number
  priceDate?: string | null
  marketValue: number
  currency: string
}

export type Valuation = {
  accountId: number
  priceBasis: 'EOD' | 'LAST'
  positions: Position[]
  totalsByCurrency: Record<string, number>
}

export type CashBalance = {
  currency: string
  cash: number
  withdrawable: number
  pendingIncoming: number
  pendingOutgoing: number
  holds: { transactionId: number; amount: number; releaseAt: string }[]
}

export type Quote = {
  code: string
  lastPrice: number
  lastTradeAt?: string | null
  previousClose?: number | null
  change?: number | null
  changePct?: number | null
  eodClose?: number | null
  eodDate?: string | null
  session?: string | null
  currency: string
}

export type Bar = {
  date: string
  open: number
  high: number
  low: number
  close: number
  adjClose?: number | null
  volume: number
}

export type LedgerTransaction = {
  id: number
  orderId: number
  orderRef: string
  orderType: OrderType
  status: string
  fromAccountId?: number | null
  toAccountId?: number | null
  assetCode: string
  quantity: number
  category?: string | null
  bankRelationshipId?: number | null
  bankLast4?: string | null
  reasonCode?: string | null
  reason?: string | null
  expectedSettlementAt?: string | null
  createdAt: string
  updatedAt: string
  settledAt?: string | null
}

export type Model = {
  id: number
  name: string
  cashTargetPct: number
  absoluteBandPp: number
  relativeBandPct: number
  minTradeNotional: number
  allocations: { assetCode: string; targetPct: number }[]
}

export type DriftRow = {
  assetCode: string
  targetPct: number
  actualPct: number
  driftPp: number
  bandPp?: number
  outsideBand: boolean
  quantity?: number
  price?: number
  marketValue?: number
}

export type Drift = {
  accountId: number
  modelId: number
  modelName: string
  totalValue: number
  cash: number
  cashPct: number
  cashTargetPct: number
  rebalanceRequired: boolean
  maxAbsoluteDriftPp: number
  drifts: DriftRow[]
  evaluatedAt: string
}

export type Trade = {
  side: 'BUY' | 'SELL'
  assetCode: string
  quantity: number
  price: number
  notional: number
}

export type Skipped = { side: 'BUY' | 'SELL'; assetCode: string; reason: string }

export type Proposal = {
  accountId: number
  modelId: number
  modelName: string
  rebalanceRequired: boolean
  totalValue: number
  cashBefore: number
  cashBuffer: number
  cashAfter: number
  trades: Trade[]
  skipped: Skipped[]
}

export type Execution = {
  batchRef: string
  accountId: number
  modelId: number
  trades: Trade[]
  skipped: Skipped[]
  driftAfter: Drift
  executedAt: string
}

export type Evaluation = {
  id: number
  accountId: number
  modelId: number
  modelName: string
  trigger: string
  rebalanceRequired: boolean
  maxAbsoluteDriftPp: number
  totalValue: number
  drifts: DriftRow[]
  proposal: Trade[]
  evaluatedAt?: string
  createdAt?: string
}

// ---------- EligibilityService (:8083, /api) ----------
export type OrderType =
  | 'JOURNAL_CASH'
  | 'JOURNAL_SECURITIES'
  | 'ACH_DEPOSIT'
  | 'ACH_WITHDRAWAL'

export const ORDER_STATUSES = [
  'DRAFT',
  'ELIGIBLE',
  'INELIGIBLE',
  'QUEUED',
  'PROCESSING',
  'COMPLETED',
  'REJECTED',
  'RETURNED',
  'CANCELED',
  'FAILED',
] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export type Reason = { code: string; message: string; rule?: string | null }
export type Condition = {
  code: string
  kind: string
  message: string
  rule?: string | null
}

export type DocumentCondition =
  | 'LOA_REQUIRED'
  | 'ALL_OWNER_SIGNATURES_REQUIRED'
  | 'MEDALLION_GUARANTEE_REQUIRED'
  | 'IRA_DISTRIBUTION_FORM_REQUIRED'

export type DocumentRequirementStatus = 'MISSING' | 'PENDING_ADA' | 'OVERRIDDEN'

/** A document the rule chain asked for and what stands in for it. */
export type DocumentRequirement = {
  code: DocumentCondition | string
  message: string
  status: DocumentRequirementStatus
  pendingAuthorizationId: number | null
  overrideId: number | null
  overriddenBy: string | null
  overrideReason: string | null
}

/** HO waiver of one document requirement for one order. */
export type DocumentOverride = {
  id: number
  conditionCode: string
  reason: string
  grantedBy: string
  impersonatedBy: string | null
  grantedAt: string
}

export type Eligibility = {
  transferId?: number | null
  decision: 'ELIGIBLE' | 'INELIGIBLE' | string
  category?: string | null
  reasons: Reason[]
  conditions: Condition[]
  warnings: (Reason | string)[]
  authorization?: { id: number; type: string } | null
  approvalRequired: boolean
  missingDocuments: string[]
  /** Absent on responses from services that predate document approval. */
  documents?: DocumentRequirement[]
  assetType?: string | null
  strategy?: string | null
  stoppedAtRule?: string | null
  checkedRules: string[]
  checkedAt: string
  rulesVersion: string
}

export type StatusChange = {
  from?: string | null
  to: string
  source: string
  note?: string | null
  at: string
}

export type Order = {
  id: number
  /** Assigned on submit; null while the order is a draft. */
  orderRef: string | null
  orderType: OrderType
  fromAccountId?: number | null
  toAccountId?: number | null
  assetCode: string
  quantity: number
  status: OrderStatus
  createdBy?: string | null
  /** Real user who created the order while impersonating createdBy. */
  impersonatedBy?: string | null
  createdAt: string
  updatedAt: string
  category?: string | null
  bankRelationshipId?: number | null
  bankLast4?: string | null
  iraTaxYear?: number | null
  approvalRequired: boolean
  approvedBy?: string | null
  approvedAt?: string | null
  submittedAt?: string | null
  completedAt?: string | null
  transactionId?: number | null
  transactionStatus?: string | null
  reasonCode?: string | null
  reason?: string | null
  /** When EsPortfolio expects the money to move (the latest of the order's transactions). */
  expectedSettlementAt?: string | null
  allowedNextStatuses: string[]
  lastEligibility?: Eligibility | null
  documentOverrides?: DocumentOverride[]
  statusHistory?: StatusChange[]
  audit?: { action: string; description: string; occurredAt: string }[]
  /** Transactions of the order, one per asset; a journal may move several assets at once. */
  legs?: OrderLeg[]
}

/** One transaction of an order: its own eligibility result and ledger status. */
export type OrderLeg = {
  legNo: number
  /** Ledger reference: the order reference for a single-asset order, ORD-{id}-{n} otherwise. */
  legRef: string
  orderType: OrderType
  assetCode: string
  quantity: number
  decision?: string | null
  eligibility?: Eligibility | null
  transactionId?: number | null
  transactionStatus?: string | null
  reasonCode?: string | null
  reason?: string | null
}

export type CreateJournal = {
  fromAccountId: number
  toAccountId: number
  /** One asset… */
  assetCode?: string
  quantity?: number
  /** …or several: one order, one transaction per asset, settled together. */
  legs?: { assetCode: string; quantity: number }[]
  createdBy?: string
}

export type CreateAch = {
  accountId: number
  bankRelationshipId: number
  direction: 'INCOMING' | 'OUTGOING'
  amount: number
  createdBy?: string
  iraTaxYear?: number
}

export type SubmitResponse = {
  accepted: boolean
  replayed: boolean
  message: string
  order: Order
  revalidation?: Eligibility | null
}

export type PolicyScope = 'ACCOUNT' | 'REGISTRATION_TYPE' | 'ACCOUNT_TYPE' | 'GLOBAL'

export type PolicyOverride = {
  scope: PolicyScope
  scopeValue?: string | null
  value: number
  updatedBy: string
  updatedAt: string
}

export type PolicyCatalogItem = {
  key: string
  description: string
  codeDefault: number
  codeDefaultsByAccountType: Record<string, number>
  overrides: PolicyOverride[]
}

export type EffectivePolicy = { key: string; value: number; source: string }

export type AuditEvent = {
  id: number
  transferId: number
  action: string
  description: string
  occurredAt: string
}

export type TransferStatistics = {
  transfersCreated: number
  eligibilityChecks: number
  eligible: number
  ineligible: number
  approved: number
  executed: number
  executionRejected: number
  checksByAssetType: Record<string, number>
}

// ---------- AlertService (:8084, /api/alerts) ----------
export type Severity = 'INFO' | 'WARNING' | 'CRITICAL'
export type AlertStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED'

export type Alert = {
  id: number
  type: string
  severity: Severity
  status: AlertStatus
  accountId?: number | null
  partyId?: number | null
  orderRef?: string | null
  title: string
  message: string
  createdAt: string
  acknowledgedBy?: string | null
  acknowledgedAt?: string | null
  resolvedAt?: string | null
  deliveries?: {
    partyId?: number | null
    channel: string
    status: string
    destination?: string | null
    reason?: string | null
    sentAt?: string | null
  }[]
}

export type AlertSummary = {
  total: number
  open: number
  byType: Record<string, number>
  byStatus: Record<string, number>
  bySeverity: Record<string, number>
}

export type ApiError = {
  timestamp?: string
  status: number
  code?: string
  message?: string
  path?: string
}

/** When the brokerage moves money: business days, regular session, EOD cutoff. */
export type BusinessWindow = {
  enabled: boolean
  open: boolean
  zone: string
  opensAt: string
  cutoff: string
  now: string
  nextOpen?: string | null
  closesAt?: string | null
  reason?: string | null
}

export type DemoClockPreset = 'REAL' | 'WEEKEND' | 'AFTER_CUTOFF' | 'HOLIDAY' | 'BEFORE_CUTOFF' | 'MIDDAY' | 'NEXT_OPEN'

/** The time EsPortfolio believes it is; shifted for demonstrations of the business calendar. */
export type DemoClock = {
  simulated: boolean
  now: string
  realNow: string
  offsetSeconds: number
  window: BusinessWindow
}
