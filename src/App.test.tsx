import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App'

const json = (body: unknown, ok = true, status = 200) =>
  Promise.resolve({ ok, status, json: async () => body } as Response)

afterEach(() => vi.restoreAllMocks())

test('ユーザーが0人なら、その旨を表示する', async () => {
  vi.spyOn(globalThis, 'fetch').mockReturnValueOnce(json([]))
  render(<App />)
  expect(await screen.findByText('まだユーザーがいません')).toBeInTheDocument()
})

test('登録すると一覧を読み直して表示する', async () => {
  vi.spyOn(globalThis, 'fetch')
    .mockReturnValueOnce(json([]))
    .mockReturnValueOnce(json({ id: 1, name: 'taro', age: 20 }))
    .mockReturnValueOnce(json([{ id: 1, name: 'taro', age: 20 }]))
  render(<App />)
  await userEvent.type(screen.getByLabelText('名前'), 'taro')
  await userEvent.type(screen.getByLabelText('年齢'), '20')
  await userEvent.click(screen.getByRole('button', { name: '登録' }))
  expect(await screen.findByText('taro（20歳）')).toBeInTheDocument()
})

test('サーバーに接続できなければエラーを表示する', async () => {
  vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'))
  render(<App />)
  expect(await screen.findByRole('alert')).toHaveTextContent('サーバーに接続できませんでした')
})
