import { connectDatabase } from '../config/database.js'
import { env } from '../config/environment.js'
import User from '../models/User.js'
import bcrypt from 'bcryptjs'
import Issue from '../models/Issue.js'
import IssueEvent from '../models/IssueEvent.js'
import { initialIssues } from '../../../src/data/initialIssues.js'
const definitions = [
  { role: 'citizen', name: process.env.SEED_CITIZEN_NAME, email: process.env.SEED_CITIZEN_EMAIL, password: process.env.SEED_CITIZEN_PASSWORD },
  { role: 'admin', name: process.env.SEED_ADMIN_NAME, email: process.env.SEED_ADMIN_EMAIL, password: process.env.SEED_ADMIN_PASSWORD },
  { role: 'officer', name: process.env.SEED_OFFICER_NAME, email: process.env.SEED_OFFICER_EMAIL, password: process.env.SEED_OFFICER_PASSWORD, department: process.env.SEED_OFFICER_DEPARTMENT, ward: process.env.SEED_OFFICER_WARD },
]
for (const account of definitions) if (!account.name || !account.email || !account.password || account.password.length < 10) throw new Error(`Set complete SEED_${account.role.toUpperCase()}_NAME, _EMAIL and _PASSWORD variables (password: 10+ characters)`)
if (process.env.NODE_ENV === 'production') throw new Error('Demo account seeding is disabled in production')
if (!definitions.find((account) => account.role === 'officer').department) throw new Error('Set SEED_OFFICER_DEPARTMENT')
await connectDatabase(env.MONGODB_URI)
for (const account of definitions) { const { password, ...data } = account; const email = data.email.toLowerCase(); const existing = await User.findOne({ email }); if (existing) { console.log(`${email}: already exists; not modified`); continue } await User.create({ ...data, email, passwordHash: await bcrypt.hash(password, 12) }); console.log(`${email}: ${account.role} created`) }
const citizen = await User.findOne({ email: process.env.SEED_CITIZEN_EMAIL.toLowerCase(), role: 'citizen' })
if (citizen && !(await Issue.exists({ isDemoData: true, reporter: citizen._id }))) {
  const rows = []
  for (const [index, fixture] of initialIssues.entries()) {
    const category = fixture.category
    const department = ['Pothole / Road Damage'].includes(category) ? 'BBMP Road Infrastructure' : category.includes('Garbage') ? 'BBMP Solid Waste Management' : category.includes('Streetlight') ? 'BBMP Electrical Division' : category.includes('Water') ? 'BWSSB Water Supply' : category.includes('Drainage') ? 'BBMP Storm Water Drainage' : 'General Civic Infrastructure'
    rows.push({ issueId: `NF-DEMO-${String(index + 1).padStart(4, '0')}`, title: fixture.title, description: fixture.description, category, severity: ['Low','Medium','High','Critical'].includes(fixture.severity) ? fixture.severity : 'Medium', priorityScore: fixture.urgencyScore || 50, department, ward: fixture.area || '', location: { address: fixture.location }, reporter: citizen._id, status: ['Reported','Verified','Assigned','In Progress','Resolved'].includes(fixture.status) ? fixture.status : 'Reported', isDemoData: true, triage: { source: 'seeded-demo-fixture', version: '1.0.0', classifiedAt: new Date(), explanation: 'Seeded demonstration record; this is not a real civic report.', summary: fixture.description.slice(0,180) } })
  }
  const inserted = await Issue.insertMany(rows)
  await IssueEvent.insertMany(inserted.map((item) => ({ issue: item._id, actor: citizen._id, actorRole: 'citizen', action: 'seeded-demo', message: 'Demonstration fixture only', newStatus: item.status })))
  console.log(`${inserted.length} demonstration complaints created`)
}
await User.db.close()
