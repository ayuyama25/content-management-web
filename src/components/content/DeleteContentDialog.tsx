import { ConfirmDialog } from '../common/ConfirmDialog.tsx';

type DeleteContentDialogProps = {
  open: boolean;
  title: string;
  hasUnsavedChanges: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DeleteContentDialog({
  open,
  title,
  hasUnsavedChanges,
  onCancel,
  onConfirm,
}: DeleteContentDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      title="ページを削除しますか？"
      message={`「${title}」を削除します。削除したページは元に戻せません。${hasUnsavedChanges ? '未保存の変更も失われます。' : ''}`}
      cancelLabel="キャンセル"
      confirmLabel="削除"
      destructive
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
