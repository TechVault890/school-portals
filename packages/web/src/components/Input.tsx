import { forwardRef, type InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
    return (
      <div className="mb-4">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-surface-fg mb-1 dark:text-surface-fg/90"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`flex w-full rounded-lg border border-surface-muted bg-surface px-3 py-2 text-sm text-surface-fg placeholder:text-surface-muted/60 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent disabled:opacity-60 disabled:pointer-events-none ${error ? 'border-danger' : ''} ${className ?? ''}`}
          {...props}
        />
        {error && (
          <p className="mt-1 text-xs text-danger">{error}</p>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';
