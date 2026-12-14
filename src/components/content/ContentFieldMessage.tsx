import type {
  ContentFieldError,
  ContentValidationResult,
} from '../../types/content.types.ts';
import { getContentValidationMessage } from '../../utils/content.validation.ts';

type ContentFieldMessageProps = {
  value: string;
  validation: ContentValidationResult;
  isComposing: boolean;
  isTouched: boolean;
  error?: ContentFieldError;
  className?: string;
};

export function getContentFieldMessage({
  value,
  validation,
  isComposing,
  isTouched,
  error,
}: Omit<ContentFieldMessageProps, 'className'>): string | undefined {
  const validationError = error
    ? {
        valid: false,
        code: error.code,
        message: error.message,
      }
    : validation;
  const message =
    error?.kind === 'communication' || error?.kind === 'technical'
      ? error.message
      : isTouched && !isComposing
        ? getContentValidationMessage(value, validationError)
        : undefined;

  return error?.kind === 'validation' && isComposing ? undefined : message;
}

export function ContentFieldMessage({
  value,
  validation,
  isComposing,
  isTouched,
  error,
  className = 'col-span-2 mt-3 text-sm text-red-600',
}: ContentFieldMessageProps) {
  const message = getContentFieldMessage({
    value,
    validation,
    isComposing,
    isTouched,
    error,
  });

  if (!message || (error?.kind === 'validation' && isComposing)) {
    return null;
  }

  return (
    <p role="alert" className={className}>
      {message}
    </p>
  );
}
