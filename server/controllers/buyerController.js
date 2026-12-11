import crypto from 'node:crypto'
import mongoose from 'mongoose'
import { BookListing } from '../models/BookListing.js'
import { BuyerCart } from '../models/BuyerCart.js'
import { BuyerWishlist } from '../models/BuyerWishlist.js'
import { Order } from '../models/Order.js'
import { Review } from '../models/Review.js'

const phonePattern = /^\+?[1-9]\d{7,14}$/
const addressFields = ['label','fullName','phoneNumber','line1','line2','city','state','postalCode','country','isDefault']

function bookSnapshot(book) {
  return {
    bookId: String(book.id),
    listing: null,
    title: String(book.title || '').trim().slice(0, 180),
    author: String(book.author || '').trim().slice(0, 120),
    coverImage: String(book.coverImage || book.cover || '').slice(0, 1000),
    category: String(book.category || book.genre || '').slice(0, 100),
    condition: String(book.condition || '').slice(0, 40),
    sellerName: String(book.sellerName || '').slice(0, 80),
    originalPrice: Number(book.originalPrice ?? book.old ?? book.sellingPrice ?? book.price),
    sellingPrice: Number(book.sellingPrice ?? book.price),
  }
}

function listingSnapshot(listing) {
  return {
    bookId: listing._id.toString(), listing: listing._id, title: listing.title, author: listing.author,
    coverImage: listing.coverImage, category: listing.category, condition: listing.condition,
    sellerName: '', originalPrice: listing.originalPrice, sellingPrice: listing.sellingPrice,
  }
}

async function getBuyerCart(userId) {
  const cart = await BuyerCart.findOne({ buyer: userId })
  if (cart) return cart
  try { return await BuyerCart.create({ buyer: userId, items: [] }) } catch (error) {
    if (error.code === 11000) return BuyerCart.findOne({ buyer: userId })
    throw error
  }
}

async function getBuyerWishlist(userId) {
  const wishlist = await BuyerWishlist.findOne({ buyer: userId })
  if (wishlist) return wishlist
  try { return await BuyerWishlist.create({ buyer: userId, items: [] }) } catch (error) {
    if (error.code === 11000) return BuyerWishlist.findOne({ buyer: userId })
    throw error
  }
}

export async function overview(req, res) {
  const [orders, wishlist, cart, delivered, recentOrders] = await Promise.all([
    Order.find({ buyer: req.user._id }).select('items.status paymentStatus paymentMethod'),
    BuyerWishlist.findOne({ buyer: req.user._id }).select('items'),
    BuyerCart.findOne({ buyer: req.user._id }).select('items'),
    Order.find({ buyer: req.user._id, $or: [{ paymentStatus: 'paid' }, { paymentMethod: 'cash_on_delivery' }] }).select('items.title items.status'),
    Order.find({ buyer: req.user._id }).sort({ createdAt: -1 }).limit(3),
  ])
  const items = orders.flatMap(order => order.items)
  const due = orders.filter(order => order.items.some(item => item.status === 'Processing' || item.status === 'Shipped')).length
  const deliveredCount = delivered.reduce((sum, order) => sum + order.items.filter(item => item.status === 'Delivered').length, 0)
  return res.json({
    totalOrders: orders.length,
    activeOrders: due,
    deliveredOrders: deliveredCount,
    wishlistCount: wishlist?.items.length || 0,
    cartCount: cart?.items.reduce((sum, item) => sum + item.quantity, 0) || 0,
    booksInOrders: items.length,
    recentOrders,
  })
}

export async function getProfile(req, res) {
  const user = req.user.toPublicJSON()
  return res.json({ profile: { ...user, addresses: req.user.savedAddresses || [] } })
}

