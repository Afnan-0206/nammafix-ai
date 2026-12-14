import { env } from './config/environment.js'
import { connectDatabase } from './config/database.js'
import app from './app.js'
try { await connectDatabase(env.MONGODB_URI); app.listen(env.PORT, () => console.log(`NammaFix API listening on port ${env.PORT}`)) } catch (error) { console.error('Database connection failed:', error.message); process.exit(1) }
