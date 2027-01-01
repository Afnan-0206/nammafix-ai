import { before, after, test } from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import bcrypt from 'bcryptjs'
import fs from 'node:fs/promises'
import path from 'node:path'
let mongo, app, User
const secret = 'test-secret-that-is-long-enough-for-local-suite-2026'
before(async () => {
  process.env.NODE_ENV = 'test'; process.env.PORT = '4000'; process.env.MONGODB_URI = 'mongodb://127.0.0.1/test'
  process.env.JWT_ACCESS_SECRET = secret; process.env.JWT_REFRESH_SECRET = `${secret}-refresh`; process.env.CLIENT_ORIGIN = 'http://localhost:5173'; process.env.CLOUDINARY_CLOUD_NAME=''; process.env.CLOUDINARY_API_KEY=''; process.env.CLOUDINARY_API_SECRET=''
  mongo = await MongoMemoryReplSet.create({replSet:{count:1}}); await mongoose.connect(mongo.getUri())
  ;({ default: app } = await import('../src/app.js')); User = (await import('../src/models/User.js')).default
  await Promise.all([User.init(),mongoose.model('Issue').init(),mongoose.model('IssueEvent').init()])
})
after(async () => { await mongoose.disconnect(); await mongo?.stop() })
const agent = async () => { const supertest = (await import('supertest')).default; return supertest.agent(app) }
async function register(email, extra = {}) { const client = await agent(); const response = await client.post('/api/auth/register').send({ name: 'Test Citizen', email, password: 'long-enough-pass-123', ...extra }); return { client, response } }
test('registration persists citizen accounts, rejects role escalation, and hides password hashes', async () => {
  const elevated = await register('elevated@example.test', { role: 'admin' }); assert.equal(elevated.response.status, 400); assert.equal(await User.countDocuments({ email: 'elevated@example.test' }), 0)
  const { response } = await register('citizen@example.test'); assert.equal(response.status, 201); assert.equal(response.body.data.user.role, 'citizen'); assert.equal('passwordHash' in response.body.data.user, false); assert.equal(await User.countDocuments({ email: 'citizen@example.test' }), 1)
})
test('duplicate registration and incorrect credentials are rejected', async () => {
  const duplicate = await register('citizen@example.test'); assert.equal(duplicate.response.status, 409); const client = await agent(); const bad = await client.post('/api/auth/login').send({ email: 'citizen@example.test', password: 'wrong-password' }); assert.equal(bad.status, 401)
})
test('guest cannot submit complaints and citizen cannot use admin endpoints', async () => {
  const guest = await agent(); assert.equal((await guest.post('/api/issues').send({})).status, 401); const { client } = await register('rbac@example.test'); assert.equal((await client.get('/api/admin/dashboard')).status, 403)
})
test('citizen can submit report and cannot read another citizen private complaint', async () => {
  const first = await register('owner@example.test'); const csrf = first.response.headers['set-cookie'].find((v) => v.startsWith('nf_csrf=')).split(';')[0].split('=')[1]; const created = await first.client.post('/api/issues').set('x-csrf-token', csrf).field('title','A dangerous pothole near a school').field('description','A deep pothole is causing dangerous traffic conflicts near the school gate.').field('location','Test Street Bengaluru').field('category','Pothole / Road Damage')
  assert.equal(created.status, 201); assert.match(created.body.data.issue.issueId, /^NF-\d{4}-\d{6}$/); assert.equal(created.body.data.issue.status, 'Reported'); assert.equal((await User.findOne({ email:'owner@example.test' })).role, 'citizen')
  const preview=await first.client.post('/api/issues/preview').set('x-csrf-token',csrf).send({title:'A dangerous pothole near a school',description:'A deep pothole is causing dangerous traffic conflicts near the school gate.',location:'Test Street Bengaluru',category:'Pothole / Road Damage'}); assert.equal(preview.status,200); assert.equal(preview.body.data.possibleDuplicates.length,1); assert.equal(await mongoose.model('Issue').countDocuments({reporter:(await User.findOne({email:'owner@example.test'}))._id}),1)
  const other = await register('other@example.test'); const publicView = await other.client.get(`/api/issues/${created.body.data.issue.issueId}`); assert.equal(publicView.status, 200); assert.equal('reporter' in publicView.body.data.issue, false); assert.equal((await other.client.get('/api/issues/my')).body.data.items.length, 0)
})
test('officer cannot change an unassigned complaint and citizen cannot escalate to officer actions', async () => {
  const citizen = await register('transition@example.test'); const csrf = citizen.response.headers['set-cookie'].find((v) => v.startsWith('nf_csrf=')).split(';')[0].split('=')[1]; const made = await citizen.client.post('/api/issues').set('x-csrf-token', csrf).field('title','Broken streetlight near junction').field('description','The streetlight is broken and this area is dark after sunset.').field('location','Junction Road').field('category','Broken Streetlight'); const id = made.body.data.issue.issueId
  assert.equal((await citizen.client.patch(`/api/officer/issues/${id}/status`).send({ status: 'Resolved' })).status, 403)
  const officer = await User.create({ name:'Officer', email:'officer@example.test', passwordHash:await bcrypt.hash('password',10), role:'officer', department:'BBMP Electrical Division' })
  const login = await agent(); assert.equal((await login.post('/api/auth/login').send({ email:officer.email,password:'password' })).status,200); assert.equal((await login.patch(`/api/officer/issues/${id}/status`).send({ status:'In Progress' })).status,403)
})
test('admin verifies and assigns; officer resolution requires an after photo; citizen can confirm', async () => {
  const citizen = await register('lifecycle@example.test'); const citizenCsrf = citizen.response.headers['set-cookie'].find((v)=>v.startsWith('nf_csrf=')).split(';')[0].split('=')[1]
  const made = await citizen.client.post('/api/issues').set('x-csrf-token',citizenCsrf).field('title','Pothole creating a dangerous crossing').field('description','A deep pothole is creating a dangerous crossing near the school entrance.').field('location','Lifecycle Road').field('category','Pothole / Road Damage'); assert.equal(made.status,201); const id=made.body.data.issue.issueId
  const admin=await User.create({name:'Admin',email:'admin@example.test',passwordHash:await bcrypt.hash('admin-password-123',10),role:'admin'}); const officer=await User.create({name:'Officer',email:'assigned@example.test',passwordHash:await bcrypt.hash('officer-password-123',10),role:'officer',department:'BBMP Road Infrastructure',ward:'84'})
  const adminClient=await agent(); const adminLogin=await adminClient.post('/api/auth/login').send({email:admin.email,password:'admin-password-123'}); const adminCsrf=adminLogin.headers['set-cookie'].find((v)=>v.startsWith('nf_csrf=')).split(';')[0].split('=')[1]
  assert.equal((await adminClient.post(`/api/issues/${id}/verify`).set('x-csrf-token',adminCsrf).send({})).status,200); assert.equal((await adminClient.patch(`/api/admin/issues/${id}/assign`).set('x-csrf-token',adminCsrf).send({officerId:officer.id})).body.data.issue.status,'Assigned')
  const officerClient=await agent(); const officerLogin=await officerClient.post('/api/auth/login').send({email:officer.email,password:'officer-password-123'}); const officerCsrf=officerLogin.headers['set-cookie'].find((v)=>v.startsWith('nf_csrf=')).split(';')[0].split('=')[1]
  assert.equal((await officerClient.patch(`/api/officer/issues/${id}/status`).set('x-csrf-token',officerCsrf).send({status:'In Progress'})).status,200)
  assert.equal((await officerClient.post(`/api/officer/issues/${id}/resolution`).set('x-csrf-token',officerCsrf).field('description','The damaged pavement was patched and inspected.')).status,400)
  const image=Buffer.from([0xff,0xd8,0xff,0x00]); const resolved=await officerClient.post(`/api/officer/issues/${id}/resolution`).set('x-csrf-token',officerCsrf).field('description','The damaged pavement was patched and inspected.').attach('images',image,{filename:'after.jpg',contentType:'image/jpeg'}); assert.equal(resolved.status,200); assert.equal(resolved.body.data.issue.status,'Resolved')
  const confirmed=await citizen.client.post(`/api/issues/${id}/confirm-resolution`).set('x-csrf-token',citizenCsrf).send({}); assert.equal(confirmed.status,200); assert.equal(confirmed.body.data.issue.status,'Citizen Confirmation')
  const events=await mongoose.model('IssueEvent').find({issue:made.body.data.issue._id}); assert.equal(events.length,6)
})
test('image MIME is checked and fake image bytes are rejected', async () => {
  const user=await register('upload@example.test'); const csrf=user.response.headers['set-cookie'].find((v)=>v.startsWith('nf_csrf=')).split(';')[0].split('=')[1]
  const bad=await user.client.post('/api/issues').set('x-csrf-token',csrf).field('title','Broken light near a school gate').field('description','A broken light leaves this school entrance dark after sunset.').field('location','Upload Test Road').attach('images',Buffer.from('not an image'),{filename:'fake.jpg',contentType:'image/jpeg'}); assert.equal(bad.status,400); assert.match(bad.body.message,/image/i)
})
test('logout invalidates refresh session', async () => { const { client, response } = await register('logout@example.test'); const csrf = response.headers['set-cookie'].find((v) => v.startsWith('nf_csrf=')).split(';')[0].split('=')[1]; assert.equal((await client.post('/api/auth/logout').set('x-csrf-token',csrf)).status,200); assert.equal((await client.post('/api/auth/refresh')).status,401) })
test('triage rules return explainable category, department, priority and target', async () => {
  const { triageIssue } = await import('../src/services/triageService.js'); const result = triageIssue({ title:'Water leak',description:'Exposed pipe leak is dangerous and flooding a walkway',images:[] }); assert.equal(result.category,'Water Leakage'); assert.equal(result.department,'BWSSB Water Supply'); assert.equal(result.severity,'High'); assert.match(result.triage.explanation,/Matched/); assert.ok(result.targetResolutionAt > new Date())
})

