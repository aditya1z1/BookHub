import { Router } from 'express'
import { allowRoles, requireAuth } from '../middleware/auth.js'

const router = Router()
router.get('/buyer', requireAuth, allowRoles('buyer'), (req, res) => res.json({ dashboard: 'buyer', user: req.user.toPublicJSON() }))
router.get('/seller', requireAuth, allowRoles('seller'), (req, res) => res.json({ dashboard: 'seller', user: req.user.toPublicJSON() }))
router.get('/admin', requireAuth, allowRoles('admin'), (req, res) => res.json({ dashboard: 'admin', user: req.user.toPublicJSON() }))

export default router
