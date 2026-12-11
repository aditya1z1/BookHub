import { Router } from 'express'
import { allowRoles, requireAuth } from '../middleware/auth.js'
import { addAddress, addCartItem, addReview, addWishlistItem, buyerReviews, cancelOrder, checkout, deleteAddress, getAddresses, getCart, getOrders, getProfile, getWishlist, overview, removeCartItem, removeWishlistItem, updateAddress, updateCartItem, updateProfile } from '../controllers/buyerController.js'

const router = Router()
router.use(requireAuth, allowRoles('buyer'))
router.get('/overview', overview)
router.get('/profile', getProfile)
router.patch('/profile', updateProfile)
router.get('/addresses', getAddresses)
router.post('/addresses', addAddress)
router.patch('/addresses/:id', updateAddress)
router.delete('/addresses/:id', deleteAddress)
router.get('/wishlist', getWishlist)
router.post('/wishlist/items', addWishlistItem)
router.delete('/wishlist/items/:bookId', removeWishlistItem)
router.get('/cart', getCart)
router.post('/cart/items', addCartItem)
router.patch('/cart/items/:itemId', updateCartItem)
router.delete('/cart/items/:itemId', removeCartItem)
router.get('/orders', getOrders)
router.post('/orders', checkout)
router.patch('/orders/:id/cancel', cancelOrder)
router.get('/reviews', buyerReviews)
router.post('/reviews', addReview)

export default router
