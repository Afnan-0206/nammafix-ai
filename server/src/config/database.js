import mongoose from 'mongoose'
export const connectDatabase = async (uri) => {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 })
  const hello = await mongoose.connection.db.admin().command({ hello: 1 })
  if (!hello.setName && hello.msg !== 'isdbgrid') {
    await mongoose.disconnect()
    throw new Error('Complaint audit transactions require a MongoDB replica set (or Atlas/sharded cluster). See README local setup.')
  }
  return mongoose.connection
}
