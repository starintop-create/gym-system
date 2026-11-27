import type { ReactNode } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'

interface AuthFieldProps {
  id: string
  label: string
  type: string
  autoComplete: string
  registration: UseFormRegisterReturn
  error?: string
  endAdornment?: ReactNode
  min?: number
  step?: number | 'any'
}

export function AuthField({
  id,
  label,
  type,
  autoComplete,
  registration,
  error,
  endAdornment,
  min,
  step,
}: AuthFieldProps) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium" htmlFor={id}>{label}</label>
      <div className="relative">
        <input
          {...registration}
          aria-describedby={error ? `${id}-error` : undefined}
          aria-invalid={Boolean(error)}
          autoComplete={autoComplete}
          className={`h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring ${endAdornment ? 'pe-12' : ''}`}
          id={id}
          min={min}
          step={step}
          type={type}
        />
        {endAdornment && <div className="absolute inset-y-0 end-1 flex items-center">{endAdornment}</div>}
      </div>
      {error && <p className="text-sm text-red-700 dark:text-red-300" id={`${id}-error`}>{error}</p>}
    </div>
  )
}
