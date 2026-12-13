import type { TextareaHTMLAttributes } from 'react';

export function Textarea({
  className = '',
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`block min-h-105 w-full resize-y rounded border border-content-action bg-white p-3 text-base font-normal leading-8 text-content-body outline-none focus:ring-2 focus:ring-content-selected disabled:bg-content-hover ${className}`}
    />
  );
}
