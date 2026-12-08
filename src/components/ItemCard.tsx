import { Link } from 'react-router'
import { CONDITIONS, yen, type Item } from '../api'
import { useSession } from '../session'

export function ItemCard({ item }: { item: Item }) {
  const { facultyName } = useSession()
  return (
    <Link to={`/items/${item.id}`} className="card">
      <div className="card-image" aria-hidden="true">
        {item.image_url ? <img src={item.image_url} alt="" /> : item.category.slice(0, 2)}
      </div>
      <div className="card-body">
        <strong>{item.title}</strong>
        <span className="price">{yen(item.price)}</span>
        <span className="muted small">
          {facultyName(item.target_faculty_id)}・{CONDITIONS[item.item_condition]}
        </span>
        {item.status === 'sold' && <span className="badge">売り切れ</span>}
      </div>
    </Link>
  )
}
