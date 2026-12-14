import mongoose from 'mongoose'
export const generateIssueId = async () => {
  const year = new Date().getFullYear()
  for (let i = 0; i < 5; i++) { const id = `NF-${year}-${Math.floor(100000 + Math.random() * 900000)}`; const exists = await mongoose.model('Issue').exists({ issueId: id }); if (!exists) return id }
  throw new Error('Could not allocate a complaint reference')
}
