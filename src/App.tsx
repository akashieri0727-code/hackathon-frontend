import { useCallback, useMemo } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes } from 'react-router'
import { api, ApiError } from './api'
import { AuthProvider, useAuth } from './auth'
import { ErrorMessage, Loading } from './components/Status'
import { useAsync } from './hooks'
import { BundleNewPage } from './pages/BundleNewPage'
import { BundlePage } from './pages/BundlePage'
import { CampusMapPage } from './pages/CampusMapPage'
import { HomePage } from './pages/HomePage'
import { ItemPage } from './pages/ItemPage'
import { LoginPage } from './pages/LoginPage'
import { MyPage } from './pages/MyPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { SellPage } from './pages/SellPage'
import { SessionContext, type Session } from './session'
import './App.css'

/** プロフィールが無ければ null（まだ登録していない） */
async function loadSession() {
  try {
    const profile = await api.me()
    const [faculties, spots] = await Promise.all([api.faculties(profile.university_id), api.spots(profile.university_id)])
    return { profile, faculties, spots }
  } catch (e) {
    if (e instanceof ApiError && e.status === 403) return null
    throw e
  }
}

/** ログイン後の画面の枠。プロフィールと大学の情報を読み込んでから中身を出す */
function SignedInLayout() {
  const auth = useAuth()
  // ログインが確定してから読み込む（確定前は何もしない）
  const loaded = useAsync(async () => (auth.email ? loadSession() : null), [auth.email])
  const reload = useCallback(() => loaded.reload(), [loaded])

  const session = useMemo<Session | null>(() => {
    if (!loaded.data) return null
    const { faculties, spots } = loaded.data
    return {
      ...loaded.data,
      facultyName: (id) => (id == null ? '全学部向け' : (faculties.find((f) => f.id === id)?.name ?? '')),
      spotName: (id) => {
        const spot = spots.find((s) => s.id === id)
        return spot ? `${spot.campus}・${spot.name}` : ''
      },
    }
  }, [loaded.data])

  if (!auth.ready) return <Loading />
  if (!auth.email) return <Navigate to="/login" replace />
  if (loaded.loading) return <Loading />
  if (loaded.error) return <ErrorMessage message={loaded.error} />
  if (!session) return <OnboardingPage onDone={reload} />

  return (
    <SessionContext value={session}>
      <nav className="nav">
        <NavLink to="/" end>
          さがす
        </NavLink>
        <NavLink to="/sell">出品</NavLink>
        <NavLink to="/campus-map">図鑑</NavLink>
        <NavLink to="/me">マイページ</NavLink>
      </nav>
      <Outlet />
      <footer className="footer muted small">
        {session.profile.display_name}（{auth.email}）
        <button className="link" onClick={auth.signOut}>
          ログアウト
        </button>
      </footer>
    </SessionContext>
  )
}

export function AppRoutes() {
  return (
    <div className="container">
      <header className="header">
        <Link to="/" className="logo">
          ひきつぎ
        </Link>
        <span className="muted small">先輩から後輩へ、学内で手渡し</span>
      </header>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<SignedInLayout />}>
          <Route index element={<HomePage />} />
          <Route path="/items/:id" element={<ItemPage />} />
          <Route path="/bundles/new" element={<BundleNewPage />} />
          <Route path="/bundles/:id" element={<BundlePage />} />
          <Route path="/sell" element={<SellPage />} />
          <Route path="/campus-map" element={<CampusMapPage />} />
          <Route path="/me" element={<MyPage />} />
        </Route>
        <Route path="*" element={<p>ページが見つかりません。</p>} />
      </Routes>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
