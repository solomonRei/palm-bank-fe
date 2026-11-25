import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { Rebalance } from '@/features/rebalance'

const search = z.object({ accountId: z.coerce.number().optional().catch(undefined) })

export const Route = createFileRoute('/_authenticated/rebalance/')({
  validateSearch: search,
  component: Rebalance,
})
