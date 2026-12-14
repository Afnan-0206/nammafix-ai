import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import MobileBottomNav from './components/MobileBottomNav'
import LoadingScreen from './components/LoadingScreen'
import PresentationMode from './components/PresentationMode'
import Onboarding from './components/Onboarding'
import InstallPrompt from './components/InstallPrompt'
import { useToast } from './components/Toast'
import Home from './pages/Home'
import ReportIssue from './pages/ReportIssue'
import Dashboard from './pages/Dashboard'
import IssueDetail from './pages/IssueDetail'
import Impact from './pages/Impact'
import Leaderboard from './pages/Leaderboard'
import { initialIssues } from './data/initialIssues'
import { api } from './services/api'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import MyReports from './pages/MyReports'
import AdminDashboard from './pages/AdminDashboard'
import OfficerDashboard from './pages/OfficerDashboard'

export default function App() { 
  const [issues, setIssues] = useState(initialIssues.map((item) => ({ ...item, isDemoData: true })));
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const { showToast } = useToast();

  useEffect(() => { api('/issues?limit=50').then(({ items }) => setIssues((current) => [...items.map((item) => ({ ...item, id: item.issueId, location: item.location?.address || '', image: item.images?.[0]?.url, urgencyScore: item.priorityScore || 0, verifications: 0 })), ...current.filter((item) => item.isDemoData)] )).catch(() => {}) }, [])

  useEffect(() => { 
    const sections = [...document.querySelectorAll('#main-content main > section')]; 
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; 
    if (reduced || !('IntersectionObserver' in window)) { 
      sections.forEach((section) => section.classList.add('is-visible')); 
      return undefined 
    } 
    sections.forEach((section, index) => { 
      section.classList.add('reveal-section'); 
      section.style.transitionDelay = `${index * 60}ms` 
    }); 
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => { 
      if (entry.isIntersecting) { 
        entry.target.classList.add('is-visible'); 
        observer.unobserve(entry.target) 
      } 
    }), { threshold: .15, rootMargin: '0px 0px -50px 0px' }); 
    sections.forEach((section) => observer.observe(section)); 
    return () => observer.disconnect() 
  }, [location.pathname]); 

  const createIssue = (issue) => { setIssues((current) => [issue, ...current]); showToast({ type: 'success', title: 'Report filed', body: `${issue.id} was saved to your account.` }) };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {loading && <LoadingScreen onDone={() => setLoading(false)} />}
      <Navbar />
      <PresentationMode />
      <Onboarding />
      <InstallPrompt />
      <div id="main-content" className="page-enter" key={location.pathname}>
        <Routes>
          <Route path="/" element={<Home issues={issues} />} />
          <Route path="/report" element={<ProtectedRoute roles={['citizen']}><ReportIssue onCreate={createIssue} issues={issues} /></ProtectedRoute>} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/my-reports" element={<ProtectedRoute roles={['citizen']}><MyReports /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/dashboard" element={<Dashboard issues={issues} />} />
          <Route path="/issues/:issueId" element={<IssueDetail issues={issues} />} />
          <Route path="/authority" element={<ProtectedRoute roles={['officer','admin']}><OfficerDashboard /></ProtectedRoute>} />
          <Route path="/impact" element={<Impact issues={issues} />} />
          <Route path="/leaderboard" element={<Leaderboard issues={issues} />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
          <Route path="/404" element={<NotFound />} />
        </Routes>
      </div>
      <MobileBottomNav />

      <footer className="mt-16 border-t border-slate-200 bg-white text-slate-600">
        <div className="shell py-8 text-sm">
          <p className="font-display font-bold text-slate-900">NammaFix AI — Bengaluru Civic Grievance Management Platform</p>
          <p className="mt-2 max-w-3xl text-xs leading-relaxed">Student-built academic prototype. Not affiliated with BBMP or any government authority. Complaint records and operational statistics may include demonstration data.</p>
        </div>
      </footer>
    </div>
  )
}

function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-items-center px-4 text-center bg-slate-50 py-16">
      <div className="max-w-md p-8 bg-white border border-slate-300 rounded-xl shadow-sm">
        <p className="font-mono text-5xl font-black text-slate-300">404</p>
        <h1 className="heading mt-4 text-2xl font-bold text-slate-900">Public Record Not Found</h1>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          The civic docket or municipal portal page you are looking for has not been registered or has been archived.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a className="btn-primary text-xs font-bold" href="/">Return to Home</a>
          <a className="btn-secondary text-xs font-bold" href="/report">File New Grievance</a>
        </div>
      </div>
    </main>
  )
}
