import { createFileRoute } from '@tanstack/react-router'
import { MarketDetail } from '@/features/market/market-detail'

export const Route = createFileRoute('/_authenticated/market/$code')({
  component: MarketDetail,
})
