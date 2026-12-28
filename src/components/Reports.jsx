import { useState } from 'react'
import {
  ArrowUpRight,
  MapPin,
  Search,
  Wrench,
  X,
  LayoutGrid,
  List,
  Construction,
  Trash2,
  Lightbulb,
  Droplets,
  Waves,
  Layers,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { samples, categories } from '../data/samples'

const shortcuts = [
  [Layers, 'All'],
  [Construction, 'Roads'],
  [Trash2, 'Waste'],
  [Lightbulb, 'Lighting'],
  [Droplets, 'Water'],
  [Waves, 'Drainage'],
]
export const statusLabel = (s) => (s === 'Citizen Confirmation' ? 'Confirmed' : s)
export function Status({ value }) {
  return (
    <span className="status" data-state={value}>
      {statusLabel(value)}
    </span>
  )
}
export const dateText = (date) =>
  new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export default function Reports({ items, home, mine, sample, error, retry }) {
  const [compact, setCompact] = useState(false)
  const [search, setSearch] = useState(() =>
    home || mine ? '' : new URLSearchParams(window.location.search).get('q') || '',
  )
  const [filter, setFilter] = useState('')
  const [category, setCategory] = useState('')
  const filtered = items.filter(
    (item) =>
      (!filter || filter === item.status) &&
      (!category || category === item.category) &&
      [item.title, item.ward, item.issueId, item.category, item.location?.address]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  )
  const Heading = home ? 'h2' : 'h1'
  return (
    <section className="reports">
      <div className="row">
        <Heading>{mine ? 'My reports' : home ? 'Around Bengaluru' : 'City reports'}</Heading>
        {home ? (
          <Link className="textlink" to="/dashboard">
            View all <ArrowUpRight size={18} />
          </Link>
        ) : (
          mine && (
            <Link className="btn-primary" to="/report">
              New report
              <ArrowUpRight size={18} />
            </Link>
          )
        )}
      </div>
      {!home && (
        <p className="hint mt-2">
          {items.length} {mine ? 'submitted by you' : 'public reports'} ·{' '}
          {items.filter((i) => !['Resolved', 'Citizen Confirmation'].includes(i.status)).length} open
        </p>
      )}
      {sample && <p className="hint">Sample reports · For illustration only</p>}
      {error && (
        <p className="alert" role="alert">
          {error}{' '}
          <button className="underline" onClick={retry}>
            Retry
          </button>
        </p>
      )}
      {!home && (
        <div className="filters">
          <label className="search">
            <Search size={18} />
            <input
              placeholder="Search title, area or report ID"
              aria-label="Search reports"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button aria-label="Clear search" onClick={() => setSearch('')}>
                <X size={18} />
              </button>
            )}
          </label>
          <select
            className="input"
            aria-label="Status"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All statuses</option>
            {[
              'Reported',
              'Verified',
              'Assigned',
              'In Progress',
              'Resolved',
              'Citizen Confirmation',
              'Reopened',
            ].map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
          <select
            className="input"
            aria-label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      )}
      <div className="browse-tools">
        {home ? (
          <div className="quick-filters" role="group" aria-label="Filter by issue">
            {shortcuts.map(([Icon, label], i) => {
              const key = i === 0 ? '' : categories[i - 1]
              return (
                <button key={label} aria-pressed={category === key} onClick={() => setCategory(key)}>
                  <Icon size={16} />
                  {label}
                </button>
              )
            })}
          </div>
        ) : (
          <span className="hint" role="status">
            {filtered.length} matching {filtered.length === 1 ? 'report' : 'reports'}
          </span>
        )}
        <div className="switch-view" role="group" aria-label="Report layout">
          <button
            aria-label="Grid view"
            title="Grid view"
            aria-pressed={!compact}
            onClick={() => setCompact(false)}
          >
            <LayoutGrid size={17} />
          </button>
          <button
            aria-label="List view"
            title="List view"
            aria-pressed={compact}
            onClick={() => setCompact(true)}
          >
            <List size={19} />
          </button>
        </div>
      </div>
      <div className={compact ? 'cards compact' : 'cards'}>
        {filtered.slice(0, home ? 3 : undefined).map((item) => {
          const categoryIndex = categories.indexOf(item.category)
          const Icon = categoryIndex >= 0 && categoryIndex < 5 ? shortcuts[categoryIndex + 1][0] : Wrench
          const photo =
            item.images?.[0]?.url || samples.find((s) => s.issueId === item.issueId)?.images[0].url
          return (
            <Link className="report-card" to={'/issues/' + item.issueId} key={item.issueId}>
              <div className="picture" data-category={categoryIndex}>
                {photo ? (
                  <img loading="lazy" src={photo} alt="" />
                ) : (
                  <div className="issue-motif">
                    <Icon size={48} strokeWidth={1.5} />
                  </div>
                )}
                <Status value={item.status} />
              </div>
              <div className="report-info">
                <div className="row small">
                  <span>
                    <MapPin size={15} />
                    {item.ward || 'Bengaluru'}
                  </span>
                  {dateText(item.createdAt)}
                </div>
                <h3>{item.title}</h3>
                <p className="hint">
                  {item.issueId} · {item.category}
                </p>
              </div>
              <ArrowUpRight className="card-arrow" size={18} />
            </Link>
          )
        })}
      </div>
      {!filtered.length && !error && (
        <div className="panel mt-6 p-8 text-center">
          {items.length ? (
            <button
              onClick={() => {
                setCategory('')
                setSearch('')
                setFilter('')
              }}
            >
              No matches. <u>Clear filters</u>
            </button>
          ) : (
            'No reports yet.'
          )}
        </div>
      )}
    </section>
  )
}
