# hackathon-frontend

Vite + React + TypeScript のフロントエンド。Vercel にデプロイする。

## ローカルで動かす

```bash
npm install
cp .env.example .env   # VITE_API_URL にバックエンドのURLを書く
npm run dev            # http://localhost:5173
```

バックエンド（hackathon-backend）を `docker compose up` で先に起動しておく。

`.env` の Firebase の値が空のときは、パスワード無しの仮ログインになる（バックエンドの `AUTH_DEV_MODE=1` と組み合わせて使う）。
`taro@g.ecc.u-tokyo.ac.jp` のような大学メールの形なら、どれでもログインできる。

## 画面

| パス | 画面 |
|---|---|
| `/login` | ログイン・新規登録（初回はプロフィール登録へ） |
| `/` | 自分の大学の出品とセット（学部・カテゴリ・キーワードで絞り込み） |
| `/items/:id` | 商品詳細・引き継ぎの歴史・購入（受け渡しスポットと日時を選ぶ） |
| `/bundles/:id`, `/bundles/new` | セットの詳細・作成 |
| `/sell` | 出品 |
| `/campus-map` | キャンパス図鑑（受け渡しをした場所が埋まる） |
| `/me` | マイページ（取引の受け取り完了・取り消し、自分の出品） |

## テスト・ビルド

```bash
npm test        # Vitest + Testing Library
npm run lint
npm run build
```

GitHub に push すると、GitHub Actions（`.github/workflows/ci.yml`）でも同じことが走る。

## デザイントークン

色・文字サイズ・余白・角丸は `src/index.css` の CSS 変数として定義し、それ以外の値は使わない。

## Vercel へのデプロイ

1. Vercel にこのリポジトリを連携する（Framework Preset は Vite が自動で選ばれる）
2. 環境変数 `VITE_API_URL` に Cloud Run の URL、`VITE_FIREBASE_*` に Firebase の設定を入れる
3. バックエンド側の `ALLOWED_ORIGINS` に Vercel の公開 URL を追加する

`vercel.json` で、どのパスでも `index.html` を返すようにしている（画面の切り替えはブラウザ側で行うため）。
