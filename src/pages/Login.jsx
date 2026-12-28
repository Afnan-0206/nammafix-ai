import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const user = await login(form.email, form.password)
      navigate(
        (user.role === 'citizen' && location.state?.from) ||
          (user.role === 'admin' ? '/admin' : user.role === 'officer' ? '/authority' : '/my-reports'),
        { replace: true },
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="shell max-w-lg py-16">
      <section className="panel p-7 sm:p-9">
        <p className="font-mono text-xs uppercase tracking-wider text-civic font-bold">NammaFix account</p>
        <h1 className="heading mt-2 text-3xl font-black text-slate-900">Welcome back</h1>
        <p className="mt-2 text-sm text-slate-600">Sign in to report issues and track your submissions.</p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <label className="block text-sm font-semibold">
            Email
            <input
              className="input mt-1"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label className="block text-sm font-semibold">
            Password
            <input
              className="input mt-1"
              type="password"
              required
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </label>
          {error && (
            <p role="alert" className="rounded bg-rose-50 p-3 text-sm text-rose-700">
              {error}
            </p>
          )}
          <button disabled={busy} className="btn-primary w-full justify-center">
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="mt-5 text-sm text-slate-600">
          New to NammaFix?{' '}
          <Link className="font-bold text-civic" to="/register">
            Create a citizen account
          </Link>
        </p>
      </section>
    </main>
  )
}
