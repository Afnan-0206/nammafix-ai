import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, MapPin, Menu, Plus, X } from 'lucide-react'
import Cityscape from './components/Cityscape'
import Reports, { Status, dateText } from './components/Reports'
import ReportSearch from './components/ReportSearch'
import Progress from './components/Progress'
import { categories } from './data/samples'
import { allowedAction, createReport, emptyDraft, loadReports, saveReports, seedReports, updateReport } from './data/prototypeStore'

function getStoredReports() {
  try { return loadReports(window.localStorage) } catch { return seedReports() }
}
function Header({role, setRole}) {
  const [open,setOpen]=useState(false)
  const location=useLocation()
  useEffect(()=>setOpen(false),[location.pathname])
  return <header><div className="shell topbar">
    <Link className="brand" to="/"><img src="/nammafix.svg" width="190" height="35" alt="NammaFix"/></Link>
    <nav className={open?'expanded':''} aria-label="Main navigation">
      <NavLink to="/" end>Home</NavLink><NavLink to="/dashboard">City reports</NavLink><NavLink to="/my-reports">My reports</NavLink><NavLink to="/authority">Work queue</NavLink>
    </nav>
    <div className="actions"><ReportSearch/><select className="demo" aria-label="Demo role" value={role} onChange={e=>setRole(e.target.value)}>
      <option value="resident">Demo · Resident</option><option value="administrator">Demo · Admin</option><option value="officer">Demo · Officer</option>
    </select><button className="hamburger" aria-label="Menu" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></div>
  </div></header>
}
function Home({rows}) {
  return <main className="shell"><section className="hero"><div className="hero-copy">
    <p className="kicker"><MapPin size={16}/> Bengaluru <span lang="kn">ಬೆಂಗಳೂರು</span></p><h1>Our city.<br/><em>Our fix.</em></h1>
    <p className="intro">Try reporting a neighbourhood issue, following a sample repair and confirming its resolution.</p>
    <div className="ctas"><Link className="btn-primary" to="/report"><Plus size={20}/> Create demo report</Link><Link className="textlink" to="/dashboard">Explore reports <ArrowRight size={18}/></Link></div>
  </div><div className="art"><Cityscape evening={false}/></div></section>
  <Reports home sample items={rows}/></main>
}
function NewReport({rows,onCreate,setRole}) {
  const [draft,setDraft]=useState({...emptyDraft,useIllustration:false})
  const [error,setError]=useState('')
  const navigate=useNavigate()
  function submit(e) {
    e.preventDefault(); setError('')
    try { const report=createReport(rows,draft); onCreate(report); setRole('resident'); navigate('/issues/'+report.issueId,{state:{created:true}}) } catch(err) {setError(err.message)}
  }
  const field=(key)=>({value:draft[key],onChange:e=>setDraft({...draft,[key]:e.target.value})})
  return <main className="shell narrow"><Link className="textlink" to="/dashboard">← City reports</Link><h1 className="mt-6">Create a demo report</h1>
    <p className="hint mt-3">Use fictional information. Nothing is sent to an authority or a server.</p>
    <form className="panel p-6 mt-6 space-y-5" onSubmit={submit}>
      <button type="button" className="btn-secondary" onClick={()=>setDraft({title:'Pothole near the demo market',description:'A fictional pothole needs inspection near a sample market crossing.',category:categories[0],ward:'Whitefield',useIllustration:true})}>Use a sample report</button>
      <label>Issue title<input className="input" {...field('title')} required minLength={5} maxLength={120} placeholder="E.g. Pothole at a crossing"/></label>
      <label>Category<select className="input" {...field('category')}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
      <label>Neighbourhood<input className="input" {...field('ward')} required minLength={3} maxLength={80} placeholder="E.g. Whitefield"/></label>
      <label>Description<textarea className="input" {...field('description')} required minLength={15} maxLength={1000} rows={5} placeholder="Describe the fictional issue"/></label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={draft.useIllustration} onChange={e=>setDraft({...draft,useIllustration:e.target.checked})}/> Attach a bundled illustration (if available)</label>
      <p className="hint">No real photos, accounts, personal information or government submissions.</p>{error&&<p className="alert" role="alert">{error}</p>}
      <button className="btn-primary" type="submit">Create demo report <ArrowRight size={18}/></button>
    </form></main>
}
function Detail({rows, role, change}) {
  const {issueId}=useParams(), {state}=useLocation()
  const report=rows.find(r=>r.issueId===issueId)
  const [note,setNote]=useState('')
  const [error,setError]=useState('')
  useEffect(()=>{setNote('');setError('')},[issueId,role])
  if(!report) return <main className="shell narrow"><h1>Demo report not found</h1><p className="mt-3">Reports created on another browser won't appear here.</p><Link className="btn-primary mt-5" to="/dashboard">Browse reports</Link></main>
  const action=allowedAction(role,report)
  const mayReopen=role==='resident'&&report.status==='Resolved'
  function act(target){setError('');try{change(report.issueId,role,target,note);setNote('')}catch(e){setError(e.message)}}
  return <main className="shell narrow record space-y-5">
    <Link className="textlink" to="/dashboard">← City reports</Link>
    {state?.created&&<p role="status" className="notice">Demo report added to your browser. Reference: <b>{report.issueId}</b></p>}
    <div className="row"><p className="hint">Demo · {report.issueId} · {dateText(report.createdAt)}</p><Status value={report.status}/></div>
    <h1>{report.title}</h1><p>{report.ward}, Bengaluru</p><Progress issue={report} prototype/>
    {report.images?.[0]?.url&&<figure><img className="max-h-96 rounded-xl" src={report.images[0].url} alt="Bundled civic issue illustration"/><figcaption className="hint">Sample illustration, not actual evidence.</figcaption></figure>}
    <section className="panel p-5 space-y-3"><h2>Report details</h2><p>{report.description}</p><p><b>Category:</b> {report.category}</p><p><b>Demo department:</b> {report.department}</p></section>
    <section className="panel p-5 space-y-3"><h2>Demo workflow</h2><p className="hint">Current role: {role}. Switch roles from the header to try each stage.</p>
      {(action?.[0]==='Resolved'||mayReopen)&&<label>{mayReopen?'Reopen reason (required to reopen)':'Sample repair note'}<textarea className="input" maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label>}
      {error&&<p role="alert" className="alert">{error}</p>}
      <div className="flex flex-wrap gap-3">{action&&<button className="btn-primary" onClick={()=>act(action[0])}>{action[1]}</button>}{mayReopen&&<button className="btn-secondary" onClick={()=>act('Reopened')}>Reopen demo report</button>}</div>
      {!action&&<p className="hint">No status action for this role. Switch to the appropriate demo role.</p>}
    </section>
    <section><h2 className="mb-5">Demo report history</h2><ol>{report.history.map((event,i)=><li className="history" key={i}><b>{event.message}</b><p className="hint">{event.role} · {new Date(event.date).toLocaleString('en-IN')}</p></li>)}</ol></section>
  </main>
}
function WorkQueue({rows,role,setRole}) {
  const actionable=rows.filter(r=>allowedAction(role,r))
  return <main className="shell py-10"><div className="row"><div><h1>Demo work queue</h1><p className="hint mt-2">Switch role and open a report to simulate the next step.</p></div><select className="input max-w-56" aria-label="Queue role" value={role} onChange={e=>setRole(e.target.value)}><option value="resident">Resident</option><option value="administrator">Administrator</option><option value="officer">Officer</option></select></div>
    <div className="grid gap-4 mt-6 sm:grid-cols-3">{[['All demo reports',rows.length],['Actionable',actionable.length],['Closed',rows.filter(r=>r.status==='Citizen Confirmation').length]].map(([label,count])=><div className="panel p-5" key={label}><p className="hint">{label}</p><strong className="text-3xl">{count}</strong></div>)}</div>
    <div className="grid gap-3 mt-6">{actionable.map(r=><Link className="panel p-4 row" key={r.issueId} to={'/issues/'+r.issueId}><div><b>{r.title}</b><p className="hint">{r.issueId} · {allowedAction(role,r)[1]}</p></div><Status value={r.status}/></Link>)}</div>
    {!actionable.length&&<p className="notice mt-5">No actions for this demo role right now. Switch roles or create a report.</p>}
  </main>
}
export default function BrowserPrototype() {
  const location=useLocation()
  const [rows,setRows]=useState(getStoredReports)
  const [role,setRole]=useState('resident')
  const [persisted,setPersisted]=useState(true)
  const [resetPending,setResetPending]=useState(false)
  useEffect(()=>{try{setPersisted(saveReports(window.localStorage,rows))}catch{setPersisted(false)}},[rows])
  const sorted=[...rows].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt))
  function onCreate(report){setRows(prev=>[report,...prev])}
  function change(id,selectedRole,target,note){const current=rows.find(r=>r.issueId===id);if(!current)throw new Error('Demo report not found');const updated=updateReport(current,selectedRole,target,note);setRows(prev=>prev.map(r=>r.issueId===id?updated:r))}
  return <><Header role={role} setRole={setRole}/><div className="shell mt-4"><p className="notice"><b>Interactive prototype.</b> Illustrative reports only. Changes stay in this browser; no backend, government service, or real reporting.</p>{!persisted&&<p role="alert" className="alert mt-3">Browser storage is unavailable. Changes work for this visit but will be lost on refresh.</p>}</div>
  <div className="content"><Routes>
    <Route path="/" element={<Home rows={sorted}/>}/>
    <Route path="/dashboard" element={<main className="shell"><Reports key={location.search} sample items={sorted}/></main>}/>
    <Route path="/my-reports" element={<main className="shell"><Reports mine sample items={sorted.filter(r=>r.createdByDemo)}/></main>}/>
    <Route path="/report" element={<NewReport rows={rows} onCreate={onCreate} setRole={setRole}/>}/>
    <Route path="/issues/:issueId" element={<Detail rows={rows} role={role} change={change}/>}/>
    <Route path="/authority" element={<WorkQueue rows={sorted} role={role} setRole={setRole}/>}/>
    <Route path="/admin" element={<WorkQueue rows={sorted} role={role} setRole={setRole}/>}/>
    <Route path="/login" element={<Navigate to="/authority" replace/>}/><Route path="/register" element={<Navigate to="/report" replace/>}/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes></div>
  <footer className="shell"><div className="row"><span>Independent student prototype · No government affiliation · Local demo data only</span>
  {!resetPending?<button className="textlink" onClick={()=>setResetPending(true)}>Reset demo</button>:<div className="flex flex-wrap gap-3"><span>Remove your browser's demo reports?</span><button className="textlink" onClick={()=>{setRows(seedReports());setRole('resident');setResetPending(false)}}>Confirm reset</button><button className="textlink" onClick={()=>setResetPending(false)}>Cancel</button></div>}</div></footer></>
}
