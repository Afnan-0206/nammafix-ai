import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await register(form)
      navigate('/report', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="shell max-w-lg py-16">
      <section className="panel p-7 sm:p-9">
        <p className="font-mono text-xs uppercase tracking-wider text-civic font-bold">
          Citizen registration
        </p>
        <h1 className="heading mt-2 text-3xl font-black text-slate-900">Create an account</h1>
        <p className="mt-2 text-sm text-slate-600">
          Registration creates a citizen account. Officer and admin accounts are provisioned by an
          administrator.
        </p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <label className="block text-sm font-semibold">
            Name
            <input
              className="input mt-1"
              required
              minLength="2"
              maxLength="100"
              autoComplete="name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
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
            Phone (optional)
            <input
              className="input mt-1"
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </label>
          <label className="block text-sm font-semibold">
            Password
            <input
              className="input mt-1"
              type="password"
              required
              minLength="10"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <span className="mt-1 block text-xs font-normal text-slate-500">Use at least 10 characters.</span>
          </label>
          {error && (
            <p role="alert" className="rounded bg-rose-50 p-3 text-sm text-rose-700">
              {error}
            </p>
          )}
          <button disabled={busy} className="btn-primary w-full justify-center">
            {busy ? 'Creating account…' : 'Create citizen account'}
          </button>
        </form>
        <p className="mt-5 text-sm text-slate-600">
          Already registered?{' '}
          <Link className="font-bold text-civic" to="/login">
            Sign in
          </Link>
        </p>
      </section>
    </main>
  )
}
