import { type SVGProps } from 'react'

export function PalmLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox='0 0 32 32'
      fill='none'
      stroke='currentColor'
      strokeWidth={2.2}
      strokeLinecap='round'
      aria-hidden
      {...props}
    >
      <path d='M16 28V15' />
      <path d='M16 15c-2-4-6-5-10-3 3-1 6 0 8 3' />
      <path d='M16 15c2-4 6-5 10-3-3-1-6 0-8 3' />
      <path d='M16 15c-1-4-4-7-8-7 3 1 6 3 7 6' />
      <path d='M16 15c1-4 4-7 8-7-3 1-6 3-7 6' />
    </svg>
  )
}
