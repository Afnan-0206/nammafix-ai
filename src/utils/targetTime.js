const units = [
  ['day', 86400000],
  ['hour', 3600000],
  ['minute', 60000],
]

export function targetTime(value, now = Date.now(), status, resolvedAt) {
  if (value == null) return null
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return null

  let difference = date.getTime() - now
  const isResolved = ['Resolved', 'Citizen Confirmation'].includes(status)
  const completionTime =
    resolvedAt == null || resolvedAt === ''
      ? NaN
      : new Date(resolvedAt).getTime()
  const hasResolutionTime = isResolved && Number.isFinite(completionTime)
  const resolutionWithoutTime = isResolved && !hasResolutionTime
  if (hasResolutionTime) {
    difference = date.getTime() - completionTime
  }
  const nearTarget = Math.abs(difference) < 60000
  const [unit, milliseconds] =
    units.find(([, length]) => Math.abs(difference) >= length) || units[2]
  const amount = Math.max(1, Math.ceil(Math.abs(difference) / milliseconds))
  const interval = `${amount} ${unit}${amount === 1 ? '' : 's'}`
  return {
    date: new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    }).format(date),
    overdue: !resolutionWithoutTime && !nearTarget && difference < 0,
    relative: resolutionWithoutTime
      ? 'Resolution time unavailable'
      : hasResolutionTime
        ? difference < 0
          ? `Resolved ${interval} after target`
          : 'Resolved within target'
        : nearTarget
          ? difference < 0
            ? 'Just overdue'
            : 'Due now'
          : difference < 0
            ? `Overdue by ${interval}`
            : `Due in ${interval}`,
  }
}
