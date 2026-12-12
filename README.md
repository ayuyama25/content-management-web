# content-management-web

BtoB向けナレッジ管理サービスのフロントエンドです。既存バックエンドとは独立したディレクトリで管理します。

## 環境構築条件

- Node.js: `26.14.0`（nodenvで管理）
- npm: `11.21.3`（Node.js 26.14.0に付属）
- リポジトリルートの `.node-version` にNode.jsのバージョンを定義

リポジトリルートで次を実行すると、プロジェクト単位のNode.jsバージョンが選択されます。

```sh
nodenv install 26.14.0
nodenv local 26.14.0
cd content-management-web
npm install
```

グローバルのNode.jsバージョンは変更しません。

## 開発コマンド

```sh
npm run dev
npm run lint
npm run build
```

## 品質チェックの責務

- Oxlint: React Hooks、Reactコンポーネントのexport、明示的な`any`、未使用変数などの静的Lint
- TypeScript: `tsc -b` による型チェック。`strict`、未使用ローカル変数・引数などを検査
- Vite: 開発サーバーと本番向けビルド

VS Codeでは公式Oxc拡張（`oxc.oxc-vscode`）を推奨します。Lint結果はエディタ上に表示され、修正可能な問題は保存時に自動修正されます。

## フォーマット方針

既存バックエンドの`.prettierrc`に合わせ、`singleQuote: true`、`trailingComma: "all"`を設定しています。Prettier本体の導入と共通実行基盤の構築は、今後の共通基盤構築時に行います。
