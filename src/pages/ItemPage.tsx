import { useParams } from 'react-router'
import { api, CONDITIONS, yen } from '../api'
import { ItemCard } from '../components/ItemCard'
import { PurchaseForm } from '../components/PurchaseForm'
import { ErrorMessage, Loading } from '../components/Status'
import { useAsync } from '../hooks'
import { useSession } from '../session'

const gradeLabel = (grade: number | null) => (grade ? `${grade}年` : '')

export function ItemPage() {
  const id = Number(useParams().id)
  const { profile, facultyName } = useSession()
  const { data: item, error, loading } = useAsync(() => api.item(id), [id])
  const similar = useAsync(() => api.similarItems(id), [id])

  if (loading) return <Loading />
  if (!item) return <ErrorMessage message={error} />

  return (
    <div className="detail">
      <div className="detail-image" aria-hidden="true">
        {item.image_url ? <img src={item.image_url} alt="" /> : item.category}
      </div>
      <div className="stack">
        <h1>{item.title}</h1>
        <p className="price large">{yen(item.price)}</p>
        {item.predicted_price != null && (
          <p className="muted small">AIによる価格の目安: {yen(item.predicted_price)}</p>
        )}
        <dl className="facts">
          <dt>対象</dt>
          <dd>{facultyName(item.target_faculty_id)}</dd>
          <dt>状態</dt>
          <dd>{CONDITIONS[item.item_condition]}</dd>
          <dt>カテゴリ</dt>
          <dd>{item.category}</dd>
          <dt>出品者</dt>
          <dd>
            {item.seller.display_name}（{facultyName(item.seller.faculty_id)} {gradeLabel(item.seller.grade)}）
          </dd>
        </dl>
        {item.description && <p className="description">{item.description}</p>}

        {item.history.length > 0 && (
          <section className="panel stack">
            <h2>引き継ぎの歴史</h2>
            <ol className="history">
              {[...item.history].reverse().map((h) => (
                <li key={h.item_id}>
                  {new Date(h.created_at).getFullYear()}年: {facultyName(h.seller_faculty_id)} {gradeLabel(h.seller_grade)}
                  の先輩
                </li>
              ))}
              <li>いま: {item.seller.display_name}さん</li>
            </ol>
          </section>
        )}

        {item.status === 'sold' ? (
          <p className="badge">売り切れ</p>
        ) : item.seller_id === profile.id ? (
          <p className="muted">あなたの出品です。</p>
        ) : (
          <PurchaseForm target={{ item_id: item.id }} price={item.price} />
        )}
      </div>
      {similar.data && similar.data.length > 0 && (
        <section className="stack detail-wide">
          <h2>似ている商品</h2>
          {item.group_name && <p className="muted small">AIが分けたグループ: {item.group_name} など</p>}
          <div className="grid">
            {similar.data.map((s) => (
              <ItemCard key={s.id} item={s} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
