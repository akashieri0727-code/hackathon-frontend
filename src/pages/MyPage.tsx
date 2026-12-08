import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { api, yen, type Order } from '../api'
import { ItemCard } from '../components/ItemCard'
import { ErrorMessage, Loading } from '../components/Status'
import { useAsync } from '../hooks'
import { useSession } from '../session'

const STATUS_LABEL: Record<Order['status'], string> = {
  reserved: '受け渡し待ち',
  completed: '受け渡し完了',
  cancelled: '取り消し',
}

function OrderRow({ order, onChange }: { order: Order; onChange: () => void }) {
  const { profile, spotName } = useSession()
  const [error, setError] = useState<string | null>(null)
  const isBuyer = order.buyer_id === profile.id
  const target = order.item_id ? `/items/${order.item_id}` : `/bundles/${order.bundle_id}`

  async function update(status: 'completed' | 'cancelled') {
    if (status === 'cancelled' && !confirm('この取引を取り消しますか？')) return
    try {
      await api.updateOrder(order.id, status)
      onChange()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <li className="panel stack">
      <div className="row">
        <Link to={target}>{order.item_id ? '商品' : 'セット'}を見る</Link>
        <span className="badge">{STATUS_LABEL[order.status]}</span>
      </div>
      <span>
        {isBuyer ? '購入' : '売れました'}・{yen(order.price)}
      </span>
      <span className="muted small">
        {new Date(order.handover_at).toLocaleString('ja-JP', { dateStyle: 'medium', timeStyle: 'short' })}・
        {spotName(order.spot_id)}
      </span>
      {order.status === 'reserved' && (
        <div className="row">
          {isBuyer && <button onClick={() => update('completed')}>受け取りました</button>}
          <button className="secondary" onClick={() => update('cancelled')}>
            取り消す
          </button>
        </div>
      )}
      <ErrorMessage message={error} />
    </li>
  )
}

export function MyPage() {
  const message = (useLocation().state as { message?: string } | null)?.message
  const orders = useAsync(() => api.myOrders(), [])
  const items = useAsync(() => api.myItems(), [])

  return (
    <div className="stack">
      {message && <p className="notice">{message}</p>}
      <section className="stack">
        <h2>取引</h2>
        <ErrorMessage message={orders.error} />
        {orders.loading ? (
          <Loading />
        ) : orders.data?.length === 0 ? (
          <p className="muted">まだ取引はありません。</p>
        ) : (
          <ul className="plain stack">
            {orders.data?.map((o) => (
              <OrderRow key={o.id} order={o} onChange={orders.reload} />
            ))}
          </ul>
        )}
      </section>
      <section className="stack">
        <div className="row">
          <h2>自分の出品</h2>
          <Link to="/bundles/new">セットを作る</Link>
        </div>
        <ErrorMessage message={items.error} />
        {items.loading ? (
          <Loading />
        ) : items.data?.length === 0 ? (
          <p className="muted">
            まだ出品していません。<Link to="/sell">出品する</Link>
          </p>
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
