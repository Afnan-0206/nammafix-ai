import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import path from 'node:path'
import { env } from './config/environment.js'
import routes from './routes/index.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'
import { csrf } from './middleware/auth.js'
const app = express()
app.disable('x-powered-by')
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(cors({ origin: env.CLIENT_ORIGIN.split(',').map((s) => s.trim()), credentials: true, methods: ['GET','POST','PATCH','DELETE','OPTIONS'], allowedHeaders: ['Content-Type','X-CSRF-Token'] }))
app.use(express.json({ limit: '1mb' })); app.use(express.urlencoded({ extended: false, limit: '1mb' })); app.use(cookieParser())
app.use('/uploads', express.static(path.resolve('uploads'), { fallthrough: false, index: false, dotfiles: 'deny' }))
app.use('/api', (req, res, next) => { if (['GET','HEAD','OPTIONS'].includes(req.method) || ['/auth/login','/auth/register','/auth/refresh'].includes(req.path) || !req.cookies?.nf_access) return next(); return csrf(req, res, next) }, routes)
app.use(notFound); app.use(errorHandler)
export default app
