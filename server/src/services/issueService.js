import mongoose from 'mongoose'
import IssueEvent from '../models/IssueEvent.js'
const transitions = { Reported: ['Verified'], Verified: ['Assigned'], Assigned: ['In Progress'], 'In Progress': ['Resolved'], Resolved: ['Citizen Confirmation', 'Reopened'], 'Citizen Confirmation': [], Reopened: ['In Progress'] }
export function assertTransition(current, next, actor) {
  if (!transitions[current]?.includes(next)) { const error = new Error(`Cannot change status from ${current} to ${next}`); error.status = 409; throw error }
  if (actor.role === 'citizen' && next !== 'Reopened' && next !== 'Citizen Confirmation') { const error = new Error('Citizens cannot set this status'); error.status = 403; throw error }
}
export async function recordEvent(issue, actor, action, message, previousStatus, newStatus, attachments = [], session = null) {
  const event = { issue: issue._id, actor: actor?._id, actorRole: actor?.role || 'system', action, message, previousStatus, newStatus, attachments }
  if (session) return (await IssueEvent.create([event], { session }))[0]
  return IssueEvent.create(event)
}


/** Save issue and its audit event atomically. Existing documents carry the
 * observed __v; force an increment for progress-only events as well. */
export async function saveIssueWithEvent(issue, actor, action, message, previousStatus, newStatus, attachments = []) {
  try {
    return await mongoose.connection.transaction(async (session) => {
      // Optimistic concurrency applies to the version read before this transaction.
      // It prevents a transaction retry from replacing a newer transition.
      if (!issue.isNew) {
        issue.$where = { status: previousStatus }
        issue.increment()
      }
      await issue.save({ session })
      return recordEvent(issue, actor, action, message, previousStatus, newStatus, attachments, session)
    })
  } catch (error) {
    // A driver may not know whether a remote commit succeeded. Never delete
    // potentially referenced evidence in that case; reconcile the request first.
    if (!error.hasErrorLabel?.('UnknownTransactionCommitResult') && attachments.length) {
      const { cleanupFiles } = await import('../middleware/upload.js')
      await cleanupFiles(attachments)
    }
    throw error
  } finally {
    issue.$session(null)
    delete issue.$where
  }
}
