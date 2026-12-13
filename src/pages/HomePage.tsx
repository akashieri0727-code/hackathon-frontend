import { useState } from 'react'
import { Link } from 'react-router'
import { api, CATEGORIES, yen } from '../api'
import { ItemCard } from '../components/ItemCard'
import { ErrorMessage, Loading } from '../components/Status'
import { useAsync } from '../hooks'
import { useSession } from '../session'

export function HomePage() {
  const { profile, faculties, facultyName } = useSession()
  const [facultyId, setFacultyId] = useState(profile.faculty_id ? String(profile.faculty_id) : '')
  const [category, setCategory] = useState('')
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')

  const items = useAsync(
    () => api.items({ faculty_id: facultyId ? Number(facultyId) : undefined, category, q: query }),
    [facultyId, category, query],
  )
  const bundles = useAsync(() => api.bundles(), [])
  const recommendations = useAsync(() => api.recommendations(), [])

  return (
    <div className="stack">
      {recommendations.data && recommendations.data.length > 0 && (
        <section className="stack">
          <h2>あなたへのおすすめ</h2>
          <div className="grid">
            {recommendations.data.map((r) => (
              <div key={r.item.id} className="stack recommendation">
                <ItemCard item={r.item} />
                <span className="muted small">{r.reason}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {bundles.data && bundles.data.length > 0 && (
        <section className="stack">
          <h2>セット</h2>
          <div className="row-scroll">
            {bundles.data.map((b) => (
              <Link key={b.id} to={`/bundles/${b.id}`} className="panel bundle-card">
                <strong>{b.title}</strong>
                <span className="price">{yen(b.price)}</span>
                <span className="muted small">{facultyName(b.target_faculty_id)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="stack">
        <h2>出品されている物</h2>
        <form
          className="filters"
          onSubmit={(e) => {
            e.preventDefault()
            setQuery(q)
          }}
        >
          <label>
            学部
            <select value={facultyId} onChange={(e) => setFacultyId(e.target.value)}>
              <option value="">すべて</option>
              {faculties.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            カテゴリ
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">すべて</option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            キーワード
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <button>検索</button>
        </form>
        <ErrorMessage message={items.error} />
        {items.loading ? (
          <Loading />
        ) : items.data?.length === 0 ? (
          <p className="muted">条件に合う出品はまだありません。</p>
        ) : (
          <div className="grid">
            {items.data?.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
