import { createFileRoute } from '@tanstack/react-router'
import { Market } from '@/features/market'

export const Route = createFileRoute('/_authenticated/market/')({
  component: Market,
})
