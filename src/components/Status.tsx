export function Loading() {
  return <p className="muted">読み込み中…</p>
}

export function ErrorMessage({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="error">
      {message}
    </p>
  )
}
