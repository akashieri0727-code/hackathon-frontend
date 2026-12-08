import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { setTokenGetter } from './api'

/**
 * ログインの状態。
 * Firebase の設定（VITE_FIREBASE_API_KEY）があれば Firebase Authentication を使う。
 * 無ければローカル開発用の仮ログイン（バックエンドの AUTH_DEV_MODE=1 が受け付ける偽トークン）になる。
 */
type AuthState = {
  ready: boolean
  email: string | null
  devMode: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export const firebaseEnabled = Boolean(import.meta.env.VITE_FIREBASE_API_KEY)

async function loadFirebase() {
  const [{ initializeApp, getApps }, authModule] = await Promise.all([import('firebase/app'), import('firebase/auth')])
  const app =
    getApps()[0] ??
    initializeApp({
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    })
  return { auth: authModule.getAuth(app), ...authModule }
}

const DEV_KEY = 'dev-login-email'

// 仮ログインのトークン。子の画面の effect より先に使われるので、読み込み時に設定しておく
if (!firebaseEnabled) {
  setTokenGetter(async () => {
    const current = localStorage.getItem(DEV_KEY)
    return current ? `dev:${current.split('@')[0]}:${current}` : null
  })
}

const firebaseMessages: Record<string, string> = {
  'auth/invalid-credential': 'メールアドレスかパスワードが違います',
  'auth/email-already-in-use': 'このメールアドレスは登録済みです',
  'auth/weak-password': 'パスワードは6文字以上にしてください',
  'auth/invalid-email': 'メールアドレスの形が正しくありません',
}

function toMessage(e: unknown): Error {
  const code = (e as { code?: string })?.code
  return new Error((code && firebaseMessages[code]) || 'ログインできませんでした')
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // 仮ログインのときは、保存しておいたメールアドレスですぐに準備完了にする
  const [ready, setReady] = useState(!firebaseEnabled)
  const [email, setEmail] = useState<string | null>(() => (firebaseEnabled ? null : localStorage.getItem(DEV_KEY)))

  useEffect(() => {
    if (!firebaseEnabled) return
    let unsubscribe = () => {}
    loadFirebase().then(({ auth, onAuthStateChanged }) => {
      setTokenGetter(async () => (auth.currentUser ? auth.currentUser.getIdToken() : null))
      unsubscribe = onAuthStateChanged(auth, (user) => {
        setEmail(user?.email ?? null)
        setReady(true)
      })
    })
    return () => unsubscribe()
  }, [])

  const value: AuthState = {
    ready,
    email,
    devMode: !firebaseEnabled,
    async signIn(mail, password) {
      if (!firebaseEnabled) {
        localStorage.setItem(DEV_KEY, mail)
        setEmail(mail)
        return
      }
      const { auth, signInWithEmailAndPassword } = await loadFirebase()
      await signInWithEmailAndPassword(auth, mail, password).catch((e) => Promise.reject(toMessage(e)))
    },
    async signUp(mail, password) {
      if (!firebaseEnabled) return value.signIn(mail, password)
      const { auth, createUserWithEmailAndPassword, sendEmailVerification } = await loadFirebase()
      const credential = await createUserWithEmailAndPassword(auth, mail, password).catch((e) =>
        Promise.reject(toMessage(e)),
      )
      await sendEmailVerification(credential.user)
    },
    async signOut() {
      if (!firebaseEnabled) {
        localStorage.removeItem(DEV_KEY)
        setEmail(null)
        return
      }
      const { auth, signOut } = await loadFirebase()
      await signOut(auth)
    },
  }

  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth(): AuthState {
  const state = useContext(AuthContext)
  if (!state) throw new Error('AuthProvider の中で使ってください')
  return state
}

/** メール確認のリンクを押したあと、確認済みの状態を IDトークンに反映する */
export async function refreshEmailVerified(): Promise<boolean> {
  if (!firebaseEnabled) return true
  const { auth } = await loadFirebase()
  if (!auth.currentUser) return false
  await auth.currentUser.reload()
  await auth.currentUser.getIdToken(true)
  return auth.currentUser.emailVerified
}
