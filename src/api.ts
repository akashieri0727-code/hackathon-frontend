// バックエンドのURL。Vercel では環境変数 VITE_API_URL に Cloud Run のURLを設定する
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

export type User = { id: number; name: string; age: number }

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    })
  } catch {
    throw new Error('サーバーに接続できませんでした')
  }
  if (!res.ok) throw new Error(`サーバーでエラーが起きました（${res.status}）`)
  return res.json() as Promise<T>
}

export const fetchUsers = () => request<User[]>('/users')

export const createUser = (name: string, age: number) =>
  request<User>('/users', { method: 'POST', body: JSON.stringify({ name, age }) })
