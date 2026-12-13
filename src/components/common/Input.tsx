import type { InputHTMLAttributes } from 'react';

export function Input({
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`block w-full rounded border border-content-border-strong bg-white p-3 text-content-text outline-none focus:border-content-action focus:ring-2 focus:ring-content-selected disabled:bg-content-hover ${className}`}
    />
  );
}
