import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import { env } from '../config/environment.js'
import User from '../models/User.js'
import { ok, fail } from '../utils/apiResponse.js'
const registerSchema = z.object({ name: z.string().trim().min(2).max(100), email: z.string().email().max(254), password: z.string().min(10).max(128), phone: z.string().max(30).optional() }).strict()
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1).max(128) })
const cookieOpts = (maxAge, httpOnly = true) => ({ httpOnly, secure: env.NODE_ENV === 'production', sameSite: env.COOKIE_SAME_SITE, maxAge, path: '/' })
async function setTokens(res, user) {
  const access = jwt.sign({ sub: user.id }, env.JWT_ACCESS_SECRET, { expiresIn: '15m', issuer: 'nammafix-api', audience: 'nammafix-client' })
  const nonce = randomBytes(24).toString('hex')
  user.refreshTokenId = nonce; await user.save()
  const refresh = jwt.sign({ sub: user.id, version: user.tokenVersion || 0, nonce }, env.JWT_REFRESH_SECRET, { expiresIn: '7d', issuer: 'nammafix-api', audience: 'nammafix-client' })
  const csrfToken = randomBytes(24).toString('hex')
  res.cookie('nf_access', access, cookieOpts(15 * 60 * 1000)); res.cookie('nf_refresh', refresh, cookieOpts(7 * 86400000)); res.cookie('nf_csrf', csrfToken, cookieOpts(7 * 86400000, false))
}
export async function register(req, res) {
  const data = registerSchema.parse(req.body)
  if (await User.exists({ email: data.email.toLowerCase() })) return fail(res, 409, 'An account with this email already exists')
  const user = await User.create({ ...data, email: data.email.toLowerCase(), passwordHash: await bcrypt.hash(data.password, 12), role: 'citizen' })
  await setTokens(res, user); return ok(res, { user: user.toJSON() }, 'Account created', 201)
}
export async function login(req, res) {
  const { email, password } = loginSchema.parse(req.body)
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash +tokenVersion')
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return fail(res, 401, 'Email or password is incorrect')
  if (!user.isActive) return fail(res, 403, 'This account has been deactivated')
  await setTokens(res, user); return ok(res, { user: user.toJSON() }, 'Signed in')
}
export async function logout(req, res) { try { const payload = jwt.verify(req.cookies?.nf_refresh, env.JWT_REFRESH_SECRET); await User.updateOne({ _id: payload.sub, tokenVersion: payload.version, refreshTokenId: payload.nonce }, { $inc: { tokenVersion: 1 }, $unset: { refreshTokenId: 1 } }) } catch { /* Expired sessions are cleared regardless. */ } res.clearCookie('nf_access', cookieOpts(0)); res.clearCookie('nf_refresh', cookieOpts(0)); res.clearCookie('nf_csrf', cookieOpts(0, false)); return ok(res, null, 'Signed out') }
export async function refresh(req, res) {
  try { const payload = jwt.verify(req.cookies?.nf_refresh, env.JWT_REFRESH_SECRET, { issuer: 'nammafix-api', audience: 'nammafix-client' }); const user = await User.findById(payload.sub).select('+tokenVersion +refreshTokenId'); if (!user?.isActive || user.tokenVersion !== payload.version || user.refreshTokenId !== payload.nonce) return fail(res, 401, 'Session is invalid'); await setTokens(res, user); return ok(res, { user: user.toJSON() }, 'Session refreshed') } catch { return fail(res, 401, 'Session is invalid or expired') }
}
export async function me(req, res) { return ok(res, { user: req.user.toJSON() }) }
