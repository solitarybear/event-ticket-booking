import { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, useId } from 'react';
import type { Category } from '../types';

const buttonStyles = {
  primary: 'bg-cobalt text-white hover:bg-cobalt-dark disabled:bg-line disabled:text-ink-soft',
  quiet: 'bg-white text-ink ring-1 ring-line hover:ring-ink-soft disabled:opacity-50',
  danger: 'bg-white text-stop ring-1 ring-line hover:ring-stop disabled:opacity-50',
};

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonStyles }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${buttonStyles[variant]} ${className}`}
      {...props}
    />
  );
}

type FieldProps = { label: string; error?: string; hint?: ReactNode };

export function TextField({ label, error, hint, className = '', ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm placeholder:text-ink-soft/60 aria-invalid:border-stop"
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-stop">
          {error}
        </p>
      )}
      {hint && !error && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}

export function SelectField({ label, error, className = '', children, ...props }: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <select id={id} className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm" {...props}>
        {children}
      </select>
      {error && <p className="mt-1 text-sm text-stop">{error}</p>}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-lg bg-stop/10 px-3 py-2 text-sm text-stop">
      {children}
    </p>
  );
}

const categoryColors: Record<Category, string> = {
  concert: 'bg-[#e0458b]',
  conference: 'bg-cobalt',
  sports: 'bg-go',
  theatre: 'bg-[#8a4fd8]',
};

export function CategoryTag({ category }: { category: Category }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium capitalize text-ink-soft">
      <span aria-hidden className={`size-2 rounded-full ${categoryColors[category]}`} />
      {category}
    </span>
  );
}
