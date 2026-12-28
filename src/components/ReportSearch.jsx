import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Search, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function ReportSearch() {
  const dialog = useRef(null)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const open = () => dialog.current?.showModal()
  useEffect(() => {
    function onKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        open()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  function submit(e) {
    e.preventDefault()
    const term = query.trim()
    if (!term) return
    dialog.current.close()
    navigate(
      /^NF-(?:\d{4}|SAMPLE)-\d+$/i.test(term)
        ? '/issues/' + term.toUpperCase()
        : '/dashboard?q=' + encodeURIComponent(term),
    )
    setQuery('')
  }
  return (
    <>
      <button
        className="open-search"
        aria-label="Find a report"
        title="Find a report (Ctrl + K)"
        onClick={open}
      >
        <Search size={19} />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="find-title"
        className="lookup"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
      >
        <form onSubmit={submit}>
          <div className="row">
            <h2 id="find-title">Find a report</h2>
            <button type="button" aria-label="Close search" onClick={() => dialog.current.close()}>
              <X />
            </button>
          </div>
          <label>
            Report ID, title or area
            <input
              className="input"
              autoFocus
              placeholder="Try Whitefield or NF-SAMPLE-101"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={120}
            />
          </label>
          <button disabled={!query.trim()} className="btn-primary">
            Search reports <ArrowRight size={17} />
          </button>
        </form>
      </dialog>
    </>
  )
}
