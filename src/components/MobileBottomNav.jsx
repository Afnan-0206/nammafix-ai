import { BarChart3, FilePlus2, Home, LayoutDashboard, Menu, ShieldCheck, Trophy, X, UserRound, Settings } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function MobileBottomNav() {
  const [moreOpen, setMoreOpen] = useState(false)
  const { user } = useAuth()
  const mainTabs = [[Home, 'Home', '/'], [LayoutDashboard, 'Registry', '/dashboard']]
  if (user?.role === 'citizen') mainTabs.splice(1, 0, [FilePlus2, 'File', '/report'])
  if (user && ['officer','admin'].includes(user.role)) mainTabs.push([ShieldCheck, 'Workspace', user.role==='admin'?'/admin':'/authority'])
  const moreTabs = [[BarChart3, 'Impact', '/impact'], [Trophy, 'Demo leaderboard', '/leaderboard']]
  if (user?.role === 'citizen') moreTabs.push([UserRound,'My reports','/my-reports'])
  if (user?.role === 'admin') moreTabs.push([Settings,'Admin dashboard','/admin'])

  return (
    <>
      <nav style={{ gridTemplateColumns: `repeat(${mainTabs.length + 1}, minmax(0, 1fr))` }} className="fixed bottom-0 left-0 right-0 z-40 sm:hidden bg-white border-t border-slate-300 grid h-14 items-center px-1 shadow-lg">
        {mainTabs.map(([Icon, label, path]) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold font-display ${
                isActive ? 'text-civic' : 'text-slate-500 hover:text-slate-800'
              }`
            }
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}

        <button
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold font-display text-slate-500 hover:text-slate-800"
          onClick={() => setMoreOpen(true)}
          aria-label="Open more navigation"
        >
          <Menu size={18} />
          <span>More</span>
        </button>
      </nav>

      {moreOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-end sm:hidden"
          onMouseDown={() => setMoreOpen(false)}
        >
          <section
            className="w-full bg-white rounded-t-2xl p-5 border-t border-slate-300 shadow-2xl space-y-3"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="font-display font-bold text-sm text-slate-900">Additional Public Services</span>
              <button
                onClick={() => setMoreOpen(false)}
                className="p-1 rounded text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid gap-1">
              {moreTabs.map(([Icon, label, path]) => (
                <NavLink
                  key={path}
                  to={path}
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-3 p-3 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  <Icon size={16} className="text-govblue" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          </section>
        </div>
      )}
    </>
  )
}
