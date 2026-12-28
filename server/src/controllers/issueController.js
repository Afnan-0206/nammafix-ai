import { z } from 'zod'
import Issue from '../models/Issue.js'
import { DEPARTMENTS } from '../models/Issue.js'
import IssueEvent from '../models/IssueEvent.js'
import User from '../models/User.js'
import { ok, fail } from '../utils/apiResponse.js'
import { generateIssueId } from '../utils/generateIssueId.js'
import { findDuplicates } from '../services/duplicateDetection.js'
import { triageIssue } from '../services/triageService.js'
import { assertTransition, recordEvent } from '../services/issueService.js'
import { persistFiles } from '../middleware/upload.js'

const CATEGORIES = ['Pothole / Road Damage','Garbage / Waste','Broken Streetlight','Water Leakage','Drainage Issue','Public Infrastructure Damage','Other']
const createSchema = z.object({ title: z.string().trim().min(5).max(120), description: z.string().trim().min(15).max(3000), category: z.enum(CATEGORIES).optional(), location: z.string().trim().min(3).max(500), ward: z.string().max(120).optional(), zone: z.string().max(120).optional(), latitude: z.coerce.number().min(-90).max(90).optional(), longitude: z.coerce.number().min(-180).max(180).optional(), hasImage: z.coerce.boolean().optional() })
const populate = (query) => query.populate('reporter', 'name').populate('assignedOfficer', 'name department ward')
const isAdmin = (user) => user?.role === 'admin'
const refId = (value) => value?._id?.toString() || value?.toString?.()
const canAccess = (issue, user) => isAdmin(user) || refId(issue.reporter) === user.id || refId(issue.assignedOfficer) === user.id || (user.role === 'officer' && issue.department === user.department && (!user.ward || issue.ward === user.ward))
const officerCanManage = (issue, user) => user.role === 'admin' || (user.role === 'officer' && (refId(issue.assignedOfficer) === user.id || (issue.department === user.department && (!user.ward || issue.ward === user.ward))))

