import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { NewOrder } from '@/features/orders/new-order'

const search = z.object({
  accountId: z.coerce.number().optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/orders/new')({
  validateSearch: search,
  component: NewOrder,
})
