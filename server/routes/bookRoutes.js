import { Router } from 'express'
import { publicBooks } from '../controllers/sellerController.js'
import { publicReviews } from '../controllers/buyerController.js'

const router = Router()
router.get('/', publicBooks)
router.get('/:id/reviews', publicReviews)
export default router
