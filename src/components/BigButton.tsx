import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

const styles = {
  primary: 'bg-indigo-700 text-white shadow-md shadow-indigo-700/25 hover:bg-indigo-800 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400',
  secondary: 'bg-white text-slate-900 ring-1 ring-slate-300 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700 dark:hover:bg-slate-800',
}

export function BigButton({ to, children, variant = 'primary' }: { to: string; children: ReactNode; variant?: keyof typeof styles }) {
  return (
    <Link
      to={to}
      className={`flex min-h-14 w-full items-center justify-center rounded-2xl px-5 text-lg font-extrabold transition focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${styles[variant]}`}
    >
      {children}
    </Link>
  )
}
