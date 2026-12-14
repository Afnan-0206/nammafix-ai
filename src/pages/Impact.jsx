import { useEffect, useState } from 'react'
import { Activity, AlertTriangle, CheckCircle2, Flag, Trophy, BarChart3, TrendingUp, ShieldCheck, Clock, CheckCheck, Building2 } from 'lucide-react'
import CountUp from '../components/CountUp'
import { use3DTilt } from '../hooks/use3DTilt'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'

function Gauge({ score }) {
  const [drawn, setDrawn] = useState(false)
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const color = score > 80 ? '#DC2626' : score >= 60 ? '#D97706' : '#047857'

  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div className="relative grid h-[150px] w-[150px] place-items-center">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 140 140" aria-label={`Average urgency ${score} out of 100`}>
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="12" />
        <circle
          cx="70" cy="70" r={radius}
          fill="none" stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={drawn ? circumference * (1 - score / 100) : circumference}
          style={{ transition: 'stroke-dashoffset 900ms ease-out' }}
        />
      </svg>
      <div className="absolute grid place-items-center text-center">
        <span className="font-mono text-3xl font-black text-slate-900 leading-none">{score}</span>
        <span className="mt-1 text-[10px] font-mono font-bold text-slate-500 uppercase">INDEX / 100</span>
      </div>
    </div>
  )
}

