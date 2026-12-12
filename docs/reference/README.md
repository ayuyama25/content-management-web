# 提供資料の参照方法

## 原本

提供リポジトリ `recruit-frontend` の `Design/DesignSpec/index.html` と関連CSS等、および `Design/img/` がデザインの参照元である。

- [DesignSpec](https://github.com/ncdcdev/recruit-frontend/blob/main/Design/DesignSpec/index.html)
- [画像](https://github.com/ncdcdev/recruit-frontend/tree/main/Design/img)

## ローカル配置

フロントエンドの `docs/reference/Design/` に提供リポジトリの `Design/` 一式をディレクトリ構造を保って配置している。公開・複製の条件を確認し、不明な場合は原本をGit管理対象外にする。実装用に指定されたアイコンは `src/assets/icon/` に配置済みである。

```text
docs/reference/
├── README.md
└── Design/             # 配置済みの提供DesignSpec・参照画像
    ├── DesignSpec/
    │   └── index.html
    └── img/
```

隣接する提供リポジトリを直接参照する場合は `../recruit-frontend/Design/` を起点にする。Codexの読み取り権限と実際のパスを確認する。必要ならブラウザ表示のスクリーンショットをチャットに添付して補助資料とする。

## 参照ルール

- HTML・CSS・画像を直接確認し、可能ならブラウザで表示する。原本は変更しない。
- 全フォントにNoto Sans JPを使用し、画像には提供リソースを使用する。独自デザインやUIライブラリの既定スタイルを優先しない。
- 原本から読み取れる事実と、未定義状態への補完案を区別する。UXとの矛盾は報告する。
- 実装用の指定画像リソースは `src/assets/icon/` に配置済みである。
- UI実装時は、指定された画像リソースを優先して使用する。
- 配置済みの画像リソースの加工・上書き・削除・リネーム・移動を行わない。
- 指定画像で表現可能な要素を、UIライブラリのアイコンや独自に作成した画像に置き換えない。
- 指定画像では対応できない場合は、提供デザインとの一貫性を考慮し、必要に応じて追加素材を使用する。追加した素材については報告する。
