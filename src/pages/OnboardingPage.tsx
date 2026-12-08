import { useState, type FormEvent } from 'react'
import { api, type Faculty } from '../api'
import { refreshEmailVerified, useAuth } from '../auth'
import { ErrorMessage, Loading } from '../components/Status'
import { useAsync } from '../hooks'

/** ログインした直後、まだプロフィールが無い人に大学・学部・学年を登録してもらう */
export function OnboardingPage({ onDone }: { onDone: () => void }) {
  const auth = useAuth()
  const universities = useAsync(() => api.universities(), [])
  const [universityId, setUniversityId] = useState('')
  const [faculties, setFaculties] = useState<Faculty[]>([])
  const [facultyId, setFacultyId] = useState('')
  const [grade, setGrade] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  async function chooseUniversity(id: string) {
    setUniversityId(id)
    setFacultyId('')
    setFaculties(id ? await api.faculties(Number(id)) : [])
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      if (!(await refreshEmailVerified())) {
        throw new Error('届いた確認メールのリンクを押してから、もう一度お試しください')
      }
      await api.createProfile({
        display_name: displayName,
        university_id: Number(universityId),
        faculty_id: facultyId ? Number(facultyId) : null,
        grade: grade ? Number(grade) : null,
      })
      onDone()
    } catch (err) {
      setError((err as Error).message)
      setSending(false)
    }
  }

  if (universities.loading) return <Loading />

  return (
    <div className="narrow stack">
      <h1>プロフィール登録</h1>
      <p className="muted">{auth.email} でログインしています。</p>
      <ErrorMessage message={universities.error} />
      <form className="panel stack" onSubmit={submit}>
        <label>
          表示名
          <input required maxLength={50} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </label>
        <label>
          大学
          <select required value={universityId} onChange={(e) => chooseUniversity(e.target.value)}>
            <option value="">選んでください</option>
            {universities.data?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          学部
          <select value={facultyId} onChange={(e) => setFacultyId(e.target.value)} disabled={!faculties.length}>
            <option value="">未定・答えない</option>
            {faculties.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          学年
          <select value={grade} onChange={(e) => setGrade(e.target.value)}>
            <option value="">答えない</option>
            {[1, 2, 3, 4, 5, 6].map((g) => (
              <option key={g} value={g}>
                {g}年
              </option>
            ))}
          </select>
        </label>
        <ErrorMessage message={error} />
        <button disabled={sending}>登録する</button>
      </form>
      <button className="link" onClick={auth.signOut}>
        ログアウト
      </button>
    </div>
  )
}
