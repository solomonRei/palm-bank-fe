import {
  ArrowLeftRight,
  Bell,
  CandlestickChart,
  LayoutDashboard,
  Languages,
  Palette,
  Scale,
  ScrollText,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import { useMessages } from '@/i18n'
import { common } from '@/i18n/common'
import { type SidebarData } from '../types'

/** Navigation of the console, labelled in the current language. */
export function useSidebarData(): SidebarData {
  const { nav } = useMessages(common)
  return {
    navGroups: [
      {
        title: nav.overview,
        items: [
          { title: nav.dashboard, url: '/', icon: LayoutDashboard },
          { title: nav.alerts, url: '/alerts', icon: Bell },
        ],
      },
      {
        title: nav.moneyMovement,
        items: [
          { title: nav.orders, url: '/orders', icon: ArrowLeftRight },
          { title: nav.audit, url: '/audit', icon: ScrollText },
        ],
      },
      {
        title: nav.clients,
        items: [
          { title: nav.accounts, url: '/accounts', icon: Wallet },
          { title: nav.market, url: '/market', icon: CandlestickChart },
          { title: nav.rebalancing, url: '/rebalance', icon: Scale },
        ],
      },
      {
        title: nav.configuration,
        items: [
          { title: nav.policies, url: '/policies', icon: ShieldCheck },
          {
            title: nav.settings,
            icon: Palette,
            items: [
              { title: nav.appearance, url: '/settings', icon: Palette },
              { title: nav.language, url: '/settings/language', icon: Languages },
            ],
          },
        ],
      },
    ],
  }
}
