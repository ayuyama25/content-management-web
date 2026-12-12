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
