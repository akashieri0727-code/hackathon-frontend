import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { api, yen } from '../api'
import { ErrorMessage, Loading } from '../components/Status'
import { useAsync } from '../hooks'

export function BundleNewPage() {
  const navigate = useNavigate()
  const myItems = useAsync(() => api.myItems(), [])
  const [selected, setSelected] = useState<number[]>([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const onSale = myItems.data?.filter((i) => i.status === 'on_sale') ?? []
  const total = onSale.filter((i) => selected.includes(i.id)).reduce((sum, i) => sum + i.price, 0)

  const toggle = (id: number) =>
    setSelected(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      const bundle = await api.createBundle({ title, description, price: Number(price), item_ids: selected })
      navigate(`/bundles/${bundle.id}`)
    } catch (err) {
      setError((err as Error).message)
      setSending(false)
    }
  }

  if (myItems.loading) return <Loading />

  return (
    <div className="narrow stack">
      <h1>セットで出品する</h1>
      <p className="muted">出品中の物から2つ以上選んで、まとめて引き継げます。</p>
      <ErrorMessage message={myItems.error} />
      <form className="panel stack" onSubmit={submit}>
        <fieldset className="stack">
          <legend>まとめる物</legend>
          {onSale.length < 2 && <p className="muted">出品中の物が2つ以上あると、セットを作れます。</p>}
          {onSale.map((item) => (
            <label key={item.id} className="check">
              <input type="checkbox" checked={selected.includes(item.id)} onChange={() => toggle(item.id)} />
              {item.title}（{yen(item.price)}）
            </label>
          ))}
        </fieldset>
        <label>
          セットの名前
          <input required maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>
          説明
          <textarea rows={3} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <label>
          セットの価格（円）　単品の合計 {yen(total)}
          <input type="number" required min={0} max={1000000} value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <ErrorMessage message={error} />
        <button disabled={sending || selected.length < 2}>セットを出品する</button>
      </form>
    </div>
  )
}
