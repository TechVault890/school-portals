import { forwardRef, type ButtonHTMLAttributes } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

const variantClasses: Record<string, string> = {
  primary: 'bg-brand text-brand-fg hover:opacity-90 disabled:opacity-60 disabled:pointer-events-none',
  secondary:
    'bg-surface-alt text-surface-fg border border-surface-muted hover:bg-surface-muted/50 disabled:opacity-60 disabled:pointer-events-none',
  danger: 'bg-danger text-white hover:opacity-90 disabled:opacity-60 disabled:pointer-events-none',
  ghost: 'text-surface-fg hover:bg-surface-alt/50 disabled:opacity-60 disabled:pointer-events-none',
};

const sizeClasses: Record<string, string> = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-base',
  lg: 'px-6 py-3 text-lg',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', disabled, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      disabled={disabled}
      className={`inline-flex items-center justify-center rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 ${variantClasses[variant]} ${sizeClasses[size]} ${className ?? ''}`}
      {...props}
    />
  ),
);

Button.displayName = 'Button';
