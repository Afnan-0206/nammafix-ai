import IssueEvent from '../models/IssueEvent.js'
const transitions = { Reported: ['Verified'], Verified: ['Assigned'], Assigned: ['In Progress'], 'In Progress': ['Resolved'], Resolved: ['Citizen Confirmation', 'Reopened'], 'Citizen Confirmation': [], Reopened: ['In Progress'] }
export function assertTransition(current, next, actor) {
  if (!transitions[current]?.includes(next)) { const error = new Error(`Cannot change status from ${current} to ${next}`); error.status = 409; throw error }
  if (actor.role === 'citizen' && next !== 'Reopened' && next !== 'Citizen Confirmation') { const error = new Error('Citizens cannot set this status'); error.status = 403; throw error }
}
export async function recordEvent(issue, actor, action, message, previousStatus, newStatus, attachments = []) {
  return IssueEvent.create({ issue: issue._id, actor: actor?._id, actorRole: actor?.role || 'system', action, message, previousStatus, newStatus, attachments })
}
