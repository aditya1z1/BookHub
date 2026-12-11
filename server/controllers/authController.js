import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import { User } from '../models/User.js'
import { cookieOptions } from '../middleware/auth.js'
import { sendPasswordReset } from '../services/mailer.js'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^\+?[1-9]\d{7,14}$/
const publicRoles = new Set(['buyer', 'seller'])

function createToken(user) {
  return jwt.sign({ role: user.role }, process.env.JWT_SECRET, {
    subject: user._id.toString(),
    expiresIn: '7d',
    issuer: 'bookhub-api',
    audience: 'bookhub-web',
  })
}

function signIn(res, user, status = 200) {
  res.cookie('bookhub_token', createToken(user), cookieOptions())
  return res.status(status).json({ user: user.toPublicJSON(), message: 'You are signed in.' })
}

export async function register(req, res) {
  const fullName = String(req.body.fullName || '').trim()
  const email = String(req.body.email || '').trim().toLowerCase()
  const phoneNumber = String(req.body.phoneNumber || '').trim().replace(/[\s()-]/g, '')
  const password = String(req.body.password || '')
  const role = String(req.body.role || 'buyer').toLowerCase()

  if (fullName.length < 2 || fullName.length > 80) return res.status(400).json({ message: 'Enter a name between 2 and 80 characters.' })
  if (!emailPattern.test(email) || email.length > 254) return res.status(400).json({ message: 'Enter a valid email address.' })
  if (!phonePattern.test(phoneNumber)) return res.status(400).json({ message: 'Enter a valid phone number with country code if needed.' })
  if (password.length < 10 || Buffer.byteLength(password, 'utf8') > 72) return res.status(400).json({ message: 'Password must be at least 10 characters and no more than 72 UTF-8 bytes.' })
  if (!publicRoles.has(role)) return res.status(400).json({ message: 'Choose either a buyer or seller account.' })

  try {
    const user = await User.create({ fullName, email, phoneNumber, password, role })
    return signIn(res, user, 201)
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'An account with that email already exists.' })
    if (error.name === 'ValidationError') return res.status(400).json({ message: 'Please check your details and try again.' })
    return res.status(500).json({ message: 'We could not create your account right now.' })
  }
}

export async function login(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = String(req.body.password || '')
  if (!emailPattern.test(email) || !password) return res.status(400).json({ message: 'Enter your email and password.' })
  const user = await User.findOne({ email }).select('+password')
  if (!user || !(await user.verifyPassword(password))) return res.status(401).json({ message: 'Email or password is incorrect.' })
  return signIn(res, user)
}

export function logout(_req, res) {
  res.clearCookie('bookhub_token', { ...cookieOptions(), maxAge: undefined })
  return res.json({ message: 'You have been logged out.' })
}

export function currentUser(req, res) {
  return res.json({ user: req.user.toPublicJSON() })
}

export async function forgotPassword(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase()
  if (!emailPattern.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' })
  const genericMessage = 'If an account exists for that email, password reset instructions are on the way.'
  const user = await User.findOne({ email })
  if (!user) return res.json({ message: genericMessage })

  const resetToken = crypto.randomBytes(32).toString('hex')
  user.passwordResetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex')
  user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000)
  await user.save()
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173'
  const resetUrl = `${clientUrl}/reset-password?token=${resetToken}&email=${encodeURIComponent(email)}`
  try {
    const delivered = await sendPasswordReset(email, resetUrl)
    const response = { message: genericMessage }
    if (!delivered && process.env.NODE_ENV !== 'production') response.developmentResetUrl = resetUrl
    return res.json(response)
  } catch {
    user.passwordResetTokenHash = undefined
    user.passwordResetExpires = undefined
    await user.save()
    console.error('Password reset email could not be delivered.')
    return res.json({ message: genericMessage })
  }
}

export async function resetPassword(req, res) {
  const token = String(req.body.token || '')
  const password = String(req.body.password || '')
  if (password.length < 10 || Buffer.byteLength(password, 'utf8') > 72) return res.status(400).json({ message: 'Password must be at least 10 characters and no more than 72 UTF-8 bytes.' })
  if (!/^[\da-f]{64}$/i.test(token)) return res.status(400).json({ message: 'This password reset link is invalid or expired.' })
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
  const user = await User.findOne({ passwordResetTokenHash: tokenHash, passwordResetExpires: { $gt: new Date() } }).select('+passwordResetTokenHash +passwordResetExpires')
  if (!user) return res.status(400).json({ message: 'This password reset link is invalid or expired.' })
  user.password = password
  user.passwordResetTokenHash = undefined
  user.passwordResetExpires = undefined
  await user.save()
  return res.json({ message: 'Your password has been reset. You can now log in.' })
}
