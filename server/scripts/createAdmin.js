import 'dotenv/config'
import mongoose from 'mongoose'
import { User } from '../models/User.js'

const { MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD } = process.env
if (!MONGODB_URI || !ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PHONE || !ADMIN_PASSWORD) {
  console.error('Set MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, and ADMIN_PASSWORD in the private backend .env file first.')
  process.exit(1)
}
if (ADMIN_PASSWORD.length < 10 || Buffer.byteLength(ADMIN_PASSWORD, 'utf8') > 72) {
  console.error('ADMIN_PASSWORD must be at least 10 characters and no more than 72 UTF-8 bytes.')
  process.exit(1)
}

try {
  await mongoose.connect(MONGODB_URI)
  const existingAdmin = await User.findOne({ role: 'admin' })
  if (existingAdmin) {
    console.error(`An admin account already exists (${existingAdmin.email}). Admin setup can only run once.`)
    process.exitCode = 1
  } else {
    const user = await User.create({ fullName: ADMIN_NAME, email: ADMIN_EMAIL, phoneNumber: ADMIN_PHONE, password: ADMIN_PASSWORD, role: 'admin' })
    console.log(`Created the BookHub admin account for ${user.email}. The password was stored as a bcrypt hash.`)
  }
} catch (error) {
  console.error('Admin setup failed:', error.code === 11000 ? 'That email is already registered.' : error.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
