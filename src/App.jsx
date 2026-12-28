import Cityscape from './components/Cityscape'
import ReportSearch from './components/ReportSearch'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ArrowUpRight, MapPin, Menu, X, Plus, ArrowRight, Sun, Moon } from 'lucide-react'
import { useAuth } from './context/AuthContext'
import { api } from './services/api'
import { samples } from './data/samples'
import ProtectedRoute from './components/ProtectedRoute'
import Reports from './components/Reports'
import Login from './pages/Login'
import Register from './pages/Register'
import ReportIssue from './pages/ReportIssue'
import IssueDetail from './pages/IssueDetail'
const Admin = lazy(() => import('./pages/AdminDashboard'))
const Officer = lazy(() => import('./pages/OfficerDashboard'))

function Header({ demo }) {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const role = user?.role
  const { pathname, search } = useLocation()
  const report = pathname.startsWith('/issues/')
    ? pathname.slice(8)
    : new URLSearchParams(search).get('focus')
  const focus = /^NF-(?:SAMPLE|[0-9]{4})-[0-9]+$/.test(report) ? report : null
  async function changeRole(value) {
    setBusy(true)
    setError('')
    try {
      if (value) {
        await api('/demo/' + value, { method: 'POST' })
        const target = { admin: '/admin', officer: '/authority', citizen: '/my-reports' }[value]
        window.location.replace(
          !focus ? target : value === 'citizen' ? '/issues/' + focus : target + '?focus=' + focus,
        )
        return
      } else await logout()
      navigate('/')
      setOpen(false)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <header>
      <div
        className="shell topbar"
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
        }}
      >
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <img src="/nammafix.svg" width="190" height="35" alt="NammaFix" />
        </Link>
        <nav className={open ? 'expanded' : ''} onClick={() => setOpen(false)}>
          <NavLink to="/">Home</NavLink>
          <NavLink to="/dashboard">City reports</NavLink>
          {(!role || role === 'citizen') && <NavLink to="/my-reports">My reports</NavLink>}
          {role === 'admin' && <NavLink to="/admin">Administration</NavLink>}
          {role && role !== 'citizen' && <NavLink to="/authority">Work queue</NavLink>}
          {role === 'citizen' && <NavLink to="/report">New report</NavLink>}
          {user && (
            <button disabled={busy} onClick={() => changeRole('')}>
              Sign out
            </button>
          )}
        </nav>
        <div className="actions">
          <ReportSearch />
          {demo && (
            <select
              aria-label="Demo role"
              disabled={busy}
              className="demo"
              value={role || ''}
              onChange={(e) => changeRole(e.target.value)}
            >
              <option value="">Local demo</option>
              <option value="citizen">Demo · Citizen</option>
              <option value="admin">Demo · Admin</option>
              <option value="officer">Demo · Officer</option>
            </select>
          )}
          {!user && (
            <Link className="signin" to="/login" onClick={() => setOpen(false)}>
              Sign in <ArrowUpRight size={17} />
            </Link>
          )}
          {user && !demo && <span className="hint">{user.name}</span>}
          <button className="hamburger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {error && <p className="alert">{error}</p>}
    </header>
  )
}