export async function updateProfile(req, res) {
  const fullName = String(req.body.fullName ?? req.user.fullName).trim()
  const phoneNumber = String(req.body.phoneNumber ?? req.user.phoneNumber).trim().replace(/[\s()-]/g, '')
  if (fullName.length < 2 || fullName.length > 80) return res.status(400).json({ message: 'Enter a name between 2 and 80 characters.' })
  if (!phonePattern.test(phoneNumber)) return res.status(400).json({ message: 'Enter a valid phone number.' })
  req.user.fullName = fullName
  req.user.phoneNumber = phoneNumber
  await req.user.save()
  return res.json({ profile: req.user.toPublicJSON(), message: 'Profile updated.' })
}

function cleanAddress(body) {
  const address = {}
  for (const key of addressFields) {
    if (key === 'isDefault') address[key] = body[key] === true
    else address[key] = String(body[key] || '').trim()
  }
  address.label = address.label.slice(0, 40) || 'Home'
  address.fullName = address.fullName.slice(0, 80)
  address.phoneNumber = address.phoneNumber.replace(/[\s()-]/g, '')
  address.line1 = address.line1.slice(0, 180)
  address.line2 = address.line2.slice(0, 180)
  address.city = address.city.slice(0, 100)
  address.state = address.state.slice(0, 100)
  address.postalCode = address.postalCode.slice(0, 20)
  address.country = address.country.slice(0, 80) || 'United States'
  if (!address.fullName || !address.line1 || !address.city || !address.state || !address.postalCode || !phonePattern.test(address.phoneNumber)) throw new Error('Complete the name, phone, street, city, state, and postal code fields.')
  return address
}

export function getAddresses(req, res) {
  return res.json({ addresses: req.user.savedAddresses || [] })
}

export async function addAddress(req, res) {
  let address
  try { address = cleanAddress(req.body) } catch (error) { return res.status(400).json({ message: error.message }) }
  if (address.isDefault || !req.user.savedAddresses.length) req.user.savedAddresses.forEach(item => { item.isDefault = false })
  address.isDefault = address.isDefault || !req.user.savedAddresses.length
  req.user.savedAddresses.push(address)
  await req.user.save()
  return res.status(201).json({ addresses: req.user.savedAddresses, message: 'Address saved.' })
}

export async function updateAddress(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Address not found.' })
  const addressDoc = req.user.savedAddresses.id(req.params.id)
  if (!addressDoc) return res.status(404).json({ message: 'Address not found.' })
  let address
  try { address = cleanAddress(req.body) } catch (error) { return res.status(400).json({ message: error.message }) }
  if (address.isDefault) req.user.savedAddresses.forEach(item => { item.isDefault = false })
  Object.assign(addressDoc, address)
  await req.user.save()
  return res.json({ addresses: req.user.savedAddresses, message: 'Address updated.' })
}

export async function deleteAddress(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Address not found.' })
  const address = req.user.savedAddresses.id(req.params.id)
  if (!address) return res.status(404).json({ message: 'Address not found.' })
  const wasDefault = address.isDefault
  address.deleteOne()
  if (wasDefault && req.user.savedAddresses.length) req.user.savedAddresses[0].isDefault = true
  await req.user.save()
  return res.json({ addresses: req.user.savedAddresses, message: 'Address removed.' })
}

export async function getWishlist(req, res) {
  const wishlist = await getBuyerWishlist(req.user._id)
  return res.json({ items: wishlist.items })
}

export async function addWishlistItem(req, res) {
  const bookId = String(req.body.bookId || '')
  let snapshot
  if (mongoose.isValidObjectId(bookId)) {
    const listing = await BookListing.findOne({ _id: bookId, availability: 'active', quantity: { $gt: 0 } }).populate('seller', 'fullName')
    if (!listing) return res.status(404).json({ message: 'This book is no longer available.' })
    snapshot = listingSnapshot(listing)
    snapshot.sellerName = listing.seller?.fullName || ''
  } else {
    snapshot = bookSnapshot({ ...req.body.book, id: bookId })
    if (!bookId || !snapshot.title || !Number.isFinite(snapshot.sellingPrice) || snapshot.sellingPrice < 0) return res.status(400).json({ message: 'Choose a valid book to save.' })
  }
  const wishlist = await getBuyerWishlist(req.user._id)
  if (!wishlist.items.some(item => item.bookId === bookId)) wishlist.items.push(snapshot)
  await wishlist.save()
  return res.status(201).json({ items: wishlist.items, message: 'Book saved to your wishlist.' })
}

