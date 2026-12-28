import { Clock3 } from 'lucide-react'
import { targetTime } from '../utils/targetTime'

export default function TargetTime({ value, status, resolvedAt }) {
  const target = targetTime(value, Date.now(), status, resolvedAt)
  if (!target) return null
  return (
    <div className={target.overdue ? 'target-time overdue' : 'target-time'}>
      <Clock3 size={19} aria-hidden="true" />
      <div>
        <span>Indicative target · Bengaluru time</span>
        <time dateTime={new Date(value).toISOString()}>{target.date}</time>
        <strong aria-live="polite">{target.relative}</strong>
      </div>
    </div>
  )
}