function Hero({ demo }) {
  const [evening, setEvening] = useState(() => {
    try {
      return localStorage.getItem('nf-sky') !== 'day'
    } catch {
      return true
    }
  })
  function changeSky() {
    setEvening(!evening)
    try {
      localStorage.setItem('nf-sky', evening ? 'day' : 'evening')
    } catch {
      /* Private browsing may disable storage. */
    }
  }
  const switchLabel = evening ? 'Show Bengaluru by day' : 'Show Bengaluru at dusk'
  const [error, setError] = useState('')
  async function startDemo(e) {
    if (!demo || user) return
    e.preventDefault()
    try {
      await api('/demo/citizen', { method: 'POST' })
      window.location.assign('/report')
    } catch (err) {
      setError(err.message)
    }
  }
  const { user } = useAuth()
  const staff = ['admin', 'officer'].includes(user?.role)
  return (
    <section className={evening ? 'hero dusk' : 'hero daylight'}>
      <button
        className="sky-switch"
        type="button"
        onClick={changeSky}
        title={switchLabel}
        aria-label={switchLabel}
      >
        {evening ? <Sun size={19} /> : <Moon size={18} />}
      </button>
      <div className="hero-copy">
        <p className="kicker">
          <MapPin size={16} /> Bengaluru <span lang="kn">ಬೆಂಗಳೂರು</span>
        </p>
        <h1>
          Our city.
          <br />
          <em>Our fix.</em>
        </h1>
        <p className="intro">Report a local issue, track the repair and confirm when it’s fixed.</p>
        {error && <p className="alert">{error}</p>}
        <div className="ctas">
          <Link onClick={startDemo} to={staff ? '/authority' : '/report'} className="btn-primary">
            <Plus size={20} />
            {staff ? 'Work queue' : 'Report an issue'}
          </Link>
          <Link to="/dashboard" className="textlink">
            Explore reports <ArrowRight size={18} />
          </Link>
        </div>
      </div>
      <div className="art">
        <Cityscape evening={evening} />
      </div>
    </section>
  )
}

function Feed({ home, mine, demo }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const fetchPage = (page) =>
          api(mine ? '/issues/my' : '/issues?limit=50&page=' + page, { signal: controller.signal })
        const first = await fetchPage(1)
        const rows = [...first.items]
        if (!home) for (let i = 2; i <= first.pages; i++) rows.push(...(await fetchPage(i)).items)
        if (!controller.signal.aborted) {
          setItems(rows.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)))
          setError('')
        }
      } catch {
        if (!controller.signal.aborted) setError('Could not refresh reports.')
      }
    }
    load()
    window.addEventListener('focus', load)
    return () => {
      controller.abort()
      window.removeEventListener('focus', load)
    }
  }, [mine, home, retry])
  const sample = !mine && !demo && !items && Boolean(error)
  return (
    <main className="shell">
      {home && <Hero demo={demo} />}
      {!items && !error ? (
        <p className="py-10" role="status">
          Loading reports…
        </p>
      ) : (
        <Reports
          home={home}
          mine={mine}
          sample={sample}
          items={sample ? samples : items || []}
          error={error}
          retry={() => setRetry(retry + 1)}
        />
      )}
    </main>
  )
}

export default function App() {
  const [demo, setDemo] = useState(false)
  const { pathname, search } = useLocation()
  const { user } = useAuth()
  useEffect(() => {
    api('/health')
      .then((data) => setDemo(Boolean(data.demo)))
      .catch(() => {})
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  const protect = (roles, element) => <ProtectedRoute roles={roles}>{element}</ProtectedRoute>
  return (
    <>
      <Header demo={demo} />
      <Suspense fallback={<p className="shell py-10">Loading workspace…</p>}>
        <div key={pathname + search + (user?._id || '')} className="content">
          <Routes>
            <Route path="/" element={<Feed home demo={demo} />} />
            <Route path="/dashboard" element={<Feed demo={demo} />} />
            <Route path="/my-reports" element={protect(['citizen'], <Feed mine demo={demo} />)} />
            <Route path="/report" element={protect(['citizen'], <ReportIssue demo={demo} />)} />
            <Route path="/issues/:issueId" element={<IssueDetail demo={demo} />} />
            <Route path="/admin" element={protect(['admin'], <Admin />)} />
            <Route path="/authority" element={protect(['admin', 'officer'], <Officer demo={demo} />)} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="*"
              element={
                <main className="shell py-16">
                  <h1>Page not found</h1>
                  <Link className="textlink" to="/">
                    Back home
                  </Link>
                </main>
              }
            />
          </Routes>
        </div>
      </Suspense>
      <footer className="shell row">
        <b>NammaFix · Bengaluru</b>
        <span>
          {demo
            ? 'Temporary demo · Use sample information only'
            : 'Independent prototype · No reports are sent to government agencies'}
        </span>
      </footer>
    </>
  )
}
