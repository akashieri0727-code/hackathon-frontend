import { api } from '../api'
import { ErrorMessage, Loading } from '../components/Status'
import { useAsync } from '../hooks'

/** キャンパス図鑑: 受け渡しを完了したスポットが埋まっていく */
export function CampusMapPage() {
  const { data, error, loading } = useAsync(() => api.campusMap(), [])

  if (loading) return <Loading />
  if (!data) return <ErrorMessage message={error} />

  const percent = Math.round(data.completion_rate * 100)
  const campuses = [...new Set(data.spots.map((s) => s.campus))]

  return (
    <div className="stack">
      <h1>キャンパス図鑑</h1>
      <p className="muted">受け渡しをした場所が記録されます。引き継ぎをするほど、キャンパスに詳しくなります。</p>
      <div className="panel stack">
        <span>
          {data.completed_count} / {data.total_count} か所（{percent}%）
        </span>
        <progress max={data.total_count} value={data.completed_count} aria-label="制覇率" />
      </div>
      {campuses.map((campus) => (
        <section key={campus} className="stack">
          <h2>{campus}キャンパス</h2>
          <ul className="spot-grid plain">
            {data.spots
              .filter((s) => s.campus === campus)
              .map((s) => (
                <li key={s.id} className={s.completed ? 'spot done' : 'spot'}>
                  <strong>{s.completed ? s.name : '？？？'}</strong>
                  <span className="small">
                    {s.completed
                      ? `${new Date(s.first_completed_at!).toLocaleDateString('ja-JP')} に記録`
                      : s.description}
                  </span>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
