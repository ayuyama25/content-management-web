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
  creation?: ContentCreationView;
  successNotification?: ContentSuccessNotification;
  onCancelField?: (field: ContentEditorField) => void;
  onCancelCreation?: () => void;
};

export type ContentUpdateRequest = {
  title: string;
  body: string;
};

export type ContentCreateRequest = {
  title: string;
  body: string;
};

export type ContentEditorField = 'title' | 'body';

export type ContentValidationResult = {
  valid: boolean;
  message?: string;
  code?: ContentValidationErrorCode;
  length?: number;
};

export type ContentValidationErrorCode = 'required' | 'length' | 'safeLimit';

export type ContentFieldErrorKind =
  'validation' | 'technical' | 'communication';

export type ContentFieldError = {
  kind: ContentFieldErrorKind;
  message: string;
  code?: ContentValidationErrorCode;
};

export type ContentNotification = {
  kind: 'error';
  message: string;
  action?: {
    label: string;
  };
};

export type ContentSuccessNotification = {
  contentId: number;
  field: ContentEditorField;
  operation: 'create' | 'update';
};

export type ContentEditorFieldView = {
  value: string;
  isEditing: boolean;
  isDirty: boolean;
  isComposing: boolean;
  isTouched: boolean;
  validation: ContentValidationResult;
  error?: ContentFieldError;
  isSuccessVisible: boolean;
};

export type ContentEditorView = {
  contentId: number;
  title: ContentEditorFieldView;
  body: ContentEditorFieldView;
  hasUnsavedChanges: boolean;
  isSaving: boolean;
  notification?: ContentNotification;
  beginEdit: (field: ContentEditorField) => void;
  changeValue: (field: ContentEditorField, value: string) => void;
  setComposing: (field: ContentEditorField, isComposing: boolean) => void;
  touch: (field: ContentEditorField) => void;
  save: (field: ContentEditorField) => void;
  cancel: (field: ContentEditorField) => void;
  dismissNotification: () => void;
};

export type ContentCreationFieldView = {
  value: string;
  isComposing: boolean;
  isTouched: boolean;
  validation: ContentValidationResult;
  error?: ContentFieldError;
};

export type ContentCreationView = {
  title: ContentCreationFieldView;
  body: ContentCreationFieldView;
  hasUnsavedChanges: boolean;
  isSaving: boolean;
  isRefreshing: boolean;
  hasResultUnknown: boolean;
  canRetry: boolean;
  notification?: ContentNotification;
  canSave: boolean;
  changeValue: (field: ContentEditorField, value: string) => void;
  setComposing: (field: ContentEditorField, isComposing: boolean) => void;
  touch: (field: ContentEditorField) => void;
  save: () => void;
  retrySave: () => void;
  refreshList: () => void;
  dismissNotification: () => void;
  cancel: () => void;
};
