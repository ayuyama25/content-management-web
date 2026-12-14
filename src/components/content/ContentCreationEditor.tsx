import type {
  ContentCreationView,
  ContentEditorField,
} from '../../types/content.types.ts';
import cancelIcon from '../../assets/icon/cancel.svg';
import saveIcon from '../../assets/icon/save.svg';
import { CONTENT_CREATION_RESULT_UNKNOWN_MESSAGE } from '../../utils/content.messages.ts';
import { IconButton } from '../common/IconButton.tsx';
import { Input } from '../common/Input.tsx';
import { Textarea } from '../common/Textarea.tsx';
import {
  ContentFieldMessage,
  getContentFieldMessage,
} from './ContentFieldMessage.tsx';
import {
  CONTENT_BODY_INPUT_CLASS_NAME,
  CONTENT_FIELD_ACTION_CLASS_NAME,
  CONTENT_FIELD_BUTTON_GROUP_CLASS_NAME,
  CONTENT_FIELD_CONTENT_CLASS_NAME,
  CONTENT_FIELD_ERROR_ROW_CLASS_NAME,
  CONTENT_FIELD_ERROR_INPUT_CLASS_NAME,
  CONTENT_FIELD_ICON_BUTTON_CLASS_NAME,
  CONTENT_FIELD_MESSAGE_CLASS_NAME,
  CONTENT_FIELD_GRID_CLASS_NAME,
  CONTENT_TITLE_FIELD_CLASS_NAME,
  CONTENT_TITLE_TEXT_CLASS_NAME,
} from './contentField.styles.ts';

type ContentCreationEditorProps = {
  creation: ContentCreationView;
  onCancel?: () => void;
};

function CreationFieldMessage({
  field,
  creation,
  className,
}: {
  field: ContentEditorField;
  creation: ContentCreationView;
  className: string;
}) {
  const fieldView = creation[field];
  return (
    <ContentFieldMessage
      value={fieldView.value}
      validation={fieldView.validation}
      isComposing={fieldView.isComposing}
      isTouched={fieldView.isTouched}
      error={fieldView.error}
      className={`${className} ${CONTENT_FIELD_MESSAGE_CLASS_NAME}`}
    />
  );
}

export function ContentCreationEditor({
  creation,
  onCancel,
}: ContentCreationEditorProps) {
  const isLocked = creation.isSaving || creation.isRefreshing;
  const hasTitleMessage = Boolean(getContentFieldMessage(creation.title));
  const hasBodyMessage = Boolean(getContentFieldMessage(creation.body));

  return (
    <>
      <div className="grid grid-cols-1 gap-y-5">
        <div className={CONTENT_FIELD_GRID_CLASS_NAME}>
          <div
            className={`${CONTENT_FIELD_ACTION_CLASS_NAME} ${hasTitleMessage ? CONTENT_FIELD_ERROR_ROW_CLASS_NAME : ''}`}
          >
            <div className={CONTENT_FIELD_BUTTON_GROUP_CLASS_NAME}>
              <IconButton
                aria-label="Cancel"
                title="キャンセル"
                disabled={isLocked}
                onClick={onCancel ?? creation.cancel}
                icon={cancelIcon}
                tone="muted"
                className={CONTENT_FIELD_ICON_BUTTON_CLASS_NAME}
              />
              <IconButton
                aria-label="Save"
                title="保存"
                disabled={!creation.canSave}
                onClick={creation.save}
                icon={saveIcon}
                tone="primary"
                className={CONTENT_FIELD_ICON_BUTTON_CLASS_NAME}
              />
            </div>
          </div>
          <CreationFieldMessage
            field="title"
            creation={creation}
            className="order-2 mt-3 md:order-0 md:col-start-1 md:row-start-1 md:mt-0"
          />
          <section
            aria-label="タイトル"
            className={`${CONTENT_FIELD_CONTENT_CLASS_NAME} order-3 md:order-0 ${hasTitleMessage ? CONTENT_FIELD_ERROR_ROW_CLASS_NAME : 'md:row-start-1'}`}
          >
            <Input
              aria-label="タイトル"
              type="text"
              placeholder="タイトルを入力"
              value={creation.title.value}
              autoFocus
              className={`${CONTENT_TITLE_FIELD_CLASS_NAME} ${CONTENT_TITLE_TEXT_CLASS_NAME} ${hasTitleMessage ? CONTENT_FIELD_ERROR_INPUT_CLASS_NAME : ''}`}
              onChange={(event) =>
                creation.changeValue('title', event.target.value)
              }
              onBlur={() => creation.touch('title')}
              onCompositionStart={() => creation.setComposing('title', true)}
              onCompositionEnd={() => creation.setComposing('title', false)}
              disabled={isLocked}
            />
          </section>
        </div>

        <div className={CONTENT_FIELD_GRID_CLASS_NAME}>
          <CreationFieldMessage
            field="body"
            creation={creation}
            className="order-1 mt-3 md:order-0 md:col-start-1 md:row-start-1 md:mt-0"
          />
          <section
            aria-label="本文"
            className={`${CONTENT_FIELD_CONTENT_CLASS_NAME} order-2 md:order-0 ${hasBodyMessage ? CONTENT_FIELD_ERROR_ROW_CLASS_NAME : 'md:row-start-1'}`}
          >
            <Textarea
              aria-label="本文"
              placeholder="本文を入力"
              value={creation.body.value}
              rows={8}
              className={`${CONTENT_BODY_INPUT_CLASS_NAME} ${hasBodyMessage ? CONTENT_FIELD_ERROR_INPUT_CLASS_NAME : ''}`}
              onChange={(event) =>
                creation.changeValue('body', event.target.value)
              }
              onBlur={() => creation.touch('body')}
              onCompositionStart={() => creation.setComposing('body', true)}
              onCompositionEnd={() => creation.setComposing('body', false)}
              disabled={isLocked}
            />
          </section>
        </div>
      </div>

      {creation.hasResultUnknown && (
        <div
          role="alert"
          className="mt-6 rounded border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <p>{CONTENT_CREATION_RESULT_UNKNOWN_MESSAGE}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={creation.refreshList}
              disabled={creation.isRefreshing || creation.isSaving}
              className="rounded bg-content-button px-3 py-2 text-sm font-bold text-white hover:bg-content-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-content-action disabled:cursor-not-allowed disabled:opacity-50"
            >
              {creation.isRefreshing ? '一覧を確認中…' : '一覧を再取得'}
            </button>
            <button
              type="button"
              onClick={creation.retrySave}
              disabled={
                !creation.canRetry || creation.isRefreshing || creation.isSaving
              }
              className="rounded bg-content-button-muted px-3 py-2 text-sm font-bold text-white hover:bg-content-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-content-action disabled:cursor-not-allowed disabled:opacity-50"
            >
              保存を再試行
            </button>
          </div>
        </div>
      )}
    </>
  );
}
