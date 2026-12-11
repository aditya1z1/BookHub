import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { currentUser, forgotPassword, login, logout, register, resetPassword } from '../controllers/authController.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many attempts. Please wait a little and try again.' } })
const resetLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many reset attempts. Please wait and try again.' } })

router.post('/register', authLimiter, register)
router.post('/login', authLimiter, login)
router.post('/logout', logout)
router.get('/me', requireAuth, currentUser)
router.post('/forgot-password', resetLimiter, forgotPassword)
router.post('/reset-password', resetLimiter, resetPassword)

export default router
