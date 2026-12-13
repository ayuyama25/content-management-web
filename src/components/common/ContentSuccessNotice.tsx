type ContentSuccessNoticeProps = {
  visible: boolean;
  message?: string;
};

export function ContentSuccessNotice({
  visible,
  message = '保存しました',
}: ContentSuccessNoticeProps) {
  if (!visible) {
    return null;
  }

  return (
    <p
      role="status"
      className="pointer-events-none absolute left-1/2 top-4 z-30 -translate-x-1/2 rounded bg-content-selected px-4 py-2 text-sm text-content-primary shadow-sm"
    >
      {message}
    </p>
  );
}
