import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

test('upload validation is all-or-nothing and cleanup removes only staged files', async () => {
  const original = process.cwd(), temp = await fs.mkdtemp(path.join(os.tmpdir(),'nammafix-uploads-'))
  Object.assign(process.env, {NODE_ENV:'test',MONGODB_URI:'mongodb://127.0.0.1/test',JWT_ACCESS_SECRET:'x'.repeat(32),JWT_REFRESH_SECRET:'y'.repeat(32),CLOUDINARY_CLOUD_NAME:'',CLOUDINARY_API_KEY:'',CLOUDINARY_API_SECRET:''})
  process.chdir(temp)
  try {
    const { persistFiles, cleanupFiles } = await import('../src/middleware/upload.js')
    const valid = {mimetype:'image/jpeg',buffer:Buffer.from([0xff,0xd8,0xff,0]),size:4}
    const invalid = {mimetype:'image/jpeg',buffer:Buffer.from('invalid'),size:7}
    await assert.rejects(()=>persistFiles([valid,invalid]),/Image content/)
    assert.deepEqual(await fs.readdir('uploads'),[])
    const existing = await persistFiles([valid])
    const staged = await persistFiles([valid,valid])
    await cleanupFiles(staged)
    assert.deepEqual(await fs.readdir('uploads'),[path.basename(existing[0].url)])
    // A retry of cleanup is harmless; no traversal or other file can be deleted.
    await cleanupFiles(staged)
    await cleanupFiles([{url:'/uploads/../unrelated.txt'}])
    assert.deepEqual(await fs.readdir('uploads'),[path.basename(existing[0].url)])
  } finally {
    process.chdir(original)
    await fs.rm(temp,{recursive:true,force:true})
  }
})
