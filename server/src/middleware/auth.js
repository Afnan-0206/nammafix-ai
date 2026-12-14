import jwt from 'jsonwebtoken'
import { env } from '../config/environment.js'
import User from '../models/User.js'
import { fail } from '../utils/apiResponse.js'
export async function authenticate(req, res, next) {
  const token = req.cookies?.nf_access || req.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return fail(res, 401, 'Authentication required')
  try { const payload = jwt.verify(token, env.JWT_ACCESS_SECRET); const user = await User.findById(payload.sub); if (!user || !user.isActive) return fail(res, 401, 'Session is invalid'); req.user = user; next() } catch { return fail(res, 401, 'Session is invalid or expired') }
}
export async function optionalAuthenticate(req, _res, next) {
  const token = req.cookies?.nf_access || req.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (token) { try { const payload = jwt.verify(token, env.JWT_ACCESS_SECRET); const user = await User.findById(payload.sub); if (user?.isActive) req.user = user } catch { /* Public issue details remain available without a valid session. */ } }
  next()
}
export const authorize = (...roles) => (req, res, next) => req.user && roles.includes(req.user.role) ? next() : fail(res, 403, 'You do not have permission to perform this action')
export const csrf = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  const cookie = req.cookies?.nf_csrf
  if (!cookie || cookie !== req.get('x-csrf-token')) return fail(res, 403, 'CSRF token missing or invalid')
  return next()
}
