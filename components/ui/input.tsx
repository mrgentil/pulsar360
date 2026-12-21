import * as React from "react"
import { cn } from "@/lib/utils"

export const fieldClass =
  "w-full min-h-12 rounded-[10px] border border-control bg-white px-3.5 text-base text-ink placeholder:text-muted aria-invalid:border-danger disabled:opacity-60"

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input className={cn(fieldClass, className)} ref={ref} {...props} />
)
Input.displayName = "Input"

export { Input }
