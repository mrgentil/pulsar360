import * as React from "react"
import { cn } from "@/lib/utils"
import { fieldClass } from "./input"

const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea className={cn(fieldClass, "py-3", className)} ref={ref} {...props} />
  )
)
Textarea.displayName = "Textarea"

export { Textarea }
