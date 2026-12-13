import type {
  ContentEditorField,
  ContentEditorView,
} from '../../types/content.types.ts';
import { countGraphemeClusters } from '../../utils/content.validation.ts';

type ContentFieldEditorProps = {
  field: ContentEditorField;
  label: string;
  displayValue: string;
  editor: ContentEditorView;
  multiline?: boolean;
};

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

  if (!fieldView.isEditing) {
    return (
      <section aria-label={label}>
        {multiline ? (
          <p className="whitespace-pre-wrap break-words text-base leading-8 text-content-body">
            {displayValue}
          </p>
        ) : (
          <h1 className="break-words text-2xl font-bold leading-relaxed text-content-text md:text-3xl">
            {displayValue}
          </h1>
        )}
        <button
          type="button"
          onClick={() => editor.beginEdit(field)}
          disabled={editor.isSaving}
          className="mt-4 rounded text-sm font-bold text-content-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-content-action disabled:cursor-not-allowed disabled:opacity-50"
        >
          Edit
        </button>
        {fieldView.isSuccessVisible && (
          <p role="status" className="mt-2 text-sm text-content-primary">
            保存しました
          </p>
        )}
      </section>
    );
  }

  return (
    <section aria-label={label}>
      <label className="block text-sm font-bold text-content-text">
        {label}
        {multiline ? (
          <textarea
            value={fieldView.value}
            rows={8}
            onChange={(event) => editor.changeValue(field, event.target.value)}
            onCompositionStart={() => editor.setComposing(field, true)}
            onCompositionEnd={() => editor.setComposing(field, false)}
            disabled={editor.isSaving}
            className="mt-2 block w-full resize-y rounded border border-content-border-strong p-3 text-base font-normal leading-8 text-content-body outline-none focus:border-content-action focus:ring-2 focus:ring-content-selected disabled:bg-content-hover"
          />
        ) : (
          <input
            type="text"
            value={fieldView.value}
            onChange={(event) => editor.changeValue(field, event.target.value)}
            onCompositionStart={() => editor.setComposing(field, true)}
            onCompositionEnd={() => editor.setComposing(field, false)}
            disabled={editor.isSaving}
            className="mt-2 block w-full rounded border border-content-border-strong p-3 text-xl font-bold text-content-text outline-none focus:border-content-action focus:ring-2 focus:ring-content-selected disabled:bg-content-hover"
          />
        )}
      </label>
      <div className="mt-2 flex items-start justify-between gap-4 text-sm">
        <p className="text-content-muted">
          {countGraphemeClusters(fieldView.value)} 文字 /{' '}
          {fieldView.isComposing
            ? '入力中…'
            : fieldView.validation.valid
              ? '入力可能'
              : fieldView.validation.message}
        </p>
        <div className="flex shrink-0 gap-3">
          <button
            type="button"
            onClick={() => editor.save(field)}
            disabled={!canSave}
            className="rounded bg-content-action px-3 py-2 font-bold text-white hover:bg-content-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-content-action disabled:cursor-not-allowed disabled:opacity-50"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => editor.cancel(field)}
            disabled={editor.isSaving}
            className="rounded border border-content-border-strong px-3 py-2 font-bold text-content-body hover:bg-content-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-content-action disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>
      {fieldView.error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {fieldView.error}
        </p>
      )}
    </section>
  );
}
