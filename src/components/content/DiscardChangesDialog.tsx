import { ConfirmDialog } from '../common/ConfirmDialog.tsx';

type DiscardChangesDialogProps = {
  open: boolean;
  isCreationCancel?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DiscardChangesDialog({
  open,
  isCreationCancel = false,
  onCancel,
  onConfirm,
}: DiscardChangesDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      title={
        isCreationCancel
          ? '新規作成を取り消しますか？'
          : '未保存の変更があります'
      }
      message={
        isCreationCancel
          ? '入力したタイトルと本文は保存されません。'
          : '保存していない変更は失われます。よろしいですか？'
      }
      cancelLabel={isCreationCancel ? '作成を続ける' : '編集を続ける'}
      confirmLabel={isCreationCancel ? '作成を取り消す' : '変更を破棄'}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
