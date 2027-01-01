// Loopback-only rehearsal server. Never import this entry point from the normal API.
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import express from 'express'
import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { samples } from '../../../src/data/samples.js'
import User from '../models/User.js'
import Issue, { DEPARTMENTS } from '../models/Issue.js'
import { saveIssueWithEvent } from '../services/issueService.js'
import { triageIssue } from '../services/triageService.js'

const checking = process.argv.includes('--check')
const port = checking ? 4189 : 4178
const host = '127.0.0.1:' + port
const dist = fileURLToPath(new URL('../../../dist/', import.meta.url))
const secret = () => randomBytes(32).toString('hex')
const mongo = await MongoMemoryReplSet.create({replSet:{count:1}})
process.chdir(mkdtempSync(join(tmpdir(), 'nammafix-demo-')))
Object.assign(process.env, {
  NODE_ENV: 'development',
  MONGODB_URI: mongo.getUri(),
  CLIENT_ORIGIN: 'http://' + host,
  JWT_ACCESS_SECRET: secret(),
  JWT_REFRESH_SECRET: secret(),
  COOKIE_SAME_SITE: 'strict',
  CLOUDINARY_CLOUD_NAME: '',
  CLOUDINARY_API_KEY: '',
  CLOUDINARY_API_SECRET: '',
})
const { default: app } = await import('../app.js')
const { login } = await import('../controllers/authController.js')
await mongoose.connect(process.env.MONGODB_URI)
const password = secret()
const passwordHash = await bcrypt.hash(password, 10)
const [citizen, admin, officer] = await User.create(
  ['citizen', 'admin', 'officer'].map((role, i) => ({
    role,
    name: ['Ananya Rao', 'Meera Kumar', 'Ravi Shah'][i],
    email: role + '@demo.test',
    passwordHash,
    department: i === 2 ? DEPARTMENTS[0] : undefined,
  })),
)
for (const sample of samples) {
  const issue = new Issue({
    ...sample,
    ...triageIssue(sample),
    reporter: citizen._id,
    assignedOfficer: ['Assigned', 'In Progress'].includes(sample.status) ? officer._id : undefined,
  })
  await saveIssueWithEvent(issue, admin, 'sample', 'Example report for this session', null, issue.status)
}
const demo = express()
demo.use((req, res, next) => {
  if (req.headers.host !== host || (req.method === 'POST' && req.headers.origin !== 'http://' + host))
    return res.sendStatus(403)
  next()
})
demo.get('/api/health', (_, res) => res.json({ data: { demo: true, database: 'connected' } }))
demo.post('/api/demo/:role', (req, res) => {
  if (!['citizen', 'admin', 'officer'].includes(req.params.role)) return res.sendStatus(404)
  req.body = { email: req.params.role + '@demo.test', password }
  return login(req, res)
})
demo.use(express.static(dist))
demo.get(/^(?!\/(api|uploads)(\/|$)).*/, (_, res) => res.sendFile(join(dist, 'index.html')))
demo.use(app)
const server = demo.listen(port, '127.0.0.1', async () => {
  console.log('Local demo ready at http://' + host)
  if (!checking) return
  try {
    const { promisify } = await import('node:util')
    const { execFile } = await import('node:child_process')
    for (const args of [['--sample'], []]) {
      const { stdout } = await promisify(execFile)('python', ['demo_check.py', '--isolated', ...args], {
        cwd: join(dist, '..'),
        timeout: 90000,
      })
      console.log(stdout)
    }
  } catch (error) {
    console.error(error.stdout, error.stderr)
    process.exitCode = 1
  } finally {
    server.close()
    await mongoose.disconnect()
    await mongo.stop()
  }
})