// Public reports omit evidence, exact coordinates and internal notes.
function publicReport(issue) {
  const { issueId, title, ward, department, category, createdAt, status, severity, priorityScore } = issue
  return { issueId, title, ward, department, category, createdAt, status, severity, priorityScore }
}
export async function list(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1), limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20))
  const filter = { isDemoData: false }
  if (req.query.status) filter.status = req.query.status; if (req.query.category) filter.category = req.query.category; if (req.query.ward) filter.ward = req.query.ward
  if (req.query.q) filter.$or = ['issueId', 'title', 'description', 'location.address'].map((field) => ({ [field]: { $regex: String(req.query.q).slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }))
  const [items, total] = await Promise.all([Issue.find(filter).select('issueId title ward department category createdAt status severity priorityScore').sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(), Issue.countDocuments(filter)])
  return ok(res, { items: items.map(publicReport), page, limit, total, pages: Math.ceil(total / limit) })
}
export async function create(req, res) {
  const data = createSchema.parse(req.body)
  const images = await persistFiles(req.files)
  const coords = data.latitude != null && data.longitude != null ? [data.longitude, data.latitude] : undefined
  const location = { address: data.location, latitude: data.latitude, longitude: data.longitude, ...(coords ? { coordinates: coords, geo: { type: 'Point', coordinates: coords } } : {}) }
  const triage = triageIssue({ ...data, images })
  const matches = await findDuplicates({ ...data, location, category: data.category || triage.category })
  const issue = await Issue.create({ ...triage, issueId: await generateIssueId(), title: data.title, description: data.description, category: data.category || triage.category, ward: data.ward, zone: data.zone, location, images, reporter: req.user._id, possibleDuplicates: matches.map((match) => match._id) })
  await recordEvent(issue, req.user, 'submitted', 'Complaint submitted', null, 'Reported')
  await issue.populate('possibleDuplicates', 'issueId title category status ward')
  return ok(res, { issue, possibleDuplicates: issue.possibleDuplicates }, 'Complaint created successfully', 201)
}
export async function preview(req, res) {
  const data = createSchema.parse(req.body)
  const coords = data.latitude != null && data.longitude != null ? [data.longitude, data.latitude] : undefined
  const location = { address: data.location, ...(coords ? { coordinates: coords } : {}) }
  const triage = triageIssue({ ...data, images: data.hasImage ? [{}] : [] })
  const possibleDuplicates = await findDuplicates({ ...data, category: data.category || triage.category, location })
  return ok(res, { triage, possibleDuplicates: possibleDuplicates.map(publicReport) }, 'Report preview ready')
}
export async function mine(req, res) { const items = await populate(Issue.find({ reporter: req.user._id }).sort({ createdAt: -1 })); return ok(res, { items }) }
export async function detail(req, res) {
  const issue = await Issue.findOne({ $or: [{ issueId: req.params.id }, ...(req.params.id.match(/^[a-f\d]{24}$/i) ? [{ _id: req.params.id }] : [])], isDemoData: false }).populate('reporter', 'name').populate('assignedOfficer', 'name department').populate('resolution.resolvedBy', 'name')
  if (!issue) return fail(res, 404, 'Complaint not found')
  if (req.user && canAccess(issue, req.user)) return ok(res, { issue })
  return ok(res, { issue: publicReport(issue) })
}
export async function history(req, res) {
  const issue = await Issue.findOne({ issueId: req.params.id }); if (!issue) return fail(res, 404, 'Complaint not found')
  if (!canAccess(issue, req.user)) return fail(res, 403, 'You cannot view this complaint history')
  return ok(res, { items: await IssueEvent.find({ issue: issue._id }).populate('actor', 'name role').sort({ timestamp: 1 }).lean() })
}
export async function duplicates(req, res) { const issue = await Issue.findOne({ issueId: req.params.id }).populate('possibleDuplicates', 'issueId title category status ward'); if (!issue) return fail(res, 404, 'Complaint not found'); if (!canAccess(issue, req.user)) return fail(res, 403, 'Access denied'); return ok(res, { items: issue.possibleDuplicates }) }
export async function verify(req, res) {
  const issue = await Issue.findOne({ issueId: req.params.id }); if (!issue) return fail(res, 404, 'Complaint not found')
  if (req.user.role === 'officer' && !officerCanManage(issue, req.user)) return fail(res, 403, 'Complaint is outside your assignment')
  if (req.user.role === 'citizen' && issue.reporter.toString() !== req.user.id) return fail(res, 403, 'Only the complaint owner may change this complaint')
  assertTransition(issue.status, 'Verified', req.user); const before = issue.status; issue.status = 'Verified'; await issue.save(); await recordEvent(issue, req.user, 'verified', req.body.message || 'Complaint verified', before, issue.status); return ok(res, { issue })
}
export async function setStatus(req, res) {
  const { status, message } = z.object({ status: z.enum(['Verified', 'Assigned', 'In Progress', 'Resolved', 'Citizen Confirmation', 'Reopened']), message: z.string().max(2000).optional() }).parse(req.body)
  const issue = await Issue.findOne({ issueId: req.params.id }).populate('assignedOfficer')
  if (!issue) return fail(res, 404, 'Complaint not found')
  if (req.user.role === 'officer' && !officerCanManage(issue, req.user)) return fail(res, 403, 'Complaint is outside your assignment')
  if (req.user.role === 'citizen' && issue.reporter.toString() !== req.user.id) return fail(res, 403, 'Complaint does not belong to you')
  if (status === 'Assigned' && req.user.role !== 'admin') return fail(res, 403, 'Only an administrator can assign a complaint')
  assertTransition(issue.status, status, req.user)
  if (status === 'Resolved') return fail(res, 400, 'Use the resolution endpoint and include resolution evidence')
  if (status === 'Citizen Confirmation') { if (req.user.role !== 'citizen' || issue.status !== 'Resolved') return fail(res, 403, 'Only the reporting citizen may confirm a resolved complaint'); issue.citizenConfirmation = { confirmedAt: new Date(), message } }
  if (status === 'Reopened') { if (req.user.role !== 'citizen' || issue.status !== 'Resolved' || !message?.trim()) return fail(res, 400, 'Only the reporting citizen can reopen a resolved complaint with an explanation'); issue.citizenConfirmation = { ...issue.citizenConfirmation?.toObject?.(), reopenedAt: new Date(), message } }
  const before = issue.status; issue.status = status; await issue.save(); await recordEvent(issue, req.user, status === 'Reopened' ? 'reopened' : status === 'Citizen Confirmation' ? 'confirmed-resolution' : 'status-changed', message || `Status changed to ${status}`, before, status); return ok(res, { issue })
}
export async function confirmResolution(req, res) { req.body = { ...req.body, status: 'Citizen Confirmation' }; return setStatus(req, res) }
export async function reopenIssue(req, res) { req.body = { ...req.body, status: 'Reopened' }; return setStatus(req, res) }
export async function update(req, res) {
  const allowed = z.object({ message: z.string().trim().min(1).max(2000).optional(), category: z.enum(CATEGORIES).optional(), department: z.string().optional(), severity: z.enum(['Low','Medium','High','Critical']).optional(), priorityScore: z.coerce.number().int().min(0).max(100).optional() }).strict().parse(req.body)
  const issue = await Issue.findOne({ issueId: req.params.id }).populate('assignedOfficer'); if (!issue) return fail(res, 404, 'Complaint not found')
  if (!officerCanManage(issue, req.user)) return fail(res, 403, 'You cannot update this complaint')
  const overriding = ['category','department','severity','priorityScore'].some((key)=>allowed[key]!==undefined)
  if (!allowed.message && !overriding && !req.files?.length) return fail(res,400,'Add a progress note, attachment, or triage override')
  if (allowed.department && !DEPARTMENTS.includes(allowed.department)) return fail(res,400,'Invalid department')
  if (overriding) { for(const key of ['category','department','severity','priorityScore']) if(allowed[key]!==undefined) issue[key]=allowed[key]; issue.triage={...issue.triage?.toObject?.(),source:'officer-review',version:'1.0.0',classifiedAt:new Date(),explanation:`Recommendation reviewed and adjusted by ${req.user.role}. ${allowed.message||''}`.trim()} }
  await issue.save(); const attachments = await persistFiles(req.files); const message=allowed.message|| (overriding?'Officer reviewed assisted triage':'Progress attachment added'); const event=await recordEvent(issue, req.user, overriding?'triage-overridden':'progress-update', message, issue.status, issue.status, attachments); return ok(res, { issue, event }, overriding?'Triage recommendation updated':'Progress update recorded', 201)
}
export async function resolve(req, res) {
  const parsed = z.object({ description: z.string().trim().min(10).max(2000) }).parse(req.body)
  const issue = await Issue.findOne({ issueId: req.params.id }).populate('assignedOfficer'); if (!issue) return fail(res, 404, 'Complaint not found')
  if (req.user.role === 'officer' && !officerCanManage(issue, req.user)) return fail(res, 403, 'Complaint is outside your assignment')
  if (!['officer', 'admin'].includes(req.user.role)) return fail(res, 403, 'Officer access required')
  if (!req.files?.length) return fail(res, 400, 'A resolution photograph is required')
  assertTransition(issue.status, 'Resolved', req.user)
  const attachments = await persistFiles(req.files), before = issue.status
  issue.resolution = { description: parsed.description, beforeImage: issue.images[0], afterImage: attachments[0], resolvedAt: new Date(), resolvedBy: req.user._id }; issue.status = 'Resolved'; await issue.save()
  await recordEvent(issue, req.user, 'resolved', parsed.description, before, 'Resolved', attachments); return ok(res, { issue }, 'Resolution submitted')
}
export async function officerDashboard(req, res) {
  const match = { isDemoData: false, ...(req.user.role === 'officer' ? { $or: [{ assignedOfficer: req.user._id }, { department: req.user.department, ...(req.user.ward ? { ward: req.user.ward } : {}) }] } : {}) }
  const counts = await Issue.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }])
  const issues = await Issue.find(match).sort({ priorityScore: -1, createdAt: -1 }).limit(100).lean()
  const data = Object.fromEntries(['Reported','Verified','Assigned','In Progress','Resolved','Reopened'].map((s) => [s, counts.find((c) => c._id === s)?.count || 0]))
  const [overdue, critical, completed, workload] = await Promise.all([Issue.countDocuments({ ...match, status: { $nin: ['Resolved','Citizen Confirmation'] }, targetResolutionAt: { $lt: new Date() } }), Issue.countDocuments({ ...match, severity: 'Critical', status: { $nin: ['Resolved','Citizen Confirmation'] } }), Issue.countDocuments({ ...match, status: { $in: ['Resolved','Citizen Confirmation'] } }),Issue.countDocuments({ ...match, status: { $nin: ['Resolved','Citizen Confirmation'] } })])
  return ok(res, { counts: data, overdue, critical, workload, completed, issues, profile: req.user.toJSON() })
}
export async function officerIssues(req, res) {
  const page = Math.max(1, Number(req.query.page)||1), limit = Math.min(50,Math.max(1,Number(req.query.limit)||20))
  const filter = { isDemoData: false }
  if (req.user.role === 'officer') filter.$or = [{ assignedOfficer: req.user._id }, { department: req.user.department, ...(req.user.ward ? { ward: req.user.ward } : {}) }]
  for (const key of ['status','category','ward','department','severity']) if (req.query[key]) filter[key] = String(req.query[key]).slice(0,120)
  if (req.query.q) { const safe=String(req.query.q).slice(0,80).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); filter.$and=[...(filter.$and||[]),{$or:['issueId','title','location.address'].map((field)=>({[field]:{$regex:safe,$options:'i'}}))}] }
  const [items,total]=await Promise.all([populate(Issue.find(filter).sort({priorityScore:-1,createdAt:-1}).skip((page-1)*limit).limit(limit)),Issue.countDocuments(filter)])
  return ok(res,{items,page,limit,total,pages:Math.ceil(total/limit)})
}
export async function adminUsers(req, res) { const filter = {}; if (['citizen','officer','admin'].includes(req.query.role)) filter.role = req.query.role; if (req.query.q) { const safe = String(req.query.q).slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); filter.$or = [{ name: new RegExp(safe, 'i') }, { email: new RegExp(safe, 'i') }] }; const users = await User.find(filter).sort({ createdAt: -1 }).limit(100); return ok(res, { items: users }) }
export async function createOfficer(req, res) { const input = z.object({ name: z.string().trim().min(2).max(100), email: z.string().email(), password: z.string().min(10).max(128), department: z.string(), ward: z.string().optional(), zone: z.string().optional() }).parse(req.body); if (!DEPARTMENTS.includes(input.department)) return fail(res, 400, 'Invalid department'); const bcrypt = await import('bcryptjs'); const user = await User.create({ ...input, email: input.email.toLowerCase(), role: 'officer', passwordHash: await bcrypt.default.hash(input.password, 12) }); return ok(res, { user }, 'Officer account created', 201) }
export async function updateUser(req, res) { const input = z.object({ isActive: z.boolean().optional(), department: z.string().optional(), ward: z.string().optional(), zone: z.string().optional() }).strict().parse(req.body); const target = await User.findById(req.params.id); if (!target || target.role === 'admin' || input.isActive === false && target._id.equals(req.user._id)) return fail(res, 404, 'User not found'); if (input.department && !DEPARTMENTS.includes(input.department)) return fail(res, 400, 'Invalid department'); const user = await User.findByIdAndUpdate(req.params.id, { $set: input }, { new: true, runValidators: true }); return ok(res, { user }) }
export async function assignIssue(req, res) { const { officerId } = z.object({ officerId: z.string().regex(/^[a-f\d]{24}$/i) }).parse(req.body); const [issue, officer] = await Promise.all([Issue.findOne({ issueId: req.params.id }), User.findOne({ _id: officerId, role: 'officer', isActive: true })]); if (!issue || !officer) return fail(res, 404, 'Complaint or active officer not found'); if (!['Verified','Assigned'].includes(issue.status)) return fail(res, 409, 'Verify the complaint before assigning an officer'); const previous = issue.status; issue.assignedOfficer = officer._id; if (issue.status === 'Verified') issue.status = 'Assigned'; await issue.save(); await recordEvent(issue, req.user, 'officer-assigned', `Assigned to ${officer.name}`, previous, issue.status); return ok(res, { issue }) }
export async function adminDashboard(_req, res) {
  const activeIssues = { isDemoData: false }
  const [users, statusCounts, categoryCounts, wardCounts, departmentCounts, total, overdue, resolved, duration, priority] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Issue.aggregate([{ $match: activeIssues }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Issue.aggregate([{ $match: activeIssues }, { $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Issue.aggregate([{ $match: activeIssues }, { $group: { _id: '$ward', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Issue.aggregate([{ $match: activeIssues }, { $group: { _id: '$department', total: { $sum: 1 }, resolved: { $sum: { $cond: [{ $in: ['$status', ['Resolved','Citizen Confirmation']] }, 1, 0] } } } }, { $sort: { total: -1 } }]),
    Issue.countDocuments(activeIssues),
    Issue.countDocuments({ ...activeIssues, status: { $nin: ['Resolved','Citizen Confirmation'] }, targetResolutionAt: { $lt: new Date() } }),
    Issue.countDocuments({ ...activeIssues, status: { $in: ['Resolved','Citizen Confirmation'] } }),
    Issue.aggregate([{ $match: { ...activeIssues, 'resolution.resolvedAt': { $exists: true } } }, { $group: { _id: null, avgMs: { $avg: { $subtract: ['$resolution.resolvedAt', '$createdAt'] } } } }]),
    Issue.aggregate([{ $match: activeIssues }, { $group: { _id: null, avg: { $avg: '$priorityScore' } } }]),
  ])
  return ok(res, { users, statusCounts, categoryCounts, wardCounts, departmentCounts, totalComplaints: total, overdue, averagePriority: Math.round(priority[0]?.avg || 0), averageResolutionHours: duration[0]?.avgMs ? Math.round(duration[0].avgMs / 3600000 * 10) / 10 : 0, resolutionRate: total ? Math.round(resolved / total * 100) : 0 })
}
