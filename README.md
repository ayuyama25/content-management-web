# Content Management Web

コンテンツの一覧・参照・作成・編集・削除を行うWebアプリケーション。コア機能の有用性とUXを検証するための進化型プロトタイプとして開発する。企業内ナレッジ管理は想定利用シーンの一つであり、用途を限定するものではない。

## 開発状況

Phase 3の共通基盤構築・GET疎通確認まで完了。業務機能は未実装であり、実装状況は [開発計画](docs/plan.md) を参照する。

### 前提

- Node.js: `26.14.0`（nodenvで管理）
- npm: `11.21.3`（Node.js 26.14.0に付属）
- リポジトリルートの `.node-version` にNode.jsのバージョンを定義
- 既存バックエンド：[recruit-frontend](https://github.com/ncdcdev/recruit-frontend)
- フロントエンドとバックエンドは独立したリポジトリとして管理する。

```text
Projects/
├── recruit-frontend/       # 提供バックエンド
└── content-management-web/ # 本リポジトリ
```

バックエンドは提供リポジトリのREADMEに従って起動する。Swagger UIは `http://localhost:3000/api`。フロントエンドは本リポジトリのルートで以下を実行する。

## ローカル開発

```sh
nodenv install 26.14.0
nodenv local 26.14.0
cd content-management-web
npm ci
npm run dev
```

グローバルのNode.jsバージョンは変更しません。

Viteの既定ポートは5173。実際のURLは起動ログを確認する。API通信は`/api`をベースURLとし、開発時はVite proxy経由でバックエンドへ接続する方針である。proxy設定と実API接続の確認はPhase 3で行う。本番配信時のAPI接続・セキュリティ構成は今回の対象外とする。nodenv利用時は `.node-version` が適用され、通常の `node` / `npm` がnodenvのshimsを参照していることを確認する。

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

テスト・フォーマット等のコマンドは導入後に追記する。初期環境の実行結果はローカルで確認すること。

## 技術選定と設計意図

- React + Vite + TypeScript：独立した既存APIを利用し、PCブラウザでの操作性を検証するための必要十分なSPA構成。SSRやBFFを現段階で導入しない。将来の認証・配信構成は要件確定後に判断する。
- Oxlint：バックエンドのESLintとは独立して管理し、React/TypeScriptの静的Lintを担当する。型チェックはTypeScriptが担当する。
- TanStack Query：採用。取得・作成・更新・削除のサーバー状態、cache、通信状態を管理する。楽観的更新、cache永続化、タブ間同期、オフライン対応は行わない。共通ProviderとGET Queryを導入済み。
- React Router：採用。URLによる選択復元と履歴の基盤として導入済み。無効ID補正や離脱確認は後続Phaseで実装する。
- Vitest / React Testing Library：採用。型・API契約の最小テスト環境を導入済み。重要ロジックとユーザー操作を段階的に自動検証する。
- Tailwind CSS：採用。提供DesignSpecを基準にデザイントークンを整備し、スタイリングの一貫性、共通コンポーネントの保守性、チーム開発の効率、継続的なUX改善に活用する。Tailwindの既定値に合わせてデザインを変更せず、必要に応じて通常のCSSも併用する。Vite pluginを導入済み。
- shadcn/ui：条件付き採用。確認ダイアログ等、アクセシビリティや操作制御に有益なUIに限定して検討する。
- Prettier：採用予定。既存バックエンドの設定に合わせ、共通フォーマット基盤構築時に導入する。
- Playwright：余力に応じて採用を検討する。Storybookは今回対象外とする。
- Node.js・npm：バックエンドと実行環境を揃え、環境再現性と開発者の運用負担を改善する。
- 詳細な採用区分と互換性確認方針は [技術設計](docs/technical-design.md) に記載する。

### UX上の主要な設計判断

- 一覧を登録日時順に固定し、更新による位置の変動を避ける。初期選択は最新更新ページとし、URL指定を優先する。
- タイトルと本文を独立して編集・保存し、操作意図と永続化される内容を一致させる。
- 保存成功は操作対象付近に控えめに通知し、失敗は明確に伝える。
- 新規ページは初回保存まで永続化せず、不要なページの生成を防ぐ。
- 保存済みデータと編集中データを分離し、離脱確認・削除確認によって意図しない情報消失を防ぐ。
- 仮ページはブラウザタブごとに1件までとし、異常データは無断補正せず、通常の編集・保存による修正を促す。
- 現行APIの全件取得を利用して参照時の即時性を検証する。将来の取得方式や階層構造を先回りして実装せず、変更の影響を局所化する。

これらはUX検証のための仮説でもあり、実際のユーザー検証を完了したものではない。

## 提供デザイン

提供DesignSpecと画像を優先する。参照元・配置方法は [提供資料の案内](docs/reference/README.md) を参照する。

## 開発資料

- [要件・目的・スコープ](docs/requirements.md)
- [UX仕様・設計判断](docs/ux-design.md)
- [技術設計・実現方法](docs/technical-design.md)
- [提供デザイン・画像の参照方法](docs/reference/README.md)
- [開発計画・完了条件](docs/plan.md)
- [AIとの協働・開発ルール](AGENTS.md)

提出時には、実装済み機能、追加仕様、起動手順、採用技術と理由、検証結果、未対応事項を実態に合わせて更新する。

