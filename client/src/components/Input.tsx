import { InputHTMLAttributes, forwardRef } from "react";
import { twMerge } from "tailwind-merge";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, ...props }, ref) => {
    return (
      <div className="w-full space-y-2">
        {label && (
          <label className="text-sm font-medium text-foreground/80 ml-1">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={twMerge(
            "w-full px-4 py-3 rounded-2xl bg-muted/50 border-2 border-transparent",
            "focus:outline-none focus:border-primary/20 focus:bg-background focus:ring-4 focus:ring-primary/10",
            "placeholder:text-muted-foreground/50 transition-all duration-200",
            error && "border-destructive/50 bg-destructive/5 focus:border-destructive focus:ring-destructive/10",
            className
          )}
          {...props}
        />
        {error && (
          <p className="text-xs text-destructive font-medium ml-1">{error}</p>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";
