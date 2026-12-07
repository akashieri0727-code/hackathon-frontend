import { useEffect, useState, type FormEvent } from 'react'
import { createUser, fetchUsers, type User } from './api'
import './App.css'

function App() {
  const [users, setUsers] = useState<User[] | null>(null)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [sending, setSending] = useState(false)

  const load = () =>
    fetchUsers()
      .then(setUsers)
      .catch((e: Error) => setError(e.message))

  useEffect(() => {
    load()
  }, [])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSending(true)
    setError('')
    try {
      await createUser(name, Number(age))
      setName('')
      setAge('')
      await load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSending(false)
    }
  }

  return (
    <main className="container">
      <h1>ユーザー一覧</h1>

      <form className="form" onSubmit={handleSubmit}>
        <label>
          名前
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={50} />
        </label>
        <label>
          年齢
          <input type="number" value={age} onChange={(e) => setAge(e.target.value)} required min={0} max={150} />
        </label>
        <button type="submit" disabled={sending}>
          {sending ? '登録中…' : '登録'}
        </button>
      </form>

      {error && <p role="alert" className="error">{error}</p>}

      {users === null && !error && <p>読み込み中…</p>}
      {users?.length === 0 && <p>まだユーザーがいません</p>}
      {users && users.length > 0 && (
        <ul className="list">
          {users.map((u) => (
            <li key={u.id}>
              {u.name}（{u.age}歳）
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

export default App
