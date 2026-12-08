import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { ErrorMessage } from '../components/Status'
import { useAuth } from '../auth'

export function LoginPage() {
  const auth = useAuth()
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  if (auth.email) return <Navigate to="/" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      await (mode === 'signIn' ? auth.signIn(email, password) : auth.signUp(email, password))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="narrow stack">
      <h1>{mode === 'signIn' ? 'ログイン' : '新規登録'}</h1>
      {auth.devMode && (
        <p className="notice">開発用の仮ログインです。大学のメールアドレスの形（例: taro@g.ecc.u-tokyo.ac.jp）なら何でも入れます。</p>
      )}
      <form className="panel stack" onSubmit={submit}>
        <label>
          大学のメールアドレス
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {!auth.devMode && (
          <label>
            パスワード
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        )}
        <ErrorMessage message={error} />
        <button disabled={sending}>{mode === 'signIn' ? 'ログイン' : '登録して確認メールを送る'}</button>
      </form>
      <button className="link" onClick={() => setMode(mode === 'signIn' ? 'signUp' : 'signIn')}>
        {mode === 'signIn' ? 'はじめての人は新規登録' : 'アカウントがある人はログイン'}
      </button>
    </div>
  )
}
