type ContentSuccessNoticeProps = {
  visible: boolean;
};

export function ContentSuccessNotice({ visible }: ContentSuccessNoticeProps) {
  if (!visible) {
    return null;
  }

  return (
    <p
      role="status"
      className="pointer-events-none absolute left-1/2 top-4 z-30 -translate-x-1/2 rounded bg-content-selected px-4 py-2 text-sm text-content-primary shadow-sm"
    >
      保存しました
    </p>
  );
}
