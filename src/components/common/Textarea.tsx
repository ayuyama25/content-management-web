import type { TextareaHTMLAttributes } from 'react';

export function Textarea({
  className = '',
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`block w-full rounded border border-content-border-strong bg-white p-3 text-base font-normal leading-8 text-content-body outline-none focus:border-content-action focus:ring-2 focus:ring-content-selected disabled:bg-content-hover ${className}`}
    />
  );
}
