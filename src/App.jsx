import Navbar from './components/Navbar.jsx'
import PhaseBanner from './components/PhaseBanner.jsx'
import Footer from './components/Footer.jsx'
import Toaster from './components/Toaster.jsx'
import layout from './components/Layout.module.css'
import { ModalProvider } from './ui/Modal.jsx'
import { usePage } from './lib/router.js'
import { useStore } from './lib/state.js'
import Home from './pages/Home.jsx'
import Development from './pages/Development.jsx'
import CountdownPage from './pages/CountdownPage.jsx'
import Login from './pages/Login.jsx'
import Hub from './pages/Hub.jsx'
import CivOps from './pages/CivOps.jsx'
import Staff from './pages/Staff.jsx'
import Mdt from './pages/Mdt.jsx'

const PAGES = { home: Home, development: Development, countdown: CountdownPage, login: Login, hub: Hub, civops: CivOps, staff: Staff, mdt: Mdt }

export default function App() {
  useStore() // re-render when the shared data changes (e.g. after a sync)
  const page = usePage()
  const Page = PAGES[page] || Home
  return (
    <ModalProvider>
      <Navbar page={page} />
      <PhaseBanner />
      <main className={layout.main}><Page /></main>
      <Footer />
      <Toaster />
    </ModalProvider>
  )
}
