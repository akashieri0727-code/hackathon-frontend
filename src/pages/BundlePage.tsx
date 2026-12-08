import { useParams } from 'react-router'
import { api, yen } from '../api'
import { ItemCard } from '../components/ItemCard'
import { PurchaseForm } from '../components/PurchaseForm'
import { ErrorMessage, Loading } from '../components/Status'
import { useAsync } from '../hooks'
import { useSession } from '../session'

export function BundlePage() {
  const id = Number(useParams().id)
  const { profile, facultyName } = useSession()
  const { data: bundle, error, loading } = useAsync(() => api.bundle(id), [id])

  if (loading) return <Loading />
  if (!bundle) return <ErrorMessage message={error} />

  const saving = bundle.items_total - bundle.price

  return (
    <div className="stack">
      <h1>{bundle.title}</h1>
      <p className="price large">{yen(bundle.price)}</p>
      <p className="muted small">
        単品の合計 {yen(bundle.items_total)}
        {saving > 0 && `（${yen(saving)}お得）`}・{facultyName(bundle.target_faculty_id)}
      </p>
      {bundle.description && <p className="description">{bundle.description}</p>}
      <h2>セットの中身（{bundle.items.length}点）</h2>
      <div className="grid">
        {bundle.items.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </div>
      {bundle.status === 'sold' ? (
        <p className="badge">売り切れ</p>
      ) : bundle.seller_id === profile.id ? (
        <p className="muted">あなたのセットです。</p>
      ) : (
        <PurchaseForm target={{ bundle_id: bundle.id }} price={bundle.price} />
      )}
    </div>
  )
}
