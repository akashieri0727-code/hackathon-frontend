# hackathon-frontend

Vite + React + TypeScript のフロントエンド。Vercel にデプロイする。

## ローカルで動かす

```bash
npm install
cp .env.example .env   # VITE_API_URL にバックエンドのURLを書く
npm run dev            # http://localhost:5173
```

バックエンド（hackathon-backend）を `docker compose up` で先に起動しておく。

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
2. 環境変数 `VITE_API_URL` に Cloud Run の URL を設定する
3. バックエンド側の `ALLOWED_ORIGINS` に Vercel の公開 URL を追加する
