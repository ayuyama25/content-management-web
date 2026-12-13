import type {
  ContentEditorField,
  ContentEditorView,
} from '../../types/content.types.ts';
import { countGraphemeClusters } from '../../utils/content.validation.ts';
import cancelIcon from '../../assets/icon/cancel.svg';
import doneIcon from '../../assets/icon/done.svg';
import editIcon from '../../assets/icon/edit.svg';
import saveIcon from '../../assets/icon/save.svg';
import { IconButton } from '../common/IconButton.tsx';
import { Input } from '../common/Input.tsx';
import { Textarea } from '../common/Textarea.tsx';

type ContentFieldEditorProps = {
  field: ContentEditorField;
  label: string;
  displayValue: string;
  editor: ContentEditorView;
  multiline?: boolean;
};

const titleTextClassName =
  'text-2xl font-bold leading-[1.4] text-content-text md:text-3xl';

export function ContentFieldEditor({
  field,
  label,
  displayValue,
  editor,
  multiline = false,
}: ContentFieldEditorProps) {
  const fieldView = editor[field];
  const canSave =
    fieldView.validation.valid &&
    fieldView.isDirty &&
    !fieldView.isComposing &&
    !editor.isSaving;
  const validationMessage =
    !fieldView.isComposing && !fieldView.validation.valid
      ? fieldView.validation.message
      : undefined;
  const validationMessageWithLength =
    validationMessage && validationMessage.includes('文字で入力してください')
      ? `${validationMessage} 現在${countGraphemeClusters(fieldView.value)}文字です。`
      : validationMessage;
  const bodyDisplayScrollClassName =
    multiline && !fieldView.isEditing
      ? 'max-h-[calc(100dvh-230px)] overflow-y-auto content-native-scroll'
      : '';
  const displayContentClassName = multiline
    ? `rounded-lg bg-white p-7 ${bodyDisplayScrollClassName}`
    : 'flex min-h-[52px] items-center px-7';
  const editContentClassName = 'min-w-0';
  const editActionClassName = 'flex min-h-13 flex-col items-stretch gap-2';

  if (!fieldView.isEditing) {
    return (
      <section
        aria-label={label}
        className="grid grid-cols-[minmax(0,1fr)_118px] items-start gap-x-6"
      >
        <div className={displayContentClassName}>
          {multiline ? (
            <p className="whitespace-pre-wrap wrap-break-word text-base leading-8 text-content-body">
              {displayValue}
            </p>
          ) : (
            <h1 className={`wrap-break-word ${titleTextClassName}`}>
              {displayValue}
            </h1>
          )}
        </div>
        <div className="flex min-h-13 flex-col items-stretch gap-2">
          <IconButton
            aria-label="Edit"
            title="編集"
            disabled={editor.isSaving}
            onClick={() => editor.beginEdit(field)}
            icon={editIcon}
            tone="primary"
          />
          {fieldView.isSuccessVisible && (
            <p
              role="status"
              className="flex items-center gap-1 text-sm text-content-primary"
            >
              <img
                src={doneIcon}
                alt=""
                className="size-5 rounded bg-content-button"
              />
              保存しました
            </p>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label={label}
      className="relative grid grid-cols-[minmax(0,1fr)_118px] items-start gap-x-6"
    >
      <div className={editContentClassName}>
        {multiline ? (
          <Textarea
            aria-label={label}
            value={fieldView.value}
            rows={8}
            className="field-sizing-content resize-none overflow-y-hidden p-7"
            onChange={(event) => editor.changeValue(field, event.target.value)}
            onCompositionStart={() => editor.setComposing(field, true)}
            onCompositionEnd={() => editor.setComposing(field, false)}
            disabled={editor.isSaving}
          />
        ) : (
          <Input
            aria-label={label}
            type="text"
            value={fieldView.value}
            className={`px-7 py-1 ${titleTextClassName}`}
            onChange={(event) => editor.changeValue(field, event.target.value)}
            onCompositionStart={() => editor.setComposing(field, true)}
            onCompositionEnd={() => editor.setComposing(field, false)}
            disabled={editor.isSaving}
          />
        )}
      </div>
      <div className={editActionClassName}>
        <div className="flex gap-2">
          <IconButton
            aria-label="Cancel"
            title="キャンセル"
            disabled={editor.isSaving}
            onClick={() => editor.cancel(field)}
            icon={cancelIcon}
            tone="muted"
          />
          <IconButton
            aria-label="Save"
            title="保存"
            disabled={!canSave}
            onClick={() => editor.save(field)}
            icon={saveIcon}
            tone="primary"
          />
        </div>
      </div>
      {validationMessageWithLength && (
        <p role="alert" className="col-span-2 mt-3 text-sm text-red-600">
          {validationMessageWithLength}
        </p>
      )}
      {fieldView.error && (
        <p role="alert" className="col-span-2 mt-3 text-sm text-red-600">
          {fieldView.error}
        </p>
      )}
    </section>
  );
}