test('explicit category wins even when a road name contains a competing keyword', async () => {
  const {triageIssue} = await import('../src/services/triageService.js')
  const input = { title: 'Burst pipe on Old Airport Road', description: 'Water leaking from a broken pipe' }
  for (const category of [undefined,'Water Leakage']) {
    const result = triageIssue({...input,category})
    assert.equal(result.department,'BWSSB Water Supply')
    assert.equal(result.category,'Water Leakage')
    assert.ok(Math.abs(result.targetResolutionAt - Date.now() - 86400000) < 1000)
  }
  assert.equal(triageIssue({...input,category:'Other'}).department,'General Civic Infrastructure')
  assert.equal(triageIssue({...input,category:'Broken Streetlight'}).department,'BBMP Electrical Division')
})

test('public report summaries exclude private fields and owners retain access',async ()=>{
  const {client,response}=await register('private@example.test')
  const token=response.headers['set-cookie'].find(v=>v.startsWith('nf_csrf=')).split(';')[0].split('=')[1]
  const fields={title:'Pipe leak at park entrance',description:'Private test details for water department',location:'Exact location',latitude:12.98,longitude:77.6}
  const made=await client.post('/api/issues').set('x-csrf-token',token).send(fields)
  assert.equal(made.status,201)
  const id=made.body.data.issue.issueId
  const guest=await agent()
  const list=(await guest.get('/api/issues')).body.data.items.find(item=>item.issueId===id)
  const detail=(await guest.get('/api/issues/'+id)).body.data.issue
  const preview=(await client.post('/api/issues/preview').set('x-csrf-token',token).send(fields)).body.data.possibleDuplicates[0]
  for(const summary of [list,detail,preview]) {
    assert.equal(summary.issueId,id)
    for(const key of ['reporter','description','triage','location','images','resolution','citizenConfirmation']) assert.equal(key in summary,false)
  }
  assert.equal((await client.get('/api/issues/'+id)).body.data.issue.location.address,fields.location)
  assert.equal((await client.post('/api/issues/preview').set('x-csrf-token',token).send({...fields,category:'Invalid'})).status,400)
})

