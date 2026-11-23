import { Check, Languages } from 'lucide-react'
import { LANGS, useLang, useMessages } from '@/i18n'
import { common } from '@/i18n/common'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export function LanguageSwitch() {
  const { lang, setLang } = useLang()
  const t = useMessages(common)
  const current = LANGS.find((l) => l.code === lang)
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant='ghost' size='sm' className='gap-1.5 rounded-full px-2.5' aria-label={t.header.language}>
          <Languages className='size-4' />
          <span className='text-xs font-semibold'>{current?.short}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='min-w-40'>
        <DropdownMenuLabel className='text-xs text-muted-foreground'>{t.header.language}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {LANGS.map((l) => (
          <DropdownMenuItem key={l.code} onClick={() => setLang(l.code)} className='gap-2'>
            <span className='w-6 text-xs font-semibold text-muted-foreground'>{l.short}</span>
            <span className='flex-1'>{l.label}</span>
            {l.code === lang && <Check className='size-4 text-primary' />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
