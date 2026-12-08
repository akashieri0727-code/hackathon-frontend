import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { api, yen } from '../api'
import { useSession } from '../session'
import { ErrorMessage } from './Status'

/** 明日の12:00（datetime-local の初期値） */
function tomorrowNoon(): string {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(12, 0, 0, 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T12:00`
}

type Props = { target: { item_id: number } | { bundle_id: number }; price: number }

export function PurchaseForm({ target, price }: Props) {
  const { spots } = useSession()
  const navigate = useNavigate()
  const [spotId, setSpotId] = useState('')
  const [handoverAt, setHandoverAt] = useState(tomorrowNoon)
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const campuses = [...new Set(spots.map((s) => s.campus))]

  async function submit(e: FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      await api.createOrder({ ...target, spot_id: Number(spotId), handover_at: new Date(handoverAt).toISOString() })
      navigate('/me', { state: { message: '購入しました。受け渡しの日時に、選んだ場所で会いましょう。' } })
    } catch (err) {
      setError((err as Error).message)
      setSending(false)
    }
  }

  return (
    <form className="panel stack" onSubmit={submit}>
      <h2>受け渡しを決めて購入する</h2>
      <p className="muted small">支払いはアプリでは行いません。受け渡しのときに直接やりとりしてください。</p>
      <label>
        受け渡しスポット
        <select required value={spotId} onChange={(e) => setSpotId(e.target.value)}>
          <option value="">選んでください</option>
          {campuses.map((campus) => (
            <optgroup key={campus} label={`${campus}キャンパス`}>
              {spots
                .filter((s) => s.campus === campus)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      <label>
        受け渡し日時
        <input type="datetime-local" required value={handoverAt} onChange={(e) => setHandoverAt(e.target.value)} />
      </label>
      <ErrorMessage message={error} />
      <button disabled={sending}>{yen(price)}で購入する</button>
    </form>
  )
}
