// バックエンドのURL。Vercel では環境変数 VITE_API_URL に Cloud Run のURLを設定する
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

export type University = { id: number; name: string; email_domain: string }
export type Faculty = { id: number; name: string }
export type Spot = { id: number; campus: string; name: string; description: string }

export type Profile = {
  id: number
  email: string
  display_name: string
  university_id: number
  faculty_id: number | null
  grade: number | null
}

export type Item = {
  id: number
  seller_id: number
  target_faculty_id: number | null
  title: string
  description: string
  category: string
  item_condition: Condition
  price: number
  predicted_price: number | null
  image_url: string | null
  status: 'on_sale' | 'sold'
  created_at: string
}

export type ItemDetail = Item & {
  seller: { id: number; display_name: string; faculty_id: number | null; grade: number | null }
  history: { item_id: number; seller_faculty_id: number | null; seller_grade: number | null; created_at: string }[]
  /** 教師なし学習で分けたグループ（例: 「電気ケトル・電子レンジ・炊飯器」） */
  group_name: string | null
}

export type PriceEstimate = { predicted_price: number; group_name: string | null }
export type Recommendation = { item: Item; reason: string }
type ItemDraft = { title: string; category: string; item_condition: Condition }

export type Bundle = {
  id: number
  seller_id: number
  target_faculty_id: number | null
  title: string
  description: string
  price: number
  status: 'on_sale' | 'sold'
  created_at: string
}
export type BundleDetail = Bundle & { items: Item[]; items_total: number }

export type Order = {
  id: number
  buyer_id: number
  seller_id: number
  item_id: number | null
  bundle_id: number | null
  price: number
  spot_id: number
  handover_at: string
  status: 'reserved' | 'completed' | 'cancelled'
  completed_at: string | null
  created_at: string
}

export type CampusMap = {
  spots: (Spot & { completed: boolean; first_completed_at: string | null })[]
  completed_count: number
  total_count: number
  completion_rate: number
}

export const CONDITIONS = {
  new: '新品・未使用',
  like_new: '未使用に近い',
  good: '目立った傷や汚れなし',
  fair: 'やや傷や汚れあり',
  poor: '傷や汚れあり',
} as const
export type Condition = keyof typeof CONDITIONS

export const CATEGORIES = ['教科書・参考書', '家電', '家具', '生活用品', '文房具', '衣類', 'その他']

/** エラーの理由（サーバーが返した日本語のメッセージ）を画面に出せるようにする */
export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// ログイン中なら IDトークンを返す関数。auth.tsx が差し替える
let getToken: () => Promise<string | null> = async () => null
export function setTokenGetter(getter: () => Promise<string | null>) {
  getToken = getter
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getToken()
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init?.headers,
      },
    })
  } catch {
    throw new ApiError(0, 'サーバーに接続できませんでした')
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    const detail = typeof body?.detail === 'string' ? body.detail : `サーバーでエラーが起きました（${res.status}）`
    throw new ApiError(res.status, detail)
  }
  return res.json() as Promise<T>
}

const post = <T,>(path: string, body: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body) })
const patch = <T,>(path: string, body: unknown) => request<T>(path, { method: 'PATCH', body: JSON.stringify(body) })

export const api = {
  universities: () => request<University[]>('/universities'),
  faculties: (universityId: number) => request<Faculty[]>(`/universities/${universityId}/faculties`),
  spots: (universityId: number) => request<Spot[]>(`/universities/${universityId}/spots`),

  me: () => request<Profile>('/users/me'),
  createProfile: (body: { display_name: string; university_id: number; faculty_id: number | null; grade: number | null }) =>
    post<Profile>('/users/me', body),
  myItems: () => request<Item[]>('/users/me/items'),
  myOrders: () => request<Order[]>('/users/me/orders'),
  campusMap: () => request<CampusMap>('/users/me/campus-map'),

  items: (params: { faculty_id?: number; category?: string; q?: string }) => {
    const query = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) if (value) query.set(key, String(value))
    return request<Item[]>(`/items?${query}`)
  },
  item: (id: number) => request<ItemDetail>(`/items/${id}`),
  createItem: (body: {
    title: string
    description: string
    category: string
    item_condition: Condition
    price: number
    target_faculty_id: number | null
  }) => post<Item>('/items', body),

  bundles: () => request<Bundle[]>('/bundles'),
  bundle: (id: number) => request<BundleDetail>(`/bundles/${id}`),
  createBundle: (body: { title: string; description: string; price: number; item_ids: number[] }) =>
    post<BundleDetail>('/bundles', body),

  createOrder: (body: { item_id?: number; bundle_id?: number; spot_id: number; handover_at: string }) =>
    post<Order>('/orders', body),
  updateOrder: (id: number, status: 'completed' | 'cancelled') => patch<Order>(`/orders/${id}`, { status }),

  // 機械学習（価格の目安・似ている商品・おすすめ）と Gemini（説明文の下書き）
  estimatePrice: (body: ItemDraft) => post<PriceEstimate>('/ai/price-estimate', body),
  draftDescription: (body: ItemDraft & { target_faculty_id: number | null }) =>
    post<{ description: string }>('/ai/description', body),
  similarItems: (id: number) => request<Item[]>(`/ai/items/${id}/similar`),
  recommendations: () => request<Recommendation[]>('/ai/recommendations'),
}

export const yen = (price: number) => `¥${price.toLocaleString('ja-JP')}`
