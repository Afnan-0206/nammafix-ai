import { AlertTriangle, ArrowLeft, CheckCircle2, ClipboardCheck, Clock3, MapPin, ShieldAlert, Users, FileText, Building2, Printer } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { formatDate, statuses } from '../utils/issues'
import { use3DTilt } from '../hooks/use3DTilt'
import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function IssueDetail({ issues, onVerify, onUpdate }) {
  const { issueId } = useParams()
  const [remoteIssue, setRemoteIssue] = useState(null)
  const [events, setEvents] = useState([])
  const [actionError, setActionError] = useState('')
  const [reopenMessage, setReopenMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const { user } = useAuth()
  const found = issues.find((item) => item.id === issueId)
  useEffect(() => { if (!found || found.isDemoData) api(`/issues/${issueId}`).then(({ issue: value }) => { const mapped = { ...value, id: value.issueId, location: value.location?.address || '', area: value.ward, image: value.images?.[0]?.url, urgencyScore: value.priorityScore || 0, verifications: 0 }; setRemoteIssue(mapped) }).catch((error) => setActionError(error.message)); if (user) api(`/issues/${issueId}/history`).then(({ items }) => setEvents(items)).catch(() => {}) }, [issueId, found?.isDemoData, user?.id])
  const issue = remoteIssue || found
  const tilt = use3DTilt(6, 1000)

  const currentStep = statuses.indexOf(issue?.status === 'Reopened' ? 'In Progress' : issue?.status)
  const isOwner = Boolean(user && issue?.reporter && (issue.reporter._id === user.id || issue.reporter === user.id))
  const act = async (path, body) => { setBusy(true); setActionError(''); try { const { issue: updated } = await api(path, { method: 'POST', body: JSON.stringify(body) }); setRemoteIssue((current) => ({ ...current, ...updated, id: updated.issueId, location: updated.location?.address || current.location, image: updated.images?.[0]?.url || current.image, urgencyScore: updated.priorityScore })); const { items } = await api(`/issues/${issueId}/history`); setEvents(items) } catch (error) { setActionError(error.message) } finally { setBusy(false) } }
  if (!issue) return (
    <main className="shell py-20 text-center">
      <div className="mx-auto max-w-md p-8 rounded-xl border border-slate-300 bg-white shadow-sm">
        <h1 className="heading text-2xl font-bold text-slate-900">{actionError ? 'Complaint unavailable' : 'Loading complaint…'}</h1>
        <p className="text-sm text-slate-500 mt-2">
          {actionError || 'Loading the complaint from the project database.'}
        </p>
        <Link className="btn-primary mt-6 text-xs font-bold" to="/dashboard">
          Return to Grievance Registry
        </Link>
      </div>
    </main>
  )

  return (
    <main className="shell max-w-6xl py-10 sm:py-14">
      <div className="flex items-center justify-between mb-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-xs font-mono font-bold text-slate-600 hover:text-govblue transition"
        >
          <ArrowLeft size={16} /> RETURN TO PUBLIC WARD REGISTRY
        </Link>

        <button
          onClick={() => window.print()}
          className="btn-secondary !py-1.5 !px-3 text-xs flex items-center gap-1.5 font-bold"
        >
          <Printer size={14} /> Print Docket Record
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
        {/* Left Column: Case Record & AI Inspection */}
        <section className="space-y-6">
          <div className="rounded-xl border border-slate-300 bg-white shadow-sm overflow-hidden">
            {issue.image && (
              <img src={issue.image} alt={issue.title} className="h-64 sm:h-80 w-full object-cover" />
            )}

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold bg-slate-900 text-white px-2.5 py-1 rounded">
                  {issue.id}
                </span>
                {issue.isDemoData&&<span className="text-[10px] font-mono font-bold bg-amber-50 text-amber-900 border border-amber-200 px-2 py-1 rounded">DEMO RECORD</span>}
                <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded border ${
                  issue.severity === 'Critical' ? 'bg-rose-100 text-rose-900 border-rose-300' :
                  issue.severity === 'High' ? 'bg-amber-100 text-amber-900 border-amber-300' :
                  'bg-slate-100 text-slate-800 border-slate-300'
                }`}>
                  {issue.severity} Priority
                </span>
                <span className="text-xs font-mono font-bold bg-blue-50 text-blue-900 border border-blue-200 px-2.5 py-1 rounded">
                  {issue.status}
                </span>
              </div>

              <h1 className="heading mt-4 text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
                {issue.title}
              </h1>

              <div className="mt-3 flex items-start gap-2 text-sm text-slate-700 font-medium">
                <MapPin size={17} className="text-govblue shrink-0 mt-0.5" />
                <span>{issue.location}</span>
              </div>

              <p className="mt-4 text-sm sm:text-base text-slate-700 leading-relaxed">
                {issue.description}
              </p>

              <div className="mt-6 grid gap-3 border-t border-slate-200 pt-5 sm:grid-cols-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="font-mono text-[10px] uppercase font-bold text-slate-500 block">Department</span>
                  <span className="font-bold text-govblue mt-0.5 block">{issue.department}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="font-mono text-[10px] uppercase font-bold text-slate-500 block">Date Filed</span>
                  <span className="font-bold text-slate-800 mt-0.5 block">{formatDate(issue.createdAt)}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="font-mono text-[10px] uppercase font-bold text-slate-500 block">Verifications</span>
                  <span className="font-bold text-emerald-800 mt-0.5 flex items-center gap-1">
                    <Users size={14} /> {issue.verifications} Endorsements
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* AI Municipal Analysis */}
          <section className="rounded-xl border border-slate-300 bg-white p-6 sm:p-8 shadow-sm">
            <span className="font-mono text-xs font-bold text-govblue uppercase tracking-wider block mb-1">
              Automated Triage Assessment
            </span>
            <h2 className="heading text-xl font-bold text-slate-900">
              Assisted triage summary
            </h2>
            <p className="mt-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
              {issue.ai?.complaintSummary || issue.description}
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 text-xs">
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                <Clock3 size={16} className="text-govblue mb-1" />
                <span className="font-mono text-[10px] uppercase font-bold text-slate-500 block">Prototype target date</span>
                <span className="font-bold text-slate-900 mt-0.5 block">{issue.targetResolutionAt ? formatDate(issue.targetResolutionAt) : issue.ai?.estimatedResolutionTime || 'Not assigned'}</span>
              </div>
              <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                <ClipboardCheck size={16} className="text-emerald-700 mb-1" />
                <span className="font-mono text-[10px] uppercase font-bold text-slate-500 block">Possible duplicates</span>
                <span className="font-bold text-slate-900 mt-0.5 block">{issue.possibleDuplicates?.length ? `${issue.possibleDuplicates.length} similar reports` : 'No matches found'}</span>
              </div>
            </div>

            {/* Action Plan */}
            <div className="mt-5 pt-4 border-t border-slate-200">
              <span className="font-mono text-xs font-bold uppercase text-slate-700 block mb-3">
                Triage explanation:
              </span>
              <div className="space-y-2 text-xs text-slate-700">
                {(issue.triage?.explanation ? [issue.triage.explanation] : issue.ai?.actionPlan || []).map((step, idx) => (
                  <div key={idx} className="flex items-start gap-2 p-2.5 bg-slate-50 rounded-md border border-slate-200">
                    <span className="font-mono text-govblue font-bold">0{idx + 1}.</span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
          {issue.resolution?.description && <section className="rounded-xl border border-slate-300 bg-white p-6 shadow-sm"><h2 className="heading text-lg font-bold">Resolution evidence</h2><p className="mt-2 text-sm text-slate-700">{issue.resolution.description}</p>{issue.resolution.resolvedAt&&<p className="mt-2 text-xs text-slate-500">Submitted {formatDate(issue.resolution.resolvedAt)}{issue.resolution.resolvedBy?.name?` by ${issue.resolution.resolvedBy.name}`:''}</p>}<div className="mt-4 grid gap-3 sm:grid-cols-2">{issue.resolution.beforeImage?.url&&<figure><img className="h-48 w-full rounded object-cover" src={issue.resolution.beforeImage.url} alt="Before repair evidence"/><figcaption className="mt-1 text-xs">Before</figcaption></figure>}{issue.resolution.afterImage?.url&&<figure><img className="h-48 w-full rounded object-cover" src={issue.resolution.afterImage.url} alt="After repair evidence"/><figcaption className="mt-1 text-xs">After</figcaption></figure>}</div></section>}
          {events.length>0&&<section className="rounded-xl border border-slate-300 bg-white p-6 shadow-sm"><h2 className="heading text-lg font-bold">Complaint history</h2><ol className="mt-4 space-y-4">{events.map(event=><li key={event._id} className="border-l-2 border-civic pl-3"><p className="text-sm font-bold">{event.action.replaceAll('-', ' ')}</p>{event.message&&<p className="text-sm text-slate-600">{event.message}</p>}<p className="mt-1 text-xs text-slate-500">{event.actor?.name||'System'} · {formatDate(event.timestamp)}</p></li>)}</ol></section>}
        </section>

        {/* Right Column: Urgency Meter, Timeline & Actions */}
        <aside className="space-y-5">
          {/* Urgency Meter */}
          <section className="rounded-xl border border-slate-300 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-xs font-bold uppercase text-slate-600">Urgency Severity Score</span>
              <span className="font-mono text-xs font-bold text-slate-900">{issue.urgencyScore} / 100</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  issue.urgencyScore >= 80 ? 'bg-rose-600' : issue.urgencyScore >= 60 ? 'bg-amber-500' : 'bg-emerald-600'
                }`}
                style={{ width: `${issue.urgencyScore}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-slate-500 font-mono">
              Prototype priority: <strong className="text-slate-800">{issue.severity || 'Unclassified'}</strong>
            </p>
          </section>

          {/* Statutory Milestone Timeline */}
          <section className="rounded-xl border border-slate-300 bg-white p-6 shadow-sm">
            <span className="font-mono text-xs font-bold uppercase text-slate-600 block mb-4">
              Resolution Milestone Timeline
            </span>
            <div className="space-y-4 text-xs">
              {statuses.map((status, index) => (
                <div className="flex items-start gap-3" key={status}>
                  <div className={`mt-0.5 h-4 w-4 rounded-full flex items-center justify-center border-2 shrink-0 ${
                    index <= currentStep ? 'bg-civic border-civic text-white' : 'border-slate-300 bg-white'
                  }`}>
                    {index <= currentStep && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </div>
                  <div>
                    <span className={`font-bold ${index <= currentStep ? 'text-slate-900' : 'text-slate-500'}`}>
                      {status}
                    </span>
                    {index === currentStep && (
                      <p className="font-mono text-[10px] text-amber-700 font-bold mt-0.5">
                        &bull; Active Administrative Stage
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Verification Box */}
          {isOwner&&issue.status==='Resolved'&&<section className="rounded-xl border border-slate-300 bg-white p-6 shadow-sm"><h2 className="font-bold">Was this resolution satisfactory?</h2><p className="mt-1 text-xs text-slate-600">Confirm closure or request that the issue be reopened with an explanation.</p><textarea className="input mt-3 min-h-20" placeholder="Explain why the issue needs more work" value={reopenMessage} onChange={e=>setReopenMessage(e.target.value)}/><div className="mt-3 flex gap-2"><button disabled={busy} className="btn-primary" onClick={()=>act(`/issues/${issue.id}/confirm-resolution`,{})}>Confirm resolution</button><button disabled={busy||reopenMessage.trim().length<3} className="btn-secondary" onClick={()=>act(`/issues/${issue.id}/reopen`,{message:reopenMessage})}>Reopen complaint</button></div></section>}
          {actionError&&<p role="alert" className="rounded bg-rose-50 p-3 text-sm text-rose-700">{actionError}</p>}
        </aside>
      </div>
    </main>
  )
}
