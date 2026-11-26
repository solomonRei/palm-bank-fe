import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { Alerts } from '@/features/alerts'

const search = z.object({ id: z.coerce.number().optional().catch(undefined) })

export const Route = createFileRoute('/_authenticated/alerts/')({
  validateSearch: search,
  component: Alerts,
})
