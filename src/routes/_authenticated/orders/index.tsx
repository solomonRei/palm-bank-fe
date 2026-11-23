import { z } from 'zod'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { Orders } from '@/features/orders'

const search = z.object({
  create: z.enum(['journal', 'ach']).optional().catch(undefined),
  accountId: z.coerce.number().optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/orders/')({
  validateSearch: search,
  // journals moved to their own step-by-step page; keep old links working
  beforeLoad: ({ search }) => {
    if (search.create === 'journal') throw redirect({ to: '/orders/new', search: { accountId: search.accountId } })
  },
  component: Orders,
})
