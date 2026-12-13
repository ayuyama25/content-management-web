import type { ButtonHTMLAttributes } from 'react';

type IconButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children'
> & {
  icon: string;
  label?: string;
  tone?: 'primary' | 'muted' | 'outline' | 'danger';
};

export function IconButton({
  icon,
  tone = 'primary',
  className = '',
  type = 'button',
  'aria-label': ariaLabel,
  label = ariaLabel,
  ...props
}: IconButtonProps) {
  return (
    <button
      {...props}
      type={type}
      aria-label={ariaLabel}
      className={`inline-flex size-13 shrink-0 flex-col items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-content-action disabled:cursor-not-allowed disabled:opacity-50 ${
        tone === 'primary'
          ? 'bg-content-button hover:bg-content-primary'
          : tone === 'outline'
            ? 'border border-content-action bg-white text-content-action hover:bg-content-selected'
            : tone === 'danger'
              ? 'bg-transparent text-red-600 hover:bg-transparent'
              : 'bg-content-button-muted hover:bg-content-muted'
      } ${className}`}
    >
      <img src={icon} alt="" className="size-6" />
      {label && (
        <span
          className={`text-xs font-medium leading-3 ${tone === 'outline' || tone === 'danger' ? (tone === 'danger' ? 'text-red-600' : 'text-content-action') : 'text-white'}`}
        >
          {label}
        </span>
      )}
    </button>
  );
}
