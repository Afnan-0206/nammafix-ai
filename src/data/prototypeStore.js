import { categories, samples } from './samples.js'

export const STORAGE_KEY = 'nammafix-browser-prototype-v1'
export const MAX_REPORTS = 100
const statuses = ['Reported','Verified','Assigned','In Progress','Resolved','Citizen Confirmation','Reopened']
const departmentNames = ['Road infrastructure','Waste management','Street lighting','Water supply','Drainage','Public infrastructure','General civic services']
export const emptyDraft = { title:'', description:'', category:categories[0], ward:'' }
export function seedReports() {
  return samples.map((sample) => ({ ...sample, department:departmentNames[categories.indexOf(sample.category)], createdByDemo:false, history:[{message:'Illustrative report: '+sample.status, role:'Sample', date:sample.createdAt}] }))
}
function string(value, max) {
  return typeof value === 'string' ? value.trim().slice(0,max) : ''
}
export function loadReports(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return seedReports()
    const rows = JSON.parse(raw)
    if (!Array.isArray(rows) || rows.length > MAX_REPORTS || !rows.every(r => r && /^NF-(?:SAMPLE|[0-9]{4})-[0-9]+$/.test(r.issueId) && typeof r.title === 'string' && typeof r.ward === 'string' && categories.includes(r.category) && statuses.includes(r.status) && Number.isFinite(Date.parse(r.createdAt)) && Array.isArray(r.history) && r.history.every(e => e && typeof e.message === 'string' && typeof e.role === 'string' && Number.isFinite(Date.parse(e.date))))) return seedReports()
    // Images are bundled fixtures only, never user-supplied external URLs.
    return rows.map(r => ({...r,images:(r.images||[]).filter(i=>/^\/civic_[a-z_]+\.webp$/.test(i?.url)),location:{address:r.ward+', Bengaluru'}}))
  } catch { return seedReports() }
}
export function saveReports(storage, rows) {
  try { storage.setItem(STORAGE_KEY, JSON.stringify(rows)); return true } catch { return false }
}
export function createReport(rows, draft, now = new Date()) {
  if (rows.length >= MAX_REPORTS) throw new Error('This demo has reached its local report limit. Reset the prototype to start again.')
  const title = string(draft.title,120), description = string(draft.description,1000), ward = string(draft.ward,80)
  if (title.length < 5 || description.length < 15 || ward.length < 3 || !categories.includes(draft.category)) throw new Error('Enter a title (5+ characters), description (15+), neighbourhood (3+) and category.')
  const year = now.getFullYear()
  let next = 1
  const prefix = 'NF-'+year+'-'
  const ids = new Set(rows.map(r=>r.issueId))
  while (ids.has(prefix+String(next).padStart(4,'0'))) next++
  const date=now.toISOString()
  // Optional photo is an explicitly labelled, bundled category illustration.
  const fixture = draft.useIllustration ? samples.find(r=>r.category===draft.category)?.images || [] : []
  return { issueId:prefix+String(next).padStart(4,'0'),title,description,ward,location:{address:ward+', Bengaluru'},category:draft.category,department:departmentNames[categories.indexOf(draft.category)],status:'Reported',createdAt:date,createdByDemo:true,images:fixture,history:[{message:'Demo report created',role:'Resident',date}] }
}
export function allowedAction(role, report) {
  const table = {
    administrator: {Reported:['Verified','Verify demo report'],Verified:['Assigned','Assign demo officer']},
    officer: {Assigned:['In Progress','Start repair'], 'In Progress':['Resolved','Record sample repair'], Reopened:['In Progress','Resume repair']},
    resident: {Resolved:['Citizen Confirmation','Confirm repair']},
  }
  return table[role]?.[report.status] || null
}
export function updateReport(report, role, target, note='', now=new Date()) {
  const allowed=allowedAction(role,report)
  if (target==='Reopened') {
    if (role!=='resident' || report.status!=='Resolved' || string(note,500).length<5) throw new Error('A reason of at least five characters is required to reopen a resolved demo report.')
  } else if (!allowed || allowed[0]!==target) throw new Error('That action is unavailable for the selected demo role or report status.')
  if (target==='Resolved' && string(note,500).length<5) throw new Error('Add a sample repair note of at least five characters.')
  const roleLabel={resident:'Resident',administrator:'Administrator',officer:'Officer'}[role]
  const message = target==='Assigned' ? 'Assigned to a demonstration officer' : string(note,500) || allowed[1]
  return {...report,status:target,history:[...report.history.slice(-49),{message,role:roleLabel,date:now.toISOString()}]}
}
