import type {
  ContentEditorField,
  ContentEditorView,
} from '../../types/content.types.ts';
import cancelIcon from '../../assets/icon/cancel.svg';
import editIcon from '../../assets/icon/edit.svg';
import saveIcon from '../../assets/icon/save.svg';
import { IconButton } from '../common/IconButton.tsx';
import { Input } from '../common/Input.tsx';
import { Textarea } from '../common/Textarea.tsx';
import {
  ContentFieldMessage,
  getContentFieldMessage,
} from './ContentFieldMessage.tsx';
import {
  CONTENT_BODY_DISPLAY_CLASS_NAME,
  CONTENT_BODY_INPUT_CLASS_NAME,
  CONTENT_FIELD_ACTION_CLASS_NAME,
  CONTENT_FIELD_BUTTON_GROUP_CLASS_NAME,
  CONTENT_FIELD_CONTENT_CLASS_NAME,
  CONTENT_FIELD_EDIT_BUTTON_CLASS_NAME,
  CONTENT_FIELD_ERROR_ROW_CLASS_NAME,
  CONTENT_FIELD_ERROR_INPUT_CLASS_NAME,
  CONTENT_FIELD_GRID_CLASS_NAME,
  CONTENT_FIELD_ICON_BUTTON_CLASS_NAME,
  CONTENT_FIELD_MESSAGE_CLASS_NAME,
  CONTENT_TITLE_DISPLAY_CLASS_NAME,
  CONTENT_TITLE_FIELD_CLASS_NAME,
  CONTENT_TITLE_TEXT_CLASS_NAME,
} from './contentField.styles.ts';

type ContentFieldEditorProps = {
  field: ContentEditorField;
  label: string;
  displayValue: string;
  editor: ContentEditorView;
  multiline?: boolean;
  onCancel?: (field: ContentEditorField) => void;
};

export function ContentFieldEditor({
  field,
  label,
  displayValue,
  editor,
  multiline = false,
  onCancel,
}: ContentFieldEditorProps) {
  const fieldView = editor[field];
  const canSave =
    fieldView.validation.valid &&
    fieldView.isDirty &&
    !fieldView.isComposing &&
    !editor.isSaving;
  const bodyDisplayScrollClassName =
    multiline && !fieldView.isEditing ? CONTENT_BODY_DISPLAY_CLASS_NAME : '';
  const displayContentClassName = multiline
    ? `rounded-lg bg-white p-7 ${bodyDisplayScrollClassName}`
    : CONTENT_TITLE_DISPLAY_CLASS_NAME;
  const hasMessage = Boolean(
    getContentFieldMessage({
      value: fieldView.value,
      validation: fieldView.validation,
      isComposing: fieldView.isComposing,
      isTouched: fieldView.isTouched,
      error: fieldView.error,
    }),
  );

  if (!fieldView.isEditing) {
    return (
      <section aria-label={label} className={CONTENT_FIELD_GRID_CLASS_NAME}>
        <div
          className={`order-2 ${CONTENT_FIELD_CONTENT_CLASS_NAME} ${displayContentClassName}`}
        >
          {multiline ? (
            <p className="whitespace-pre-wrap wrap-break-word text-base leading-8 text-content-body">
              {displayValue}
            </p>
          ) : (
            <h1 className={`wrap-break-word ${CONTENT_TITLE_TEXT_CLASS_NAME}`}>
              {displayValue}
            </h1>
          )}
        </div>
        <div className={CONTENT_FIELD_ACTION_CLASS_NAME}>
          <IconButton
            aria-label="Edit"
            title="編集"
            disabled={editor.isSaving}
            onClick={() => editor.beginEdit(field)}
            icon={editIcon}
            tone="primary"
            className={CONTENT_FIELD_EDIT_BUTTON_CLASS_NAME}
          />
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label={label}
      className={`relative ${CONTENT_FIELD_GRID_CLASS_NAME}`}
    >
      <ContentFieldMessage
        value={fieldView.value}
        validation={fieldView.validation}
        isComposing={fieldView.isComposing}
        isTouched={fieldView.isTouched}
        error={fieldView.error}
        className={`order-2 mt-3 md:order-0 md:col-start-1 md:row-start-1 md:mt-0 ${CONTENT_FIELD_MESSAGE_CLASS_NAME}`}
      />
      <div
        className={`${CONTENT_FIELD_CONTENT_CLASS_NAME} order-3 md:order-0 ${hasMessage ? CONTENT_FIELD_ERROR_ROW_CLASS_NAME : 'md:row-start-1'}`}
      >
        {multiline ? (
          <Textarea
            aria-label={label}
            value={fieldView.value}
            placeholder="本文を入力"
            rows={8}
            className={`${CONTENT_BODY_INPUT_CLASS_NAME} ${hasMessage ? CONTENT_FIELD_ERROR_INPUT_CLASS_NAME : ''}`}
            onChange={(event) => editor.changeValue(field, event.target.value)}
            onBlur={() => editor.touch(field)}
            onCompositionStart={() => editor.setComposing(field, true)}
            onCompositionEnd={() => editor.setComposing(field, false)}
            disabled={editor.isSaving}
          />
        ) : (
          <Input
            aria-label={label}
            type="text"
            value={fieldView.value}
            placeholder="タイトルを入力"
            className={`${CONTENT_TITLE_FIELD_CLASS_NAME} ${CONTENT_TITLE_TEXT_CLASS_NAME} ${hasMessage ? CONTENT_FIELD_ERROR_INPUT_CLASS_NAME : ''}`}
            onChange={(event) => editor.changeValue(field, event.target.value)}
            onBlur={() => editor.touch(field)}
            onCompositionStart={() => editor.setComposing(field, true)}
            onCompositionEnd={() => editor.setComposing(field, false)}
            disabled={editor.isSaving}
          />
        )}
      </div>
      <div
        className={`${CONTENT_FIELD_ACTION_CLASS_NAME} ${hasMessage ? CONTENT_FIELD_ERROR_ROW_CLASS_NAME : ''}`}
      >
        <div className={CONTENT_FIELD_BUTTON_GROUP_CLASS_NAME}>
          <IconButton
            aria-label="Cancel"
            title="キャンセル"
            disabled={editor.isSaving}
            onClick={() => (onCancel ? onCancel(field) : editor.cancel(field))}
            icon={cancelIcon}
            tone="muted"
            className={CONTENT_FIELD_ICON_BUTTON_CLASS_NAME}
          />
          <IconButton
            aria-label="Save"
            title="保存"
            disabled={!canSave}
            onClick={() => editor.save(field)}
            icon={saveIcon}
            tone="primary"
            className={CONTENT_FIELD_ICON_BUTTON_CLASS_NAME}
          />
        </div>
      </div>
    </section>
  );
}
