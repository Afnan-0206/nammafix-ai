import { useEffect, useState } from 'react'
import { api } from '../services/api'

const departments = [
  'BBMP Road Infrastructure',
  'BBMP Solid Waste Management',
  'BBMP Electrical Division',
  'BWSSB Water Supply',
  'BBMP Storm Water Drainage',
  'General Civic Infrastructure',
]

export default function AdminDashboard() {
  const focus = new URLSearchParams(window.location.search).get('focus') || ''
  const [data, setData] = useState(null)
  const [users, setUsers] = useState([])
  const [officers, setOfficers] = useState([])
  const [issues, setIssues] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [issuePage, setIssuePage] = useState(1)
  const [issueMeta, setIssueMeta] = useState({ total: 0, pages: 1 })
  const [issueFilters, setIssueFilters] = useState({ q: focus, status: 'All', department: 'All', ward: '' })
  const [userQuery, setUserQuery] = useState('')
  const [userRole, setUserRole] = useState('All')
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    department: departments[0],
    ward: '',
    zone: '',
  })
  const loadIssues = async (page = 1) => {
    const params = new URLSearchParams({ page: String(page), limit: '20' })
    for (const [key, value] of Object.entries(issueFilters))
      if (value && value !== 'All') params.set(key, value)
    const result = await api(`/admin/issues?${params}`)
    setIssues(result.items)
    setIssueMeta(result)
    setIssuePage(page)
  }
  const load = async () => {
    setError('')
    try {
      const [metrics, userData, officerData] = await Promise.all([
        api('/admin/dashboard'),
        api('/admin/users'),
        api('/admin/officers'),
      ])
      setData(metrics)
      setUsers(userData.items)
      setOfficers(officerData.items)
      await loadIssues(1)
    } catch (e) {
      setError(e.message)
    }
  }
  useEffect(() => {
    load()
  }, [])
  const createOfficer = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api('/admin/officers', { method: 'POST', body: JSON.stringify(form) })
      setForm({ ...form, name: '', email: '', password: '' })
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  const activate = async (user) => {
    const action = user.isActive ? 'deactivate' : 'activate'
    if (!window.confirm(`${action[0].toUpperCase()}${action.slice(1)} ${user.name}'s account?`)) return
    try {
      await api(`/admin/users/${user._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !user.isActive }),
      })
      await load()
    } catch (e) {
      setError(e.message)
    }
  }
  const assign = async (issueId, officerId) => {
    try {
      await api(`/admin/issues/${issueId}/assign`, { method: 'PATCH', body: JSON.stringify({ officerId }) })
      await load()
    } catch (e) {
      setError(e.message)
    }
  }
  const verify = async (issueId) => {
    try {
      await api(`/issues/${issueId}/verify`, { method: 'POST', body: JSON.stringify({}) })
      await load()
    } catch (e) {
      setError(e.message)
    }
  }
  const card = (label, value) => (
    <div className="panel p-4" key={label}>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-black">{value}</p>
    </div>
  )
  const visibleUsers = users.filter(
    (u) =>
      (userRole === 'All' || u.role === userRole) &&
      `${u.name} ${u.email}`.toLowerCase().includes(userQuery.toLowerCase()),
  )
  return (
    <main className="shell py-10 workspace">
      <p className="font-mono text-xs uppercase text-civic font-bold">Report management</p>
      <h1 className="heading mt-2 text-3xl font-black text-slate-900">Admin dashboard</h1>
      {error && (
        <p role="alert" className="mt-4 rounded bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}
      {!data && <p className="py-10 text-slate-500">Loading platform data…</p>}
      {data && (
        <>
          {focus && (
            <div className="row focus-bar">
              <span>
                Following <b>{focus}</b>
              </span>
              <a className="textlink" href={window.location.pathname}>
                Show all reports
              </a>
            </div>
          )}
          <div
            hidden={Boolean(focus)}
            className="stats mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
          >
            {card('Citizens', data.users.find((x) => x._id === 'citizen')?.count || 0)}
            {card('Officers', data.users.find((x) => x._id === 'officer')?.count || 0)}
            {card('Complaints', data.totalComplaints)}
            {card('Overdue', data.overdue)}
            {card('Resolution rate', `${data.resolutionRate}%`)}
            {card('Avg resolution', `${data.averageResolutionHours} h`)}
          </div>
          <section className="mt-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="heading text-xl font-bold">Complaint review and assignment</h2>
                {!focus && (
                  <p className="mt-1 text-xs text-slate-500">
                    {issueMeta.total} {issueMeta.total === 1 ? 'record' : 'records'} · 20 per page
                  </p>
                )}
              </div>
              <button onClick={() => loadIssues(issuePage)} className="btn-secondary text-xs">
                Refresh
              </button>
            </div>
            <div hidden={Boolean(focus)} className="panel mt-3 grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-5">
              <input
                className="input"
                placeholder="Search reference or location"
                value={issueFilters.q}
                onChange={(e) => setIssueFilters({ ...issueFilters, q: e.target.value })}
              />
              <select
                className="input"
                value={issueFilters.status}
                onChange={(e) => setIssueFilters({ ...issueFilters, status: e.target.value })}
              >
                <option value="All">All statuses</option>
                {[
                  'Reported',
                  'Verified',
                  'Assigned',
                  'In Progress',
                  'Resolved',
                  'Reopened',
                  'Citizen Confirmation',
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <select
                className="input"
                value={issueFilters.department}
                onChange={(e) => setIssueFilters({ ...issueFilters, department: e.target.value })}
              >
                <option value="All">All departments</option>
                {departments.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
              <input
                className="input"
                placeholder="Ward"
                value={issueFilters.ward}
                onChange={(e) => setIssueFilters({ ...issueFilters, ward: e.target.value })}
              />
              <button onClick={() => loadIssues(1)} className="btn-primary">
                Apply filters
              </button>
            </div>
            <div className="mt-3 grid gap-3">
              {!issues.length && (
                <p role="status">No matching reports. Check the reference or clear your filters.</p>
              )}
              {issues.map((issue) => (
                <div
                  key={issue._id}
                  className={
                    focus ? 'panel assignment' : 'panel flex flex-wrap items-center justify-between gap-3 p-4'
                  }
                >
                  {focus && issue.images?.[0] && <img src={issue.images[0].url} alt="Submitted evidence" />}
                  <div>
                    <p className="font-mono text-xs text-civic">
                      {issue.issueId} · {issue.status}
                    </p>
                    <p className="font-bold">{issue.title}</p>
                    {focus && (
                      <div className="mt-3 mb-3 space-y-2">
                        <p>{issue.description}</p>
                        <p className="hint">{issue.location?.address}</p>
                        <p className="font-semibold">
                          {issue.severity} priority · {issue.category}
                        </p>
                      </div>
                    )}
                    <p className="text-xs text-slate-500">
                      {issue.department} · {issue.ward || 'Ward unspecified'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {issue.status === 'Reported' && (
                      <button onClick={() => verify(issue.issueId)} className="btn-primary !py-2 text-xs">
                        Verify
                      </button>
                    )}
                    <select
                      aria-label={`Assign ${issue.issueId}`}
                      disabled={!['Verified', 'Assigned'].includes(issue.status)}
                      className="input max-w-xs"
                      value={issue.assignedOfficer?._id || ''}
                      onChange={(e) => e.target.value && assign(issue.issueId, e.target.value)}
                    >
                      <option value="">Select officer</option>
                      {officers.map((o) => (
                        <option key={o._id} value={o._id}>
                          {o.name} — {o.department}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
            <div hidden={Boolean(focus)} className="mt-4 flex justify-between">
              <button
                className="btn-secondary"
                disabled={issuePage <= 1}
                onClick={() => loadIssues(issuePage - 1)}
              >
                Previous
              </button>
              <span className="self-center text-xs text-slate-500">
                Page {issuePage} of {Math.max(1, issueMeta.pages)}
              </span>
              <button
                className="btn-secondary"
                disabled={issuePage >= issueMeta.pages}
                onClick={() => loadIssues(issuePage + 1)}
              >
                Next
              </button>
            </div>
          </section>
          <div hidden={Boolean(focus)} className="mt-8 grid gap-6 lg:grid-cols-2">
            <section className="panel p-5">
              <h2 className="heading text-xl font-bold">Create officer account</h2>
              <form onSubmit={createOfficer} className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  ['name', 'Name'],
                  ['email', 'Email'],
                  ['password', 'Temporary password'],
                  ['ward', 'Ward'],
                  ['zone', 'Zone'],
                ].map(([key, label]) => (
                  <label key={key} className="text-xs font-bold">
                    {label}
                    <input
                      required={key !== 'zone'}
                      type={key === 'email' ? 'email' : key === 'password' ? 'password' : 'text'}
                      minLength={key === 'password' ? 10 : undefined}
                      className="input mt-1"
                      value={form[key]}
                      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    />
                  </label>
                ))}
                <label className="text-xs font-bold sm:col-span-2">
                  Department
                  <select
                    className="input mt-1"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  >
                    {departments.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                </label>
                <button disabled={busy} className="btn-primary sm:col-span-2">
                  {busy ? 'Creating…' : 'Create officer'}
                </button>
              </form>
            </section>
            <section className="panel p-5">
              <h2 className="heading text-xl font-bold">User access</h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <input
                  className="input"
                  placeholder="Search name or email"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                />
                <select className="input" value={userRole} onChange={(e) => setUserRole(e.target.value)}>
                  <option>All</option>
                  {['citizen', 'officer', 'admin'].map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div className="mt-4 max-h-96 space-y-2 overflow-auto">
                {visibleUsers.map((u) => (
                  <div
                    key={u._id}
                    className="flex items-center justify-between gap-2 border-b border-slate-100 py-2"
                  >
                    <div>
                      <p className="text-sm font-bold">{u.name}</p>
                      <p className="text-xs text-slate-500">
                        {u.email} · {u.role}
                      </p>
                    </div>
                    {u.role !== 'admin' && (
                      <button onClick={() => activate(u)} className="btn-secondary !py-1 text-xs">
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
          <div hidden={Boolean(focus)} className="mt-8 grid gap-6 lg:grid-cols-3">
            <section className="panel p-5">
              <h2 className="heading text-lg font-bold">Reports by category</h2>
              {data.categoryCounts.map((row) => (
                <div key={row._id} className="mt-3">
                  <div className="flex justify-between text-xs">
                    <span>{row._id}</span>
                    <b>{row.count}</b>
                  </div>
                  <div className="mt-1 h-2 rounded bg-slate-100">
                    <div
                      className="h-full rounded bg-civic"
                      style={{
                        width: `${data.totalComplaints ? (row.count / data.totalComplaints) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </section>
            <section className="panel p-5">
              <h2 className="heading text-lg font-bold">Reports by ward</h2>
              {data.wardCounts.map((row) => (
                <div
                  key={row._id || 'unspecified'}
                  className="flex justify-between border-b border-slate-100 py-2 text-sm"
                >
                  <span>{row._id || 'Ward unspecified'}</span>
                  <b>{row.count}</b>
                </div>
              ))}
            </section>
            <section className="panel p-5">
              <h2 className="heading text-lg font-bold">Department performance</h2>
              {data.departmentCounts.map((row) => (
                <div key={row._id} className="border-b border-slate-100 py-2">
                  <p className="text-sm font-semibold">{row._id}</p>
                  <p className="text-xs text-slate-500">
                    {row.resolved} resolved / {row.total} total
                  </p>
                </div>
              ))}
            </section>
          </div>
        </>
      )}
    </main>
  )
}
