import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { api, CATEGORIES, CONDITIONS, yen, type Condition, type PriceEstimate } from '../api'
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
  const [estimate, setEstimate] = useState<PriceEstimate | null>(null)
  const [aiBusy, setAiBusy] = useState<'price' | 'description' | null>(null)
  const [aiError, setAiError] = useState<string | null>(null)

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm({ ...form, [key]: e.target.value })
    // 商品名・カテゴリ・状態が変わったら、出していた目安は古くなる
    if (key === 'title' || key === 'category' || key === 'item_condition') setEstimate(null)
  }
  const draft = { title: form.title, category: form.category, item_condition: form.item_condition }
  const targetFacultyId = form.target_faculty_id ? Number(form.target_faculty_id) : null

  async function runAi(kind: 'price' | 'description') {
    if (!form.title.trim()) {
      setAiError('先に商品名を入れてください')
      return
    }
    setAiBusy(kind)
    setAiError(null)
    try {
      if (kind === 'price') {
        setEstimate(await api.estimatePrice(draft))
      } else {
        const { description } = await api.draftDescription({ ...draft, target_faculty_id: targetFacultyId })
        setForm((f) => ({ ...f, description }))
      }
    } catch (err) {
      setAiError((err as Error).message)
    } finally {
      setAiBusy(null)
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      const item = await api.createItem({ ...form, price: Number(form.price), target_faculty_id: targetFacultyId })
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
          説明
          <textarea rows={6} maxLength={2000} value={form.description} onChange={set('description')} />
        </label>
        <button type="button" className="secondary" disabled={aiBusy !== null} onClick={() => runAi('description')}>
          {aiBusy === 'description' ? 'Geminiが下書き中…' : 'Geminiで説明文を下書きする'}
        </button>
        <label>
          価格（円）
          <input type="number" required min={0} max={1000000} value={form.price} onChange={set('price')} />
        </label>
        <button type="button" className="secondary" disabled={aiBusy !== null} onClick={() => runAi('price')}>
          {aiBusy === 'price' ? '計算中…' : 'AIで価格の目安を出す'}
        </button>
        {estimate && (
          <div className="notice stack">
            <span>
              価格の目安: <strong>{yen(estimate.predicted_price)}</strong>
            </span>
            {estimate.group_name && <span className="muted small">似ている物: {estimate.group_name} など</span>}
            <button type="button" className="secondary" onClick={() => setForm({ ...form, price: String(estimate.predicted_price) })}>
              この価格にする
            </button>
          </div>
        )}
        <ErrorMessage message={aiError} />
        <ErrorMessage message={error} />
        <button disabled={sending}>出品する</button>
      </form>
    </div>
  )
}
