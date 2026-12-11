import jwt from 'jsonwebtoken'
import { User } from '../models/User.js'

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.bookhub_token
    if (!token) return res.status(401).json({ message: 'Please log in to continue.' })
    const payload = jwt.verify(token, process.env.JWT_SECRET, { issuer: 'bookhub-api', audience: 'bookhub-web' })
    const user = await User.findById(payload.sub)
    if (!user || user.role !== payload.role) return res.status(401).json({ message: 'Your session is no longer valid. Please log in again.' })
    req.user = user
    next()
  } catch {
    res.clearCookie('bookhub_token', cookieOptions())
    return res.status(401).json({ message: 'Your session expired. Please log in again.' })
  }
}

export function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Your account does not have permission to access this page.' })
    }
    next()
  }
}

export function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  }
}
