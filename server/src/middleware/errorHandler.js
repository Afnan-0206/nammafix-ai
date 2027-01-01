import { fail } from '../utils/apiResponse.js'
export function notFound(_req, res) { return fail(res, 404, 'Endpoint not found') }
export function errorHandler(error, _req, res, _next) {
  if (error?.status) return fail(res, error.status, error.message)
  if (error?.name === 'ZodError') return fail(res, 400, 'Request validation failed', error.issues.map(({ path, message }) => ({ path: path.join('.'), message })))
  if (error?.name === 'VersionError' || error?.code === 112) return fail(res, 409, 'Complaint changed during your request. Refresh and retry.')
  if (error?.code === 11000) return fail(res, 409, 'A record with this value already exists')
  if (error?.name === 'ValidationError' || error?.name === 'CastError') return fail(res, 400, 'Invalid request data')
  if (error?.name === 'MulterError') return fail(res, 400, error.code === 'LIMIT_FILE_SIZE' ? 'Each image must be 5 MB or smaller' : 'Invalid image upload')
  if (error?.message?.startsWith('Only JPG')) return fail(res, 400, error.message)
  if (error?.message?.startsWith('Image content')) return fail(res, 400, error.message)
  console.error(error)
  return fail(res, 500, 'An unexpected server error occurred')
}
