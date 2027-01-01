import { Check, Copy, Printer } from 'lucide-react'
import { useState } from 'react'

const stages = ['Reported', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Citizen Confirmation']
const labels = ['Filed', 'Verified', 'Assigned', 'Repair', 'Review', 'Closed']
const updates = {
  Reported: 'The report is waiting for verification.',
  Verified: 'An administrator can now assign an officer.',
  Assigned: 'The assigned officer can now start the repair.',
  'In Progress': 'The officer needs to submit a repair note and photo.',
  Resolved: 'The repair is ready for the resident to review.',
  Reopened: 'The resident requested more work. The officer can resume the repair.',
  'Citizen Confirmation': 'The resident confirmed the repair. This report is closed.',
}

export default function Progress({ issue, prototype = false }) {
  const [copied, setCopied] = useState('')
  const reopened = issue.status === 'Reopened'
  const current = reopened ? 3 : stages.indexOf(issue.status)
  const closed = current === stages.length - 1
  async function copy() {
    try {
      await navigator.clipboard.writeText(issue.issueId)
      setCopied('ID copied')
    } catch {
      setCopied('Select the ID above to copy it manually.')
    }
  }
  return (
    <section aria-label="Report progress" className="journey">
      <ol>
        {stages.map((stage, i) => {
          const done = i < current || closed
          return (
            <li
              key={stage}
              className={done ? 'done' : i === current ? 'now' : ''}
              aria-current={i === current ? 'step' : undefined}
            >
              <span>{done ? <Check size={15} strokeWidth={3} /> : i + 1}</span>
              {labels[i]}
            </li>
          )
        })}
      </ol>
      <p role="status">{prototype && issue.status === 'In Progress' ? 'The demo officer can record a sample repair note.' : updates[issue.status]}</p>
      <div className="flex flex-wrap gap-5 mt-3 items-center print:hidden">
        <button className="textlink" onClick={copy}>
          <Copy size={15} />
          Copy ID
        </button>
        <button className="textlink" onClick={() => window.print()}>
          <Printer size={15} />
          Print report
        </button>
        <span role="status" className="hint">
          {copied}
        </span>
      </div>
    </section>
  )
}
