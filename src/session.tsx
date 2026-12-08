import { createContext, useContext } from 'react'
import type { Faculty, Profile, Spot } from './api'

/** ログインしてプロフィール登録も済んだ人の情報と、その大学の学部・スポット */
export type Session = {
  profile: Profile
  faculties: Faculty[]
  spots: Spot[]
  facultyName: (id: number | null) => string
  spotName: (id: number) => string
}

export const SessionContext = createContext<Session | null>(null)

export function useSession(): Session {
  const session = useContext(SessionContext)
  if (!session) throw new Error('ログイン後の画面で使ってください')
  return session
}
