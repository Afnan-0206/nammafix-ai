import multer from 'multer'
import path from 'node:path'
import fs from 'node:fs'
import { randomUUID } from 'node:crypto'
import { v2 as cloudinary } from 'cloudinary'
import { cloudinaryEnabled } from '../config/cloudinary.js'
const uploadDir = path.resolve('uploads')
fs.mkdirSync(uploadDir, { recursive: true })
const accepted = new Set(['image/jpeg', 'image/png', 'image/webp'])
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 4 }, fileFilter: (_req, file, cb) => cb(accepted.has(file.mimetype) ? null : new Error('Only JPG, PNG, or WebP images are accepted'), accepted.has(file.mimetype)) })
export const uploadImages = upload.array('images', 4)
function validateImageSignature(file) {
  const b = file.buffer
  const valid = file.mimetype === 'image/jpeg' ? b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff
    : file.mimetype === 'image/png' ? b.subarray(0, 8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))
      : file.mimetype === 'image/webp' ? b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' : false
  if (!valid) throw new Error('Image content does not match its declared JPG, PNG, or WebP type')
}
export async function persistFiles(files = []) {
  if (files.length && process.env.NODE_ENV === 'production' && !cloudinaryEnabled) throw new Error('Cloudinary must be configured for production image uploads')
  const result = []
  files.forEach(validateImageSignature)
  try {
  for (const file of files) {
    if (cloudinaryEnabled) {
      const uploaded = await new Promise((resolve, reject) => { const stream = cloudinary.uploader.upload_stream({ resource_type: 'image', folder: 'nammafix/issues' }, (error, value) => error ? reject(error) : resolve(value)); stream.end(file.buffer) })
      result.push({ url: uploaded.secure_url, publicId: uploaded.public_id, mimeType: file.mimetype, bytes: file.size })
    } else {
      const ext = file.mimetype === 'image/png' ? '.png' : file.mimetype === 'image/webp' ? '.webp' : '.jpg'
      const filename = `${randomUUID()}${ext}`; await fs.promises.writeFile(path.join(uploadDir, filename), file.buffer); result.push({ url: `/uploads/${filename}`, mimeType: file.mimetype, bytes: file.size })
    }
  }
  return result
  } catch (error) {
    await cleanupFiles(result)
    throw error
  }
}
export async function cleanupFiles(attachments = []) {
  for (const item of attachments) {
    let lastError
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        if (item.publicId && cloudinaryEnabled) {
          const result = await cloudinary.uploader.destroy(item.publicId, { resource_type: 'image' })
          if (!['ok','not found'].includes(result.result)) throw new Error('Cloud image cleanup failed')
        } else if (/^\/uploads\/[a-f0-9-]+\.(?:jpg|png|webp)$/i.test(item.url || '')) {
          await fs.promises.rm(path.join(uploadDir, path.basename(item.url)), { force: true })
        }
        lastError = null
        break
      } catch (error) { lastError = error }
    }
    if (lastError) console.error('Evidence cleanup failed after three retries; manual cleanup required', item.publicId || item.url)
  }
}