function StatCard3D({ icon: Icon, label, value, detail, color = 'text-slate-900', badgeColor = 'bg-slate-100 text-slate-700' }) {
  const tilt = use3DTilt(8, 900)
  return (
    <article
      ref={tilt.ref}
      onMouseMove={tilt.onMouseMove}
      onMouseLeave={tilt.onMouseLeave}
      style={tilt.style}
      className="card-3d-wrapper rounded-xl border border-slate-300 bg-white p-5 sm:p-6 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 border border-slate-200 text-govblue">
          <Icon size={20} />
        </div>
        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-slate-200 ${badgeColor}`}>
          Prototype data
        </span>
      </div>

      <div className="mt-4 font-display text-3xl sm:text-4xl font-black text-slate-900 layer-z-2">
        <CountUp value={value} />
      </div>
      <p className="mt-1 text-xs font-mono font-bold text-slate-700 uppercase tracking-wider">{label}</p>
      <p className="mt-1 text-[11px] text-slate-500">{detail}</p>
    </article>
  )
}

export default function Impact({ issues }) {
  const { user } = useAuth()
  const [analytics,setAnalytics] = useState(null)
  useEffect(() => { if (user && ['admin','officer'].includes(user.role)) Promise.all([api('/analytics/overview'),api('/analytics/wards')]).then(([overview,wards])=>setAnalytics({overview,wards:wards.items})).catch(()=>{}) },[user?.id])
  const demoIssues = issues.filter((issue)=>issue.isDemoData)
  const statusCounts = Object.fromEntries((analytics?.overview?.statusCounts||[]).map(row=>[row._id,row.count]))
  const total = analytics?.overview?.totalComplaints ?? demoIssues.length
  const verified = analytics ? Object.entries(statusCounts).filter(([key])=>key!=='Reported').reduce((sum,[,n])=>sum+n,0) : demoIssues.filter((issue)=>issue.status!=='Reported').length
  const resolved = analytics ? (statusCounts.Resolved||0)+(statusCounts['Citizen Confirmation']||0) : demoIssues.filter((issue)=>issue.status==='Resolved').length
  const critical = analytics ? (analytics.overview.critical||0) : demoIssues.filter((issue)=>issue.severity==='Critical').length
  const averageUrgency = analytics ? analytics.overview.averagePriority : demoIssues.length ? Math.round(demoIssues.reduce((sum, issue) => sum + issue.urgencyScore, 0) / demoIssues.length) : 0
  const resolutionRate = analytics?.overview?.resolutionRate ?? 0
  const categoryCounts = analytics ? Object.fromEntries(analytics.overview.categoryCounts.map(row=>[row._id,row.count])) : demoIssues.reduce((counts, issue) => ({ ...counts, [issue.category]: (counts[issue.category] || 0) + 1 }), {})
  const max = Math.max(...Object.values(categoryCounts), 1)

  const cards = [
    { icon: Flag, label: 'Complaints', value: total, detail: analytics ? 'MongoDB aggregation' : 'Bundled demo fixture records' },
    { icon: CheckCircle2, label: 'Reviewed or active', value: verified, detail: analytics ? 'From stored complaint statuses' : 'Illustrative sample status' },
    { icon: Trophy, label: 'Resolved', value: resolved, detail: analytics ? 'From stored complaint statuses' : 'Illustrative sample status' },
    { icon: AlertTriangle, label: 'Critical priority', value: critical, detail: analytics ? 'Open complaints in authorized scope' : 'Illustrative sample priority' },
  ]

  const slas = [
    { service: 'Pothole & Road Damage', timeframe: '48 hours', department: 'BBMP Road Infrastructure' },
    { service: 'Water Leakage', timeframe: '24 hours', department: 'BWSSB Water Supply' },
    { service: 'Drainage Issue', timeframe: '48 hours', department: 'BBMP Storm Water Drainage' },
    { service: 'Broken Streetlight', timeframe: '48 hours', department: 'BBMP Electrical Division' },
    { service: 'Garbage & Waste', timeframe: '24 hours', department: 'BBMP Solid Waste Management' },
    { service: 'Other infrastructure', timeframe: '72 hours', department: 'General Civic Infrastructure' },
  ]

  return (
    <main className="shell py-10 sm:py-14">
      {/* Official Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1 font-mono text-xs font-bold text-slate-800 shadow-sm mb-3">
            <Building2 size={14} className="text-govblue" />
            PROTOTYPE STATISTICS
          </div>
          <h1 className="heading text-3xl sm:text-4xl text-slate-900 font-black">
            Demonstration impact and target tracking
          </h1>
          <p className="font-kannada text-sm font-semibold text-slate-700 mt-1">
            ಪಾಲಿಕೆ ಸೇವಾ ಮಟ್ಟ ಮತ್ತು ದೂರು ಪರಿಹಾರ ಪ್ರಗತಿ ಪರಿಶೀಲನೆ
          </p>
          <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
            {analytics ? 'Aggregated from stored complaint data in your authorized scope. These figures are not government performance statistics.' : 'Charts show bundled demonstration fixtures because guests cannot access detailed analytics. These figures are not government service statistics.'}
          </p>
        </div>
      </div>

      {/* 4 3D KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 my-8">
        {cards.map((c) => (
          <StatCard3D key={c.label} {...c} />
        ))}
      </div>

      {/* Analytics Breakdown Grid */}
      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr] my-8">
        {/* Left: Urgency Index Dial */}
        <div className="rounded-xl border border-slate-300 bg-white p-6 sm:p-7 shadow-sm flex flex-col justify-between">
          <div>
            <span className="font-mono text-xs font-bold text-govblue uppercase tracking-wider block">
              {analytics ? 'Authorized complaint analytics' : 'Demonstration fixture statistics'}
            </span>
            <h2 className="heading text-xl text-slate-900 font-bold mt-1">
              {analytics ? 'Average rules based priority' : 'Average sample priority'}
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              {analytics ? 'Calculated by MongoDB over your authorized complaint scope.' : 'Calculated from the bundled illustrative reports only.'}
            </p>

            <div className="my-6 flex flex-col items-center justify-center">
              <Gauge score={averageUrgency} />
            </div>

            <div className="space-y-2 text-xs border-t border-slate-200 pt-4">
              <div className="flex justify-between font-mono">
                <span className="text-slate-600">Priority scale:</span>
                <strong className="text-slate-900">0–100 rules score</strong>
              </div>
              <div className="flex justify-between font-mono">
                <span className="text-slate-600">Prototype target completion:</span>
                <strong className="text-emerald-700 font-bold">{analytics ? `${resolutionRate}% resolved` : 'Demo only'}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Category Distribution */}
        <div className="rounded-xl border border-slate-300 bg-white p-6 sm:p-7 shadow-sm">
          <span className="font-mono text-xs font-bold text-govblue uppercase tracking-wider block">
            Infrastructure Classification
          </span>
          <h2 className="heading text-xl text-slate-900 font-bold mt-1">
            Grievance Distribution by Defect Type
          </h2>
          <p className="text-xs text-slate-600 mt-1 mb-6">
            {analytics ? 'Category counts from MongoDB aggregation.' : 'Category counts from bundled demo reports.'}
          </p>

          <div className="space-y-4 text-xs">
            {Object.entries(categoryCounts).map(([cat, count]) => {
              const pct = Math.round((count / (total || 1)) * 100)
              return (
                <div key={cat} className="space-y-1">
                  <div className="flex justify-between font-medium">
                    <span className="text-slate-800 font-bold">{cat}</span>
                    <span className="font-mono text-slate-500">{count} Dockets ({pct}%)</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden border border-slate-200">
                    <div
                      className="h-full rounded-full bg-civic"
                      style={{ width: `${(count / max) * 100}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {analytics&&<section className="panel p-6"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="font-mono text-xs uppercase text-civic font-bold">MongoDB aggregation</p><h2 className="heading mt-1 text-xl font-bold">Ward-level complaint performance</h2></div><p className="text-xs text-slate-500">{user.role==='officer'?'Restricted to your department and ward':'Platform overview'}</p></div><div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="py-2 pr-4">Ward</th><th className="py-2 pr-4">Total</th><th className="py-2 pr-4">Open</th><th className="py-2 pr-4">Resolved</th><th className="py-2">Average resolution</th></tr></thead><tbody>{analytics.wards.map(row=><tr key={row._id||'none'} className="border-b border-slate-100"><td className="py-2 pr-4">{row._id||'Ward unspecified'}</td><td className="py-2 pr-4">{row.total}</td><td className="py-2 pr-4">{row.open}</td><td className="py-2 pr-4">{row.resolved}</td><td className="py-2">{row.avgResolutionMs?`${(row.avgResolutionMs/3600000).toFixed(1)} h`:'—'}</td></tr>)}</tbody></table></div></section>}

      {/* Prototype category target table */}
      <div className="rounded-xl border border-slate-300 bg-white p-6 sm:p-8 shadow-sm my-8">
        <h2 className="heading text-xl font-bold text-slate-900 mb-2">
          Category based example targets
        </h2>
        <p className="text-xs text-slate-600 mb-6">
          Example prototype target windows only. They are not official BBMP service commitments or legal guarantees.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 font-mono uppercase text-[11px] border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-bold">Complaint category</th>
                <th className="py-3 px-4 font-bold">Example prototype target</th>
                <th className="py-3 px-4 font-bold">Suggested department</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {slas.map((s, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-bold text-slate-900">{s.service}</td>
                  <td className="py-3 px-4 font-mono font-bold text-govblue">{s.timeframe}</td>
                  <td className="py-3 px-4 text-slate-600 font-medium">{s.department}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  )
}
