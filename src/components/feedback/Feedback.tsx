import { LoaderCircle } from 'lucide-react'

interface FeedbackProps {
  children: string
  className?: string
  tone?: 'error' | 'success' | 'notice'
  role?: 'alert' | 'status'
}

export function Feedback({ children, className = '', tone = 'notice', role = 'status' }: FeedbackProps) {
  const toneClass = {
    error: 'border-red-300 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200',
    success: 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200',
    notice: 'border-border bg-muted text-foreground',
  }[tone]

  return (
    <p className={`rounded-lg border px-4 py-3 text-sm leading-6 ${toneClass} ${className}`} role={role}>
      {children}
    </p>
  )
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-muted-foreground" role="status">
      <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
      <span>{label}</span>
    </div>
  )
}
