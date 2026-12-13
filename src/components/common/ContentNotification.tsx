import type { ContentNotification as ContentNotificationState } from '../../types/content.types.ts';

type ContentNotificationProps = {
  notification: ContentNotificationState;
  onClose: () => void;
};

export function ContentNotification({
  notification,
  onClose,
}: ContentNotificationProps) {
  return (
    <div
      role="alert"
      className="sticky top-0 z-20 mb-4 flex items-start gap-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 shadow-sm"
    >
      <p className="min-w-0 flex-1">{notification.message}</p>
      <button
        type="button"
        aria-label="通知を閉じる"
        title="通知を閉じる"
        onClick={onClose}
        className="shrink-0 rounded px-2 py-1 font-bold hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-content-action"
      >
        ×
      </button>
    </div>
  );
}
