import { useEffect, useState } from 'react'

export const PAGES = ['home', 'development', 'countdown', 'login', 'hub', 'civops', 'staff', 'mdt']
const read = () => {
  const h = (window.location.hash || '#home').slice(1)
  return PAGES.includes(h) ? h : 'home'
}

export function usePage() {
  const [page, setPage] = useState(read)
  useEffect(() => {
    const on = () => { setPage(read()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return page
}

export function navigate(name) {
  if (window.location.hash === '#' + name) window.dispatchEvent(new HashChangeEvent('hashchange'))
  else window.location.hash = name
}
