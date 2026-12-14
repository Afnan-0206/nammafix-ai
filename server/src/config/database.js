import mongoose from 'mongoose'
export const connectDatabase = async (uri) => mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 })
