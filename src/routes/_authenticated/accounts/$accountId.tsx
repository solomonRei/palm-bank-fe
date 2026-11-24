import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { AccountDetail } from '@/features/accounts/account-detail'

const search = z.object({
  tab: z
    .enum(['portfolio', 'activity', 'banks', 'settings', 'profile', 'documents'])
    .optional()
    .catch(undefined),
})

export const Route = createFileRoute('/_authenticated/accounts/$accountId')({
  validateSearch: search,
  component: AccountDetail,
})
