import { Menu, X, LogOut } from 'lucide-react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const links = [['Home','/'],['Public registry','/dashboard'],['Impact','/impact']]
  if (user?.role === 'citizen') links.push(['Report issue','/report'],['My reports','/my-reports'])
  if (user?.role === 'officer') links.push(['Officer workspace','/authority'])
  if (user?.role === 'admin') links.push(['Admin dashboard','/admin'],['Officer workspace','/authority'])
  const navClass = ({isActive}) => `rounded-md px-3 py-2 text-xs font-bold transition ${isActive?'bg-civic text-white':'text-slate-700 hover:bg-slate-100'}`
  const signOut = async () => { await logout(); navigate('/') }
  return <header className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-sm"><div className="shell flex h-16 items-center justify-between gap-4"><Link to="/" className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-lg bg-civic text-xl font-black text-white">N</span><span><span className="block font-display text-base font-black tracking-tight text-civic">NammaFix <span className="text-govblue">AI</span></span><span className="text-[10px] text-slate-500">Bengaluru civic prototype</span></span></Link><nav aria-label="Primary navigation" className="hidden items-center gap-1 min-[1000px]:flex">{links.map(([label,path])=><NavLink key={path} to={path} className={navClass}>{label}</NavLink>)}</nav><div className="flex items-center gap-2">{user?<><span className="hidden text-xs text-slate-600 sm:inline">{user.name} · {user.role}</span><button onClick={signOut} className="btn-secondary !px-3 !py-2 text-xs"><LogOut size={14}/> Sign out</button></>:<><Link to="/login" className="btn-secondary !px-3 !py-2 text-xs">Sign in</Link><Link to="/register" className="btn-primary !px-3 !py-2 text-xs">Register</Link></>}<button type="button" className="rounded-lg border border-slate-200 p-2 text-slate-700 min-[1000px]:hidden" onClick={()=>setOpen(!open)} aria-label="Toggle navigation" aria-expanded={open}>{open?<X size={20}/>:<Menu size={20}/>}</button></div></div>{open&&<nav aria-label="Mobile navigation" className="grid gap-1 border-t border-slate-200 bg-white p-3 min-[1000px]:hidden">{links.map(([label,path])=><NavLink key={path} to={path} onClick={()=>setOpen(false)} className={navClass}>{label}</NavLink>)}{user?.role==='citizen'&&<NavLink to="/my-reports" onClick={()=>setOpen(false)} className={navClass}>My reports</NavLink>}</nav>}</header>
}
