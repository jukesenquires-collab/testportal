import { useSyncExternalStore } from 'react'

let items = []
let id = 0
const subs = new Set()
const emit = () => subs.forEach((f) => f())

export function toast(msg, bad = false) {
  const t = { id: ++id, msg, bad }
  items = [...items, t]
  emit()
  setTimeout(() => { items = items.filter((x) => x.id !== t.id); emit() }, 4500)
}

export const useToasts = () =>
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => items, () => items)