test('audit write failure rolls back issue state and removes staged evidence', async () => {
  const citizen = await register('audit-rollback@example.test')
  const csrf = citizen.response.headers['set-cookie'].find(v=>v.startsWith('nf_csrf=')).split(';')[0].split('=')[1]
  const issueModel = mongoose.model('Issue'), events = mongoose.model('IssueEvent')
  const disk = async () => (await fs.readdir(path.resolve('uploads'))).sort()
  const before = await disk(), count = await issueModel.countDocuments()
  const original = events.create
  events.create = async () => { throw new Error('injected event-write failure') }
  try {
    const result = await citizen.client.post('/api/issues').set('x-csrf-token',csrf)
      .field('title','Audit rollback test issue').field('description','This report must not survive a failed audit event.').field('location','Test Road')
      .attach('images',Buffer.from([0xff,0xd8,0xff,0]),{filename:'before.jpg',contentType:'image/jpeg'})
    assert.equal(result.status,500)
    assert.equal(await issueModel.countDocuments(),count)
    assert.deepEqual(await disk(),before)
  } finally { events.create=original }
})
test('stale concurrent changes allow exactly one state transition and one audit event', async () => {
  const reporter = await User.findOne({ email:'citizen@example.test' })
  const model = mongoose.model('Issue'), events = mongoose.model('IssueEvent')
  const { saveIssueWithEvent } = await import('../src/services/issueService.js')
  const issue = new model({issueId:'NF-2027-900001',title:'Concurrent audit test',description:'Version guard test with two independently loaded documents',category:'Other',location:{address:'Test Road'},reporter:reporter._id})
  await saveIssueWithEvent(issue,reporter,'submitted','test',null,'Reported')
  const [a,b]=await Promise.all([model.findById(issue._id),model.findById(issue._id)])
  a.status='Verified'; b.status='Verified'
  const results=await Promise.allSettled([
    saveIssueWithEvent(a,reporter,'verified','first','Reported','Verified'),
    saveIssueWithEvent(b,reporter,'verified','second','Reported','Verified'),
  ])
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
  const failed=results.find(r=>r.status==='rejected')
  assert.equal(failed.reason.name,'VersionError')
  assert.equal((await model.findById(issue._id)).status,'Verified')
  assert.equal(await events.countDocuments({issue:issue._id,action:'verified'}),1)
  assert.equal(await events.countDocuments({issue:issue._id}),2)
})