export async function removeWishlistItem(req, res) {
  const wishlist = await getBuyerWishlist(req.user._id)
  const item = wishlist.items.find(entry => entry.bookId === req.params.bookId)
  if (item) item.deleteOne()
  await wishlist.save()
  return res.json({ items: wishlist.items, message: 'Book removed from your wishlist.' })
}

export async function getCart(req, res) {
  const cart = await getBuyerCart(req.user._id)
  return res.json({ items: cart.items })
}

export async function addCartItem(req, res) {
  const bookId = String(req.body.bookId || '')
  const quantity = Math.max(1, Math.min(99, Number(req.body.quantity) || 1))
  let snapshot
  if (mongoose.isValidObjectId(bookId)) {
    const listing = await BookListing.findOne({ _id: bookId, availability: 'active', quantity: { $gte: quantity } }).populate('seller', 'fullName')
    if (!listing) return res.status(409).json({ message: 'This book is unavailable or has insufficient stock.' })
    snapshot = listingSnapshot(listing)
    snapshot.sellerName = listing.seller?.fullName || ''
  } else {
    snapshot = bookSnapshot({ ...req.body.book, id: bookId })
    if (!bookId || !snapshot.title || !Number.isFinite(snapshot.sellingPrice) || snapshot.sellingPrice < 0) return res.status(400).json({ message: 'Choose a valid book to add.' })
  }
  const cart = await getBuyerCart(req.user._id)
  const existing = cart.items.find(item => item.bookId === bookId)
  if (existing) existing.quantity = Math.min(99, existing.quantity + quantity)
  else cart.items.push({ ...snapshot, quantity })
  await cart.save()
  return res.status(201).json({ items: cart.items, message: 'Book added to your cart.' })
}

export async function updateCartItem(req, res) {
  const quantity = Number(req.body.quantity)
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return res.status(400).json({ message: 'Choose a quantity from 1 to 99.' })
  const cart = await getBuyerCart(req.user._id)
  const item = cart.items.id(req.params.itemId)
  if (!item) return res.status(404).json({ message: 'Cart item not found.' })
  if (item.listing) {
    const listing = await BookListing.findOne({ _id: item.listing, availability: 'active', quantity: { $gte: quantity } })
    if (!listing) return res.status(409).json({ message: 'There is not enough stock for that quantity.' })
  }
  item.quantity = quantity
  await cart.save()
  return res.json({ items: cart.items, message: 'Cart updated.' })
}

export async function removeCartItem(req, res) {
  const cart = await getBuyerCart(req.user._id)
  const item = cart.items.id(req.params.itemId)
  if (item) item.deleteOne()
  await cart.save()
  return res.json({ items: cart.items, message: 'Cart item removed.' })
}

export async function getOrders(req, res) {
  const orders = await Order.find({ buyer: req.user._id }).sort({ createdAt: -1 })
  return res.json({ orders })
}

