import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import rateLimit from 'express-rate-limit'
import mongoose from 'mongoose'
import authRoutes from './routes/authRoutes.js'
import dashboardRoutes from './routes/dashboardRoutes.js'
import sellerRoutes from './routes/sellerRoutes.js'
import bookRoutes from './routes/bookRoutes.js'
import buyerRoutes from './routes/buyerRoutes.js'

const required = ['MONGODB_URI', 'JWT_SECRET']
const missing = required.filter(key => !process.env[key])
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`)
  process.exit(1)
}
if (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters long.')
  process.exit(1)
}

const app = express()
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173'
app.disable('x-powered-by')
app.use(cors({ origin: clientUrl, credentials: true }))
app.use(express.json({ limit: '20kb' }))
app.use((req, _res, next) => { if (req.body === null) req.body = {}; next() })
app.use(cookieParser())
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 180, standardHeaders: 'draft-8', legacyHeaders: false }))
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'bookhub-api' }))
app.use('/api/auth', authRoutes)
app.use('/api/dashboards', dashboardRoutes)
app.use('/api/seller', sellerRoutes)
app.use('/api/books', bookRoutes)
app.use('/api/buyer', buyerRoutes)
app.use((req, res) => res.status(404).json({ message: `No API route for ${req.method} ${req.path}` }))
app.use((error, _req, res, next) => {
  console.error(error)
  if (res.headersSent) return next(error)
  res.status(500).json({ message: 'Something went wrong. Please try again.' })
})

const port = Number(process.env.PORT || 4000)
try {
  await mongoose.connect(process.env.MONGODB_URI)
  app.listen(port, () => console.log(`BookHub API listening on http://localhost:${port}`))
} catch (error) {
  console.error('Could not connect to MongoDB:', error.message)
  process.exit(1)
}
