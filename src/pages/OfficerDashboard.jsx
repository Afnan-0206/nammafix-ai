import { useEffect, useMemo, useState } from 'react'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { categories } from '../data/samples'

const pageSize = 10
export default function OfficerDashboard({ demo }) {
  const { user } = useAuth()
  const focus = new URLSearchParams(window.location.search).get('focus') || ''
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [notes, setNotes] = useState({})
  const [resolution, setResolution] = useState({})
  const [triage, setTriage] = useState({})
  const [query, setQuery] = useState(focus)
  const [filters, setFilters] = useState({ status: 'All', category: 'All', severity: 'All', ward: 'All' })
  const [page, setPage] = useState(1)
  const load = () =>
    api('/officer/dashboard')
      .then((value) => {
        setData(value)
        setError('')
      })
      .catch((e) => setError(e.message))
  useEffect(() => {
    load()
    window.addEventListener('focus', load)
    return () => window.removeEventListener('focus', load)
  }, [])
  const issues = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (data?.issues || [])
      .filter((item) => {
        const matchesText = `${item.issueId} ${item.title} ${item.location?.address || ''} ${item.ward || ''}`
          .toLowerCase()
          .includes(q)
        return (
          matchesText &&
          (filters.status === 'All' || item.status === filters.status) &&
          (filters.category === 'All' || item.category === filters.category) &&
          (filters.severity === 'All' || item.severity === filters.severity) &&
          (filters.ward === 'All' || item.ward === filters.ward)
        )
      })
      .sort((a, b) => b.priorityScore - a.priorityScore)
  }, [data, query, filters])
  const pageCount = Math.max(1, Math.ceil(issues.length / pageSize))
  const pageItems = issues.slice((page - 1) * pageSize, page * pageSize)
  const updateStatus = async (issue, status) => {
    setBusy(issue.issueId)
    setError('')
    try {
      await api(`/officer/issues/${issue.issueId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, message: notes[issue.issueId] || undefined }),
      })
      setNotes({ ...notes, [issue.issueId]: '' })
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }
  const addInspection = async (issue) => {
    const message = notes[issue.issueId]?.trim()
    if (!message) return
    setBusy(issue.issueId)
    setError('')
    try {
      await api(`/officer/issues/${issue.issueId}/inspection`, {
        method: 'POST',
        body: JSON.stringify({ message }),
      })
      setNotes({ ...notes, [issue.issueId]: '' })
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }
  const exampleRepair = async (id) => {
    try {
      const response = await fetch('/bbmp_road_inspection.jpg')
      if (!response.ok) throw new Error('Sample image unavailable')
      const file = new File([await response.blob()], 'inspection.jpg', { type: 'image/jpeg' })
      setResolution((prev) => ({
        ...prev,
        [id]: { description: 'Sample repair · The surface was patched and inspected.', file },
      }))
    } catch (err) {
      setError(err.message)
    }
  }
  const resolve = async (issue) => {
    setBusy(issue.issueId)
    setError('')
    try {
      const form = new FormData()
      form.append('description', resolution[issue.issueId]?.description || '')
      if (resolution[issue.issueId]?.file) form.append('images', resolution[issue.issueId].file)
      await api(`/officer/issues/${issue.issueId}/resolution`, { method: 'POST', body: form })
      setResolution({ ...resolution, [issue.issueId]: {} })
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }
  const overrideTriage = async (issue) => {
    const values = triage[issue.issueId] || {}
    setBusy(issue.issueId)
    setError('')
    try {
      await api(`/issues/${issue.issueId}`, {
        method: 'PATCH',
        body: JSON.stringify({ ...values, message: 'Officer reviewed and adjusted triage' }),
      })
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }
  const setFilter = (key, value) => {
    setPage(1)
    setFilters({ ...filters, [key]: value })
  }
  const nextStep = (status) =>
    status === 'Reported' ? 'Verified' : ['Assigned', 'Reopened'].includes(status) ? 'In Progress' : null
  const wards = [...new Set((data?.issues || []).map((i) => i.ward).filter(Boolean))]
  return (
    <main className="shell py-10 workspace">
      <p className="font-mono text-xs uppercase text-civic font-bold">Field operations</p>
      <h1 className="heading mt-2 text-3xl font-black text-slate-900">Officer dashboard</h1>
      <p className="mt-2 text-sm text-slate-600">
        {user?.name} · {user?.department || 'Department not assigned'} · {user?.ward || 'All wards'}
      </p>
      {error && (
        <p role="alert" className="mt-5 rounded bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}
      {!data && <p className="py-10 text-slate-500">Loading authorized complaints…</p>}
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
            className="stats mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-4"
          >
            {[
              ['Reported', data.counts.Reported],
              ['Verified', data.counts.Verified],
              ['Assigned', data.counts.Assigned],
              ['In progress', data.counts['In Progress']],
              ['Critical', data.critical],
              ['Overdue', data.overdue],
              ['Workload', data.workload],
              ['Completed', data.completed],
            ].map(([label, value]) => (
              <div className="panel p-4" key={label}>
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-black">{value || 0}</p>
              </div>
            ))}
          </div>
          <section className="mt-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="heading text-xl font-bold">Complaints in your scope</h2>
                <p className="mt-1 text-xs text-slate-600">
                  Assigned to you or matching your department and ward.
                </p>
              </div>
              <span className="text-xs text-slate-500">{issues.length} results</span>
            </div>
            <div hidden={Boolean(focus)} className="panel mt-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
              <input
                className="input"
                aria-label="Search complaints"
                placeholder="Search reference or area"
                value={query}
                onChange={(e) => {
                  setPage(1)
                  setQuery(e.target.value)
                }}
              />
              <select
                className="input"
                value={filters.status}
                onChange={(e) => setFilter('status', e.target.value)}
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
                value={filters.category}
                onChange={(e) => setFilter('category', e.target.value)}
              >
                <option value="All">All categories</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <select
                className="input"
                value={filters.severity}
                onChange={(e) => setFilter('severity', e.target.value)}
              >
                <option value="All">All priorities</option>
                {['Low', 'Medium', 'High', 'Critical'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <select
                className="input"
                value={filters.ward}
                onChange={(e) => setFilter('ward', e.target.value)}
              >
                <option value="All">All wards</option>
                {wards.map((w) => (
                  <option key={w}>{w}</option>
                ))}
              </select>
            </div>
            {!pageItems.length && (
              <p className="panel mt-4 p-6 text-sm text-slate-600">No complaints match these filters.</p>
            )}
            <div className="mt-4 grid gap-4">
              {pageItems.map((issue) => (
                <article key={issue.issueId} className={focus ? 'panel field-review' : 'panel p-5'}>
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-bold text-civic">
                        {issue.issueId} · {issue.priorityScore}/100 priority score
                      </p>
                      <h3 className="mt-1 font-bold text-slate-900">{issue.title}</h3>
                      <p className="mt-2">{issue.description}</p>
                      {issue.status === 'Reopened' && (
                        <p className="alert mt-3">Resident feedback · {issue.citizenConfirmation?.message}</p>
                      )}
                      <p className="mt-1 text-sm text-slate-600">
                        {issue.location?.address} · {issue.ward || 'Ward unspecified'} · {issue.category}
                      </p>
                    </div>
                    <span className="h-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">
                      {issue.status}
                      {issue.targetResolutionAt &&
                      new Date(issue.targetResolutionAt) < new Date() &&
                      !['Resolved', 'Citizen Confirmation'].includes(issue.status)
                        ? ' · OVERDUE'
                        : ''}
                    </span>
                  </div>
                  {issue.images?.[0] && (
                    <img
                      src={issue.images[0].url}
                      alt="Citizen submitted evidence"
                      className="mt-4 max-h-56 rounded-lg object-cover"
                    />
                  )}
                  <label className="mt-4 block text-xs font-bold">
                    Inspection or progress note
                    <textarea
                      className="input mt-1 min-h-20"
                      value={notes[issue.issueId] || ''}
                      onChange={(e) => setNotes({ ...notes, [issue.issueId]: e.target.value })}
                      placeholder="Record what you inspected or completed"
                    />
                  </label>
                  <details className="mt-4 rounded-lg border border-slate-200 p-3">
                    <summary className="cursor-pointer text-sm font-bold">Review automated triage</summary>
                    <p className="mt-2 text-xs text-slate-600">
                      Adjust category, department, severity, or priority. Saving records an audit event.
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <label className="text-xs font-bold">
                        Category
                        <select
                          className="input mt-1"
                          value={triage[issue.issueId]?.category || issue.category}
                          onChange={(e) =>
                            setTriage({
                              ...triage,
                              [issue.issueId]: { ...triage[issue.issueId], category: e.target.value },
                            })
                          }
                        >
                          {categories.map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs font-bold">
                        Department
                        <select
                          className="input mt-1"
                          value={
                            triage[issue.issueId]?.department ||
                            issue.department ||
                            'General Civic Infrastructure'
                          }
                          onChange={(e) =>
                            setTriage({
                              ...triage,
                              [issue.issueId]: { ...triage[issue.issueId], department: e.target.value },
                            })
                          }
                        >
                          {[
                            'BBMP Road Infrastructure',
                            'BBMP Solid Waste Management',
                            'BBMP Electrical Division',
                            'BWSSB Water Supply',
                            'BBMP Storm Water Drainage',
                            'General Civic Infrastructure',
                          ].map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs font-bold">
                        Severity
                        <select
                          className="input mt-1"
                          value={triage[issue.issueId]?.severity || issue.severity}
                          onChange={(e) =>
                            setTriage({
                              ...triage,
                              [issue.issueId]: { ...triage[issue.issueId], severity: e.target.value },
                            })
                          }
                        >
                          {['Low', 'Medium', 'High', 'Critical'].map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs font-bold">
                        Priority (0–100)
                        <input
                          type="number"
                          min="0"
                          max="100"
                          className="input mt-1"
                          value={triage[issue.issueId]?.priorityScore ?? issue.priorityScore}
                          onChange={(e) =>
                            setTriage({
                              ...triage,
                              [issue.issueId]: {
                                ...triage[issue.issueId],
                                priorityScore: Number(e.target.value),
                              },
                            })
                          }
                        />
                      </label>
                    </div>
                    <button
                      disabled={busy === issue.issueId}
                      onClick={() => overrideTriage(issue)}
                      className="btn-secondary mt-3"
                    >
                      Save triage review
                    </button>
                  </details>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {nextStep(issue.status) && (
                      <button
                        disabled={busy === issue.issueId}
                        onClick={() => updateStatus(issue, nextStep(issue.status))}
                        className="btn-primary"
                      >
                        Move to {nextStep(issue.status)}
                      </button>
                    )}
                    {notes[issue.issueId]?.trim() && (
                      <button
                        disabled={busy === issue.issueId}
                        onClick={() => addInspection(issue)}
                        className="btn-secondary"
                      >
                        Save inspection note
                      </button>
                    )}
                    {issue.status === 'Verified' && (
                      <p className="self-center text-xs text-slate-500">
                        Waiting for admin assignment before work can start.
                      </p>
                    )}
                  </div>
                  {issue.status === 'In Progress' && (
                    <div className="mt-4 border-t pt-4">
                      {demo &&
                        !resolution[issue.issueId]?.file &&
                        !resolution[issue.issueId]?.description && (
                          <button className="textlink mb-4" onClick={() => exampleRepair(issue.issueId)}>
                            Use a sample repair note and inspection photo
                          </button>
                        )}
                      <label className="block text-xs font-bold">
                        Resolution description (10+ characters)
                        <textarea
                          className="input mt-1 min-h-20"
                          value={resolution[issue.issueId]?.description || ''}
                          onChange={(e) =>
                            setResolution({
                              ...resolution,
                              [issue.issueId]: { ...resolution[issue.issueId], description: e.target.value },
                            })
                          }
                        />
                      </label>
                      <label className="mt-3 block text-xs font-bold">
                        After photo
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="mt-1 block max-w-full"
                          onChange={(e) =>
                            setResolution({
                              ...resolution,
                              [issue.issueId]: { ...resolution[issue.issueId], file: e.target.files?.[0] },
                            })
                          }
                        />
                      </label>
                      {resolution[issue.issueId]?.file && (
                        <p className="hint">Attached · {resolution[issue.issueId].file.name}</p>
                      )}
                      <button
                        disabled={
                          busy === issue.issueId ||
                          !resolution[issue.issueId]?.file ||
                          !(resolution[issue.issueId]?.description?.trim().length >= 10)
                        }
                        onClick={() => resolve(issue)}
                        className="btn-primary mt-3"
                      >
                        Submit resolution evidence
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
            <div className="mt-5 flex items-center justify-between">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-secondary">
                Previous
              </button>
              <span className="text-xs text-slate-600">
                Page {page} of {pageCount}
              </span>
              <button
                disabled={page >= pageCount}
                onClick={() => setPage(page + 1)}
                className="btn-secondary"
              >
                Next
              </button>
            </div>
          </section>
        </>
      )}
    </main>
  )
}
