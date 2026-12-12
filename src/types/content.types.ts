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
};
