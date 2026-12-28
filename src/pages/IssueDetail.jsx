import Progress from '../components/Progress'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'
import { samples } from '../data/samples'
import { Status, dateText } from '../components/Reports'
import TargetTime from '../components/TargetTime'

function Evidence({ before, after }) {
  const [split, setSplit] = useState(50)
  if (!before && !after) return null
  if (!before || !after)
    return (
      <figure>
        <img
          className="max-h-96 rounded-xl"
          src={before || after}
          alt={after ? 'Repair evidence' : 'Reported issue'}
        />
      </figure>
    )
  return (
    <div>
      <div className="compare">
        <img src={after} alt="After work" />
        <img src={before} alt="Before work" style={{ clipPath: 'inset(0 ' + (100 - split) + '% 0 0)' }} />
        <i style={{ left: split + '%' }}>
          <span>↔</span>
        </i>
        <input
          className="wipe"
          type="range"
          aria-label="Compare before and after"
          value={split}
          onChange={(e) => setSplit(Number(e.target.value))}
        />
      </div>
      <div className="row mt-2 print:hidden">
        <button className="textlink" onClick={() => setSplit(100)}>
          Before
        </button>
        <button className="hint" onClick={() => setSplit(50)}>
          Split view
        </button>
        <button className="textlink" onClick={() => setSplit(0)}>
          After
        </button>
      </div>
    </div>
  )
}

export default function IssueDetail({ demo }) {
  const { issueId } = useParams()
  const { user } = useAuth()
  const { state } = useLocation()
  const [issue, setIssue] = useState(null)
  const [events, setEvents] = useState([])
  const [actionError, setActionError] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)
  const sample = !demo && samples.find((s) => s.issueId === issueId)
  const path = '/issues/' + encodeURIComponent(issueId)
  useEffect(() => {
    if (sample) {
      setIssue(sample)
      return
    }
    let sequence = 0
    async function refresh() {
      const current = ++sequence
      try {
        const data = await api(path)
        if (current !== sequence) return
        setIssue(data.issue)
        setError('')
        if (!data.issue.reporter) setEvents([])
        if (user && data.issue.reporter) {
          const history = await api(path + '/history')
          if (current === sequence) setEvents(history.items)
        }
      } catch (err) {
        if (current === sequence) setError(err.message)
      }
    }
    let timer
    if (!busy) {
      refresh()
      timer = window.setInterval(() => {
        if (document.visibilityState === 'visible') refresh()
      }, 30000)
      window.addEventListener('focus', refresh)
    }
    return () => {
      sequence++
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [path, user, sample, busy, version])
  async function act(action) {
    setActionError('')
    setBusy(true)
    try {
      const result = await api(path + '/' + action, {
        method: 'POST',
        body: JSON.stringify({ message: message.trim() }),
      })
      setIssue(result.issue)
      setMessage('')
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusy(false)
    }
  }
  const owner = user && (issue?.reporter?._id || issue?.reporter) === user._id
  return (
    <main className="shell narrow record">
      <Link className="textlink" to={owner ? '/my-reports' : '/dashboard'}>
        <ArrowLeft size={17} />
        {owner ? 'My reports' : 'City reports'}
      </Link>
      {error && (
        <p className="alert mt-6" role="alert">
          {error}{' '}
          <button onClick={() => setVersion(version + 1)} className="underline">
            Retry
          </button>
        </p>
      )}
      {!issue && !error && <p>Loading report…</p>}
      {issue && (
        <div className="mt-7 space-y-5">
          {state?.created && issue.status === 'Reported' && (
            <p role="status" className="notice">
              Report submitted. Save reference <b>{issueId}</b> to track it.
            </p>
          )}
          <div className="row">
            <p className="hint">
              {sample ? 'Sample · ' : ''}
              {issueId} · {dateText(issue.createdAt)}
            </p>
            <Status value={issue.status} />
          </div>
          <h1>{issue.title}</h1>
          <p>{issue.location?.address || issue.ward || 'Bengaluru'}</p>
          <Progress issue={issue} />
          <Evidence before={issue.images?.[0]?.url} after={issue.resolution?.afterImage?.url} />
          {issue.description && <p>{issue.description}</p>}
          <div className="panel p-5 space-y-2">
            <b>{issue.category}</b>
            <p>{issue.department}</p>
            {issue.severity && <p>{issue.severity} priority</p>}
            {issue.targetResolutionAt && (
              <TargetTime
                value={issue.targetResolutionAt}
                status={issue.status}
                resolvedAt={issue.resolution?.resolvedAt}
              />
            )}
            {issue.resolution?.description && <p>Repair note · {issue.resolution.description}</p>}
            {!issue.description && (
              <p className="hint">
                Evidence and report details are visible to the reporter and authorised staff.
              </p>
            )}
          </div>
          {owner && issue.status === 'Resolved' && (
            <section className="panel p-6 space-y-4">
              <h2>Has this been fixed?</h2>
              {actionError && (
                <p className="alert" role="alert">
                  {actionError}
                </p>
              )}
              <button className="btn-primary" disabled={busy} onClick={() => act('confirm-resolution')}>
                <CheckCircle2 size={18} />
                Confirm repair
              </button>
              <details>
                <summary>Still unresolved?</summary>
                <label>
                  What still needs work?
                  <textarea
                    className="input"
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </label>
                <button
                  className="btn-secondary mt-3"
                  disabled={busy || !message.trim()}
                  onClick={() => act('reopen')}
                >
                  Reopen report
                </button>
              </details>
            </section>
          )}
          {events.length > 0 && (
            <section>
              <h2 className="mb-5">Report history</h2>
              <ol>
                {events.map((event) => (
                  <li className="history" key={event._id}>
                    <b>{event.message}</b>
                    <p className="hint">
                      {event.actorRole} · {new Date(event.timestamp).toLocaleString('en-IN')}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      )}
    </main>
  )
}
