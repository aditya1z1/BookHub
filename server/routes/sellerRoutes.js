import { Router } from 'express'
import { allowRoles, requireAuth } from '../middleware/auth.js'
import { createBook, deleteBook, getSellerProfile, listOwnBooks, overview, sellerOrders, updateBook, updateOrderItemStatus, updateSellerProfile } from '../controllers/sellerController.js'

const router = Router()
router.use(requireAuth, allowRoles('seller'))
router.get('/overview', overview)
router.get('/books', listOwnBooks)
router.post('/books', createBook)
router.patch('/books/:id', updateBook)
router.delete('/books/:id', deleteBook)
router.get('/orders', sellerOrders)
router.patch('/orders/:orderId/items/:itemId', updateOrderItemStatus)
router.get('/profile', getSellerProfile)
router.patch('/profile', updateSellerProfile)

export default router
