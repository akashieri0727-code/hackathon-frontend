import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { AppRoutes } from './App'
import { AuthProvider } from './auth'

// Firebase の設定が無いので、仮ログイン（localStorage のメールアドレス）で動く

const profile = { id: 1, email: 'kohai@g.ecc.u-tokyo.ac.jp', display_name: 'kohai', university_id: 1, faculty_id: null, grade: 1 }
const faculties = [{ id: 4, name: '工学部' }]
const spots = [
  { id: 1, campus: '駒場', name: '正門', description: '駅を出てすぐ' },
  { id: 2, campus: '本郷', name: '赤門', description: '本郷三丁目から近い' },
]
const item = {
  id: 10,
  seller_id: 2,
  target_faculty_id: 4,
  title: '製図用具',
  description: '',
  category: '文房具',
  item_condition: 'good',
  price: 800,
  predicted_price: null,
  image_url: null,
  status: 'on_sale',
  created_at: '2026-12-01T00:00:00',
}

/** パスごとに返す値を決めた偽のサーバー */
function mockServer(routes: Record<string, unknown>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(String(input))
    const key = `${init?.method ?? 'GET'} ${url.pathname}`
    if (!(key in routes)) throw new Error(`想定していないリクエスト: ${key}`)
    const body = routes[key]
    const status = body instanceof Response ? body.status : 200
    return { ok: status < 400, status, json: async () => (body instanceof Response ? body.json() : body) } as Response
  })
}

const forbidden = () => new Response(JSON.stringify({ detail: 'プロフィールを登録してください' }), { status: 403 })

function renderAt(path: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthProvider>,
  )
}

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

test('ログインしていなければログイン画面を出す', async () => {
  renderAt('/')
  expect(await screen.findByRole('heading', { name: 'ログイン' })).toBeInTheDocument()
})

test('プロフィールが無ければ登録画面を出す', async () => {
  localStorage.setItem('dev-login-email', 'kohai@g.ecc.u-tokyo.ac.jp')
  mockServer({ 'GET /users/me': forbidden(), 'GET /universities': [{ id: 1, name: '東京大学', email_domain: 'u-tokyo.ac.jp' }] })
  renderAt('/')
  expect(await screen.findByRole('heading', { name: 'プロフィール登録' })).toBeInTheDocument()
  expect(screen.getByRole('option', { name: '東京大学' })).toBeInTheDocument()
})

test('ホームに自分の大学の出品を並べ、偽トークンを付けて問い合わせる', async () => {
  localStorage.setItem('dev-login-email', 'kohai@g.ecc.u-tokyo.ac.jp')
  const fetch = mockServer({
    'GET /users/me': profile,
    'GET /universities/1/faculties': faculties,
    'GET /universities/1/spots': spots,
    'GET /items': [item],
    'GET /bundles': [],
  })
  renderAt('/')
  expect(await screen.findByText('製図用具')).toBeInTheDocument()
  expect(screen.getByText('¥800')).toBeInTheDocument()
  expect(screen.getByText(/工学部・目立った傷や汚れなし/)).toBeInTheDocument()
  const headers = fetch.mock.calls[0][1]?.headers as Record<string, string>
  expect(headers.Authorization).toBe('Bearer dev:kohai:kohai@g.ecc.u-tokyo.ac.jp')
})

test('購入すると、選んだスポットと日時を送ってマイページへ移る', async () => {
  localStorage.setItem('dev-login-email', 'kohai@g.ecc.u-tokyo.ac.jp')
  const fetch = mockServer({
    'GET /users/me': profile,
    'GET /universities/1/faculties': faculties,
    'GET /universities/1/spots': spots,
    'GET /items/10': { ...item, seller: { id: 2, display_name: 'senpai', faculty_id: 4, grade: 4 }, history: [] },
    'POST /orders': { id: 1 },
    'GET /users/me/orders': [],
    'GET /users/me/items': [],
  })
  renderAt('/items/10')
  await userEvent.selectOptions(await screen.findByLabelText('受け渡しスポット'), '赤門')
  await userEvent.click(screen.getByRole('button', { name: '¥800で購入する' }))

  expect(await screen.findByText(/購入しました/)).toBeInTheDocument()
  const order = fetch.mock.calls.find(([, init]) => init?.method === 'POST')!
  expect(JSON.parse(order[1]!.body as string)).toMatchObject({ item_id: 10, spot_id: 2 })
})

test('キャンパス図鑑は、受け渡しをした場所だけ名前が見える', async () => {
  localStorage.setItem('dev-login-email', 'kohai@g.ecc.u-tokyo.ac.jp')
  mockServer({
    'GET /users/me': profile,
    'GET /universities/1/faculties': faculties,
    'GET /universities/1/spots': spots,
    'GET /users/me/campus-map': {
      spots: [
        { ...spots[0], completed: true, first_completed_at: '2026-12-05T03:00:00' },
        { ...spots[1], completed: false, first_completed_at: null },
      ],
      completed_count: 1,
      total_count: 2,
      completion_rate: 0.5,
    },
  })
  renderAt('/campus-map')
  expect(await screen.findByText('1 / 2 か所（50%）')).toBeInTheDocument()
  expect(screen.getByText('正門')).toBeInTheDocument()
  expect(screen.queryByText('赤門')).not.toBeInTheDocument()
  expect(screen.getByText('？？？')).toBeInTheDocument()
})
