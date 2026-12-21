import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary: 'bg-gold text-petrol hover:bg-gold-dark',
  secondary: 'border border-line bg-white text-petrol hover:border-ink-3 hover:bg-ground',
  ghost: 'text-petrol hover:bg-muted',
};

const sizes: Record<Size, string> = {
  sm: 'h-11 px-4 text-sm rounded-lg gap-1.5',
  md: 'h-12 px-4 text-base rounded-lg gap-2',
  lg: 'h-14 px-5 text-base font-bold rounded-lg gap-2',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action focus-visible:ring-offset-2',
        'disabled:pointer-events-none disabled:border-transparent disabled:bg-muted-2 disabled:text-ink-2',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  ),
);
Button.displayName = 'Button';
