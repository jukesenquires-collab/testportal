import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/global.css'
import App from './App.jsx'
import { load } from './lib/state.js'
import { pingApi, API } from './lib/api.js'
import { ensureOwner, relink, syncMe } from './lib/staff.js'
import { startSync, syncPublicNews, setSyncWarn } from './lib/sync.js'
import { toast } from './lib/toast.js'
import { getS, save } from './lib/state.js'

load()
ensureOwner()
relink()
setSyncWarn((m) => toast(m, true))
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)

// If the bot answers, switch from preview mode to the real thing.
pingApi().then(async () => {
  if (!API.on) return
  await syncPublicNews()
  await syncMe()
  if (getS().session) startSync()
  save()
})
