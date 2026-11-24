import { useNavigate } from '@tanstack/react-router'
import { type ColumnDef } from '@tanstack/react-table'
import { Ban, Lock, UserRound } from 'lucide-react'
import { useAccounts } from '@/lib/api/hooks'
import type { Account } from '@/lib/api/types'
import { date } from '@/lib/format'
import { type Shape, useMessages } from '@/i18n'
import { enumLabel, useEnumLabel } from '@/i18n/enum'
import { accounts } from '@/i18n/messages/accounts'
import { Badge } from '@/components/ui/badge'
import { DataTable, DataTableColumnHeader, facetFilter } from '@/components/data-table'
import { AppHeader, PageTitle } from '@/components/app-header'
import { Main } from '@/components/layout/main'
import { StatusBadge } from '@/components/status-badge'
import { OwnerAvatars } from './components/owner-avatars'

type ListMessages = Shape<typeof accounts.en>['list']

const getColumns = (t: ListMessages): ColumnDef<Account>[] => [
  {
    accessorKey: 'id',
    header: ({ column }) => <DataTableColumnHeader column={column} title='#' />,
    cell: ({ row }) => <span className='font-medium tabular-nums'>#{row.original.id}</span>,
  },
  {
    id: 'account',
    accessorFn: (a) => `${a.accountNum} ${a.owners.map((o) => o.alias).join(' ')}`,
    header: t.account,
    cell: ({ row }) => (
      <div className='flex items-center gap-3'>
        <OwnerAvatars owners={row.original.owners} />
        <div className='leading-tight'>
          <div className='font-medium'>{row.original.owners.map((o) => o.alias).join(' & ')}</div>
          <div className='font-mono text-xs text-muted-foreground'>{row.original.accountNum}</div>
        </div>
      </div>
    ),
  },
  {
    accessorKey: 'accountType',
    header: t.type,
    filterFn: facetFilter,
    cell: ({ getValue }) => <Badge variant='outline'>{enumLabel(getValue<string>())}</Badge>,
  },
  {
    accessorKey: 'registrationType',
    header: t.registration,
    filterFn: facetFilter,
    cell: ({ getValue }) => enumLabel(getValue<string>()),
  },
  {
    accessorKey: 'status',
    header: t.status,
    cell: ({ row }) => (
      <span className='flex flex-wrap items-center gap-1.5'>
        <StatusBadge value={row.original.status} />
        {row.original.configuration?.transfersSuspended && (
          <Badge variant='outline' className='border-red-500/40 text-red-600'>
            <Ban /> {t.suspended}
          </Badge>
        )}
        {row.original.restrictions.map((r) => (
          <Badge key={r.code} variant='outline' className='border-amber-500/40 text-amber-700 dark:text-amber-400'>
            <Lock /> {r.code}
          </Badge>
        ))}
      </span>
    ),
  },
  {
    id: 'advisor',
    accessorFn: (a) => a.advisor ?? '',
    header: t.advisor,
    filterFn: facetFilter,
    cell: ({ row }) =>
      row.original.advisor ? (
        <Badge variant='outline' className='font-normal'>
          <UserRound /> {row.original.advisor}
        </Badge>
      ) : (
        <span className='text-muted-foreground'>—</span>
      ),
  },
  {
    accessorKey: 'settlementCurrency',
    header: t.currency,
  },
  {
    accessorKey: 'openedAt',
    header: ({ column }) => <DataTableColumnHeader column={column} title={t.opened} />,
    cell: ({ getValue }) => <span className='text-muted-foreground'>{date(getValue<string>())}</span>,
  },
]

export function Accounts() {
  const navigate = useNavigate()
  const { data, isLoading } = useAccounts()
  const t = useMessages(accounts).list
  const label = useEnumLabel()
  const columns = getColumns(t)
  const types = [...new Set((data ?? []).map((a) => a.accountType))]
  const regs = [...new Set((data ?? []).map((a) => a.registrationType))]
  const advisors = [...new Set((data ?? []).map((a) => a.advisor ?? ''))].sort()
  return (
    <>
      <AppHeader />
      <Main>
        <PageTitle
          title={t.title}
          description={t.description}
        />
        <DataTable
          columns={columns}
          data={data}
          loading={isLoading}
          searchPlaceholder={t.search}
          pageSize={15}
          onRowClick={(a) => navigate({ to: '/accounts/$accountId', params: { accountId: String(a.id) } })}
          filters={[
            { columnId: 'accountType', title: t.type, options: types.map((v) => ({ value: v, label: label(v) })) },
            { columnId: 'registrationType', title: t.registration, options: regs.map((v) => ({ value: v, label: label(v) })) },
            { columnId: 'advisor', title: t.advisor, options: advisors.map((v) => ({ value: v, label: v || t.noAdvisor })) },
          ]}
        />
      </Main>
    </>
  )
}
