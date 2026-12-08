import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { api, CATEGORIES, CONDITIONS, type Condition } from '../api'
import { ErrorMessage } from '../components/Status'
import { useSession } from '../session'

export function SellPage() {
  const { faculties } = useSession()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: CATEGORIES[0],
    item_condition: 'good' as Condition,
    price: '',
    target_faculty_id: '',
  })
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value })

  async function submit(e: FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      const item = await api.createItem({
        ...form,
        price: Number(form.price),
        target_faculty_id: form.target_faculty_id ? Number(form.target_faculty_id) : null,
      })
      navigate(`/items/${item.id}`)
    } catch (err) {
      setError((err as Error).message)
      setSending(false)
    }
  }

  return (
    <div className="narrow stack">
      <h1>出品する</h1>
      <form className="panel stack" onSubmit={submit}>
        <label>
          商品名
          <input required maxLength={100} value={form.title} onChange={set('title')} />
        </label>
        <label>
          説明
          <textarea rows={4} maxLength={2000} value={form.description} onChange={set('description')} />
        </label>
        <label>
          カテゴリ
          <select value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          状態
          <select value={form.item_condition} onChange={set('item_condition')}>
            {Object.entries(CONDITIONS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          どの学部の後輩に向けた物か
          <select value={form.target_faculty_id} onChange={set('target_faculty_id')}>
            <option value="">全学部向け</option>
            {faculties.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          価格（円）
          <input type="number" required min={0} max={1000000} value={form.price} onChange={set('price')} />
        </label>
        <ErrorMessage message={error} />
        <button disabled={sending}>出品する</button>
      </form>
    </div>
  )
}
