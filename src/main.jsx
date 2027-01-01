import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import BrowserPrototype from './BrowserPrototype'

import { AuthProvider } from './context/AuthContext'
import './index.css'
// Public hosting is always frontend-only, even if an API URL was set by mistake.
// Local development and the isolated meetup demo retain the real API.
const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
const browserPrototype = !loopback || import.meta.env.VITE_BROWSER_PROTOTYPE === '1'
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      {browserPrototype ? <BrowserPrototype /> : <AuthProvider><App /></AuthProvider>}
    </BrowserRouter>
  </React.StrictMode>,
)