export async function checkout(req, res) {
  const addressId = String(req.body.addressId || '')
  if (!mongoose.isValidObjectId(addressId)) return res.status(400).json({ message: 'Choose a saved delivery address.' })
  const address = req.user.savedAddresses.id(addressId)
  if (!address) return res.status(404).json({ message: 'Delivery address not found.' })
  const cart = await getBuyerCart(req.user._id)
  if (!cart.items.length) return res.status(400).json({ message: 'Your shopping cart is empty.' })
  if (cart.items.some(item => !item.listing)) return res.status(400).json({ message: 'One or more demo books are not available for checkout yet. Choose books listed by a seller.' })

  const reserved = []
  const orderItems = []
  let total = 0
  let createdOrder
  try {
    for (const cartItem of cart.items) {
      const listing = await BookListing.findOneAndUpdate(
        { _id: cartItem.listing, availability: 'active', quantity: { $gte: cartItem.quantity } },
        { $inc: { quantity: -cartItem.quantity } },
        { new: true },
      ).populate('seller', 'fullName')
      if (!listing) throw new Error(`${cartItem.title} is unavailable in the requested quantity.`)
      reserved.push({ listingId: listing._id, quantity: cartItem.quantity })
      total += listing.sellingPrice * cartItem.quantity
      orderItems.push({
        listing: listing._id, seller: listing.seller._id, title: listing.title, coverImage: listing.coverImage,
        sellerName: listing.seller.fullName, quantity: cartItem.quantity, unitPrice: listing.sellingPrice, status: 'Processing',
      })
    }
    const shippingAddress = [address.fullName, address.line1, address.line2, address.city, address.state, address.postalCode, address.country, address.phoneNumber].filter(Boolean).join(', ')
    createdOrder = await Order.create({
      orderNumber: `BH-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      buyer: req.user._id, paymentStatus: 'pending', paymentMethod: 'cash_on_delivery', items: orderItems,
      total: Number(total.toFixed(2)), shippingAddress,
    })
    cart.items = []
    await cart.save()
    return res.status(201).json({ order: createdOrder, message: 'Cash-on-delivery order placed.' })
  } catch (error) {
    if (createdOrder) await Order.deleteOne({ _id: createdOrder._id })
    await Promise.all(reserved.map(item => BookListing.updateOne({ _id: item.listingId }, { $inc: { quantity: item.quantity } })))
    return res.status(409).json({ message: error.message || 'Could not place your order.' })
  }
}

export async function cancelOrder(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Order not found.' })
  const order = await Order.findOne({ _id: req.params.id, buyer: req.user._id })
  if (!order) return res.status(404).json({ message: 'Order not found.' })
  if (!order.items.length || order.items.some(item => item.status !== 'Processing')) return res.status(409).json({ message: 'This order can no longer be cancelled after it starts shipping.' })
  for (const item of order.items) {
    item.status = 'Cancelled'
    if (item.listing) await BookListing.updateOne({ _id: item.listing }, { $inc: { quantity: item.quantity } })
  }
  await order.save()
  return res.json({ order, message: 'Order cancelled.' })
}

export async function addReview(req, res) {
  const listingId = String(req.body.listingId || '')
  const rating = Number(req.body.rating)
  const comment = String(req.body.comment || '').trim()
  if (!mongoose.isValidObjectId(listingId)) return res.status(400).json({ message: 'Choose a valid seller-listed book to review.' })
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ message: 'Choose a rating from 1 to 5 stars.' })
  if (comment.length > 2000) return res.status(400).json({ message: 'Review must be 2,000 characters or fewer.' })
  const order = await Order.findOne({
    buyer: req.user._id,
    $or: [{ paymentStatus: 'paid' }, { paymentMethod: 'cash_on_delivery' }],
    items: { $elemMatch: { listing: listingId, status: 'Delivered' } },
  })
  if (!order) return res.status(403).json({ message: 'You can review a book after its order is delivered.' })
  try {
    const review = await Review.create({ listing: listingId, buyer: req.user._id, order: order._id, rating, comment })
    const [summary] = await Review.aggregate([{ $match: { listing: new mongoose.Types.ObjectId(listingId) } }, { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } }])
    await BookListing.updateOne({ _id: listingId }, { $set: { ratingAverage: Number(summary.average.toFixed(2)), reviewCount: summary.count } })
    return res.status(201).json({ review, message: 'Thanks for sharing your review.' })
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'You have already reviewed this book.' })
    throw error
  }
}

export async function buyerReviews(req, res) {
  const reviews = await Review.find({ buyer: req.user._id }).populate('listing', 'title coverImage').sort({ createdAt: -1 })
  return res.json({ reviews })
}

export async function publicReviews(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid book listing.' })
  const reviews = await Review.find({ listing: req.params.id }).populate('buyer', 'fullName').sort({ createdAt: -1 }).limit(100)
  return res.json({ reviews: reviews.map(review => ({ id: review._id, rating: review.rating, comment: review.comment, createdAt: review.createdAt, buyerName: review.buyer?.fullName || 'BookHub reader' })) })
}
