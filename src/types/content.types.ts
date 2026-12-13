/**
 * 既存バックエンドのContent APIレスポンス型。
 * API契約に従い、title・bodyのnullを許容する。
 * 保存時の業務バリデーションとは独立して扱う。
 */
export type ContentResponse = {
  id: number;
  title: string | null;
  body: string | null;
  createdAt: string;
  updatedAt: string;
};

/**
 * サイドバーの一覧表示に使用するモデル。
 * 表示用のタイトルを保持する。
 */
export type ContentListItem = {
  id: number;
  title: string;
};

export type ContentPageOutletContext = {
  selectedContent?: ContentResponse;
  editor?: ContentEditorView;
};

export type ContentUpdateRequest = {
  title: string;
  body: string;
};

export type ContentEditorField = 'title' | 'body';

export type ContentValidationResult = {
  valid: boolean;
  message?: string;
};

export type ContentEditorFieldView = {
  value: string;
  isEditing: boolean;
  isDirty: boolean;
  isComposing: boolean;
  validation: ContentValidationResult;
  error?: string;
  isSuccessVisible: boolean;
};

export type ContentEditorView = {
  contentId: number;
  title: ContentEditorFieldView;
  body: ContentEditorFieldView;
  hasUnsavedChanges: boolean;
  isSaving: boolean;
  beginEdit: (field: ContentEditorField) => void;
  changeValue: (field: ContentEditorField, value: string) => void;
  setComposing: (field: ContentEditorField, isComposing: boolean) => void;
  save: (field: ContentEditorField) => void;
  cancel: (field: ContentEditorField) => void;
};
