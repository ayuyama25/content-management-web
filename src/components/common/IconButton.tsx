import type { ButtonHTMLAttributes } from 'react';

type IconButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children'
> & {
  icon: string;
  tone?: 'primary' | 'muted';
};

export function IconButton({
  icon,
  tone = 'primary',
  className = '',
  type = 'button',
  'aria-label': ariaLabel,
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
          : 'bg-content-button-muted hover:bg-content-muted'
      } ${className}`}
    >
      <img src={icon} alt="" className="size-6" />
      {ariaLabel && (
        <span className="text-xs font-medium leading-3 text-white">
          {ariaLabel}
        </span>
      )}
    </button>
  );
}
